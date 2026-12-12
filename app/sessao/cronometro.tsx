import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Circle, Svg } from 'react-native-svg';
import { useKeepAwake } from 'expo-keep-awake';
import { queryClient } from '../../src/api/queryClient';
import type { FeedResponse } from '../../src/api/types';
import {
  Button,
  CategoryIcon,
  ConfirmDialog,
  Icon,
  IconButton,
  Screen,
  Text,
} from '../../src/components';
import { queryKeys } from '../../src/api/queryKeys';
import { sessaoSalvar } from '../../src/navigation/routes';
import { useActiveSession } from '../../src/features/sessoes/activeSession';
import { sessionModule, sessionTitle } from '../../src/features/sessoes/utils';
import { formatClock, formatDuration } from '../../src/lib/format';
import { formatTime } from '../../src/lib/dates';
import { useTheme } from '../../src/theme/useTheme';

const MAX_SECONDS = 12 * 60 * 60;
const WARNING_SECONDS = 11.5 * 60 * 60;

export default function Cronometro() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    tipo?: string;
    compromissoId?: string;
    titulo?: string;
  }>();
  const active = useActiveSession();
  const { colors } = useTheme();
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  useKeepAwake();

  const { session: activeSession, start } = active;

  useEffect(() => {
    if (!activeSession && params.tipo) {
      void start({
        tipo: params.tipo as never,
        compromissoId: params.compromissoId,
        titulo: params.titulo,
      });
    }
  }, [activeSession, params.compromissoId, params.tipo, params.titulo, start]);

  const commitmentTime = useMemo(() => {
    if (!active.session?.compromissoId) return undefined;
    const feed = queryClient.getQueryData<FeedResponse>(queryKeys.feed);
    const commitment = feed?.compromissos.find((item) => item.id === active.session?.compromissoId);
    return commitment?.horario?.slice(0, 5);
  }, [active.session]);

  if (!active.session) return null;

  const session = active.session;
  const paused = session.status === 'paused';
  const lastPause = session.pausas[session.pausas.length - 1];
  const pauseSeconds = session.pausas.reduce(
    (total, pause) =>
      total +
      Math.max(
        0,
        new Date(pause.fim ?? new Date().toISOString()).getTime() -
          new Date(pause.inicio).getTime(),
      ) /
        1000,
    0,
  );
  const lastPauseSeconds = lastPause
    ? Math.max(
        0,
        new Date(lastPause.fim ?? new Date().toISOString()).getTime() -
          new Date(lastPause.inicio).getTime(),
      ) / 1000
    : 0;
  const pauseCaption =
    paused && lastPause
      ? `pausado há ${formatDuration(lastPauseSeconds)}`
      : session.pausas.length
        ? `${session.pausas.length} pausa${session.pausas.length > 1 ? 's' : ''} de ${formatDuration(pauseSeconds)}`
        : 'sem pausas';
  const warning = active.activeSeconds >= WARNING_SECONDS && active.activeSeconds < MAX_SECONDS;
  const progress = Math.min(1, active.activeSeconds / MAX_SECONDS);

  return (
    <Screen>
      <IconButton
        name="chevron-down"
        accessibilityLabel="Minimizar, o cronômetro continua"
        onPress={() => router.back()}
      />
      <View style={styles.header}>
        <CategoryIcon category={sessionModule(session.tipo)} />
        <View>
          <Text variant="headline">{session.titulo ?? sessionTitle(session.tipo)}</Text>
          <Text variant="caption" tone="secondary">
            {sessionModule(session.tipo)}
          </Text>
        </View>
      </View>

      <View style={styles.timer}>
        <Svg width={236} height={236}>
          <Circle cx="118" cy="118" r="106" stroke={colors.rule} strokeWidth="8" fill="none" />
          <Circle
            cx="118"
            cy="118"
            r="106"
            stroke={colors.accent}
            strokeWidth="8"
            fill="none"
            strokeDasharray={2 * Math.PI * 106}
            strokeDashoffset={2 * Math.PI * 106 * (1 - progress)}
            strokeLinecap="round"
            rotation="-90"
            origin="118, 118"
          />
        </Svg>
        <View style={styles.digits}>
          <Text
            variant="timer"
            accessibilityLabel={`Tempo ativo ${formatClock(active.activeSeconds)}`}
          >
            {formatClock(active.activeSeconds)}
          </Text>
          <Text variant="caption" tone="secondary">
            {paused ? 'Pausado' : 'Tempo ativo'}
          </Text>
        </View>
      </View>

      <Text variant="caption" tone="secondary" style={styles.caption}>
        Início {formatTime(session.inicio)} · {pauseCaption}
      </Text>
      {commitmentTime && (
        <Text variant="caption" tone="secondary" style={styles.caption}>
          Compromisso das {commitmentTime}
        </Text>
      )}
      {warning && (
        <View accessible accessibilityRole="alert" style={styles.warning}>
          <Icon name="circle-alert" color={colors.category.reminder} size={18} />
          <Text variant="caption" style={{ color: colors.category.reminder }}>
            Faltam 30 minutos para o limite de 12 horas.
          </Text>
        </View>
      )}

      <View style={styles.actions}>
        <Button
          label={paused ? 'Retomar' : 'Pausar'}
          icon={paused ? 'play' : 'pause'}
          variant="ghost"
          onPress={() => void (paused ? active.resume() : active.pause())}
        />
        <Button
          label="Finalizar"
          icon="square"
          onPress={async () => {
            await active.finish();
            router.push(sessaoSalvar());
          }}
        />
        <Button label="Descartar" variant="text" onPress={() => setConfirmDiscard(true)} />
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

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 28 },
  timer: { alignItems: 'center', justifyContent: 'center', marginVertical: 40 },
  digits: { position: 'absolute', alignItems: 'center', gap: 8 },
  caption: { textAlign: 'center' },
  warning: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
  },
  actions: { gap: 12, marginTop: 32 },
});
