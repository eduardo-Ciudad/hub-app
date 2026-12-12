import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { ApiError, request } from '../../src/api/client';
import type { SessaoRequest } from '../../src/api/types';
import {
  Button,
  CategoryIcon,
  ConfirmDialog,
  Icon,
  Screen,
  ScreenTitle,
  Text,
  TextField,
  useToast,
} from '../../src/components';
import { queryClient } from '../../src/api/queryClient';
import {
  clearActiveSession,
  getFinishedSession,
  useActiveSession,
} from '../../src/features/sessoes/activeSession';
import { enqueueSession } from '../../src/features/sessoes/syncQueue';
import { invalidateSessoes } from '../../src/features/sessoes/hooks';
import { parseDistance, sessionModule, sessionTitle } from '../../src/features/sessoes/utils';
import { formatClock } from '../../src/lib/format';
import { formatTime } from '../../src/lib/dates';
import { useTheme } from '../../src/theme/useTheme';

type SaveBody = SessaoRequest & { id: string };

export default function SalvarSessao() {
  const router = useRouter();
  const toast = useToast();
  const { colors } = useTheme();
  const active = useActiveSession();
  const [finished, setFinished] = useState<Awaited<ReturnType<typeof getFinishedSession>>>(null);
  const [title, setTitle] = useState('');
  const [distance, setDistance] = useState('');
  const [observation, setObservation] = useState('');
  const [distanceError, setDistanceError] = useState<string>();
  const [serverError, setServerError] = useState<string>();
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  useEffect(() => {
    void getFinishedSession().then(setFinished);
  }, []);

  const session = finished?.session ?? active.session;
  if (!session) return null;
  const currentSession = session;

  const isRun = currentSession.tipo === 'CORRIDA';
  const fim = finished?.fim ?? new Date().toISOString();
  const duration = finished?.duracaoSegundos ?? active.activeSeconds;

  async function saveSession() {
    setDistanceError(undefined);
    setServerError(undefined);
    const parsedDistance = isRun && distance.trim() ? parseDistance(distance) : null;
    if (isRun && distance.trim() && parsedDistance == null) {
      setDistanceError('Informe um valor maior que 0, até 300 km e com no máximo 2 casas.');
      return;
    }

    const body: SaveBody = {
      id: currentSession.id,
      compromissoId: currentSession.compromissoId ?? null,
      tipo: currentSession.tipo,
      modulo: sessionModule(currentSession.tipo),
      titulo: title.trim() || currentSession.titulo || null,
      inicio: currentSession.inicio,
      fim,
      duracaoSegundos: duration,
      distanciaKm: isRun ? parsedDistance : null,
      observacao: observation.trim() || null,
    };

    try {
      await request('POST', '/sessoes', { body });
      await clearActiveSession();
      await invalidateSessoes(queryClient);
      toast.show({ message: 'Sessão salva.', tone: 'info' });
      router.dismissAll();
    } catch (error) {
      if (error instanceof ApiError && error.status === 400) {
        setServerError(error.message);
        return;
      }
      if (!(error instanceof ApiError) || (error.kind !== 'network' && error.kind !== 'timeout')) {
        setServerError('Não foi possível salvar a sessão. Tente novamente.');
        return;
      }
      await enqueueSession(body);
      await clearActiveSession();
      toast.show({ message: 'Salva no aparelho, enviaremos quando houver conexão', tone: 'info' });
      router.dismissAll();
    }
  }

  return (
    <Screen
      footer={
        <View style={{ gap: 8 }}>
          <Button label="Descartar" variant="text" onPress={() => setConfirmDiscard(true)} />
          <Button label="Salvar" onPress={() => void saveSession()} />
        </View>
      }
    >
      <ScreenTitle title="Salvar sessão" />
      <View style={{ gap: 16, marginTop: 24 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <CategoryIcon category={sessionModule(currentSession.tipo)} />
          <Text variant="headline">
            {title || currentSession.titulo || sessionTitle(currentSession.tipo)}
          </Text>
        </View>
        <Text variant="body" tone="secondary">
          Início {formatTime(currentSession.inicio)} · fim {formatTime(fim)}
        </Text>
        <Text variant="bodyStrong">Tempo ativo {formatClock(duration)}</Text>
        {isRun && (
          <TextField
            label="Distância (km)"
            keyboardType="decimal-pad"
            value={distance}
            onChangeText={setDistance}
            error={distanceError}
            help="Até 300 km, com no máximo 2 casas."
            placeholder="0,00"
          />
        )}
        <TextField
          label="Título (opcional)"
          placeholder="Ex.: Treino de pernas"
          value={title}
          onChangeText={setTitle}
        />
        <TextField
          label="Observação (opcional)"
          placeholder="Como foi?"
          multiline
          value={observation}
          onChangeText={setObservation}
          style={{ height: 96, textAlignVertical: 'top' }}
        />
        {serverError && (
          <View
            accessible
            accessibilityRole="alert"
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
          >
            <Icon name="circle-alert" color={colors.category.reminder} size={18} />
            <Text variant="body" style={{ color: colors.category.reminder, flex: 1 }}>
              {serverError}
            </Text>
          </View>
        )}
      </View>
      <ConfirmDialog
        visible={confirmDiscard}
        title="Descartar sessão?"
        onClose={() => setConfirmDiscard(false)}
        buttons={[
          { label: 'Cancelar', onPress: () => setConfirmDiscard(false), variant: 'ghost' },
          {
            label: 'Descartar',
            onPress: () => {
              void active.discard();
              setConfirmDiscard(false);
              router.dismissAll();
            },
            variant: 'text',
          },
        ]}
      >
        O tempo registrado será perdido.
      </ConfirmDialog>
    </Screen>
  );
}
