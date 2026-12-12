import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import type { Modulo, SessaoResponse } from '../../src/api/types';
import {
  Button,
  CategoryIcon,
  ConfirmDialog,
  EmptyState,
  ErrorCard,
  Icon,
  ItemCard,
  MonthSwitcher,
  Screen,
  ScreenTitle,
  SectionLabel,
  SegmentedControl,
  Sheet,
  Skeleton,
  Text,
  TextField,
  useToast,
} from '../../src/components';
import { currentMonth, formatDateShort, formatMonth, formatTime } from '../../src/lib/dates';
import { formatDuration, formatDurationLong, formatKm } from '../../src/lib/format';
import {
  useDeleteSessao,
  useResumoSessoes,
  useSessoes,
  useUpdateSessao,
} from '../../src/features/sessoes/hooks';
import { parseDistance, sessionModule, sessionTitle } from '../../src/features/sessoes/utils';
import { sessaoNova } from '../../src/navigation/routes';
import { useTheme } from '../../src/theme/useTheme';

type Filter = 'ALL' | Modulo;

/* function SessionMonthSwitcher({
  month,
  onChange,
}: {
  month: string;
  onChange: (month: string) => void;
}) {
  const current = month === currentMonth();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
      }}
    >
      <IconButton
        name="chevron-left"
        accessibilityLabel="Mês anterior"
        onPress={() => onChange(addMonths(month, -1))}
      />
      <Text variant="bodyStrong">{formatMonth(month)}</Text>
      <IconButton
        name="chevron-right"
        accessibilityLabel={current ? 'Próximo mês, indisponível' : 'Próximo mês'}
        onPress={() => onChange(addMonths(month, 1))}
        disabled={current}
      />
    </View>
  );
} */

export default function ActivitiesScreen() {
  const router = useRouter();
  const toast = useToast();
  const { colors } = useTheme();
  const [month, setMonth] = useState(currentMonth());
  const [filter, setFilter] = useState<Filter>('ALL');
  const [editing, setEditing] = useState<SessaoResponse | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editObservation, setEditObservation] = useState('');
  const [editDistance, setEditDistance] = useState('');
  const [editDistanceError, setEditDistanceError] = useState<string>();
  const [editError, setEditError] = useState<string>();
  const modulo = filter === 'ALL' ? undefined : filter;
  const sessionsQuery = useSessoes(month, modulo);
  const summaryQuery = useResumoSessoes(month, modulo);
  const update = useUpdateSessao();
  const remove = useDeleteSessao();

  const sessions = useMemo(
    () => [...(sessionsQuery.data ?? [])].sort((a, b) => b.inicio.localeCompare(a.inicio)),
    [sessionsQuery.data],
  );
  const grouped = useMemo(
    () =>
      sessions.reduce<Record<string, SessaoResponse[]>>((result, session) => {
        const day = session.inicio.slice(0, 10);
        (result[day] ??= []).push(session);
        return result;
      }, {}),
    [sessions],
  );

  function openEditor(session: SessaoResponse) {
    setEditing(session);
    setEditTitle(session.titulo ?? '');
    setEditObservation(session.observacao ?? '');
    setEditDistance(
      session.distanciaKm == null ? '' : String(session.distanciaKm).replace('.', ','),
    );
    setEditDistanceError(undefined);
    setEditError(undefined);
  }

  async function saveEdit() {
    if (!editing) return;
    const distance =
      editing.tipo === 'CORRIDA' && editDistance.trim() ? parseDistance(editDistance) : null;
    if (editing.tipo === 'CORRIDA' && editDistance.trim() && distance == null) {
      setEditDistanceError('Informe um valor maior que 0, até 300 km e com no máximo 2 casas.');
      return;
    }
    try {
      await update.mutateAsync({
        id: editing.id,
        body: {
          titulo: editTitle.trim() || null,
          observacao: editObservation.trim() || null,
          distanciaKm: editing.tipo === 'CORRIDA' ? distance : null,
        },
      });
    } catch (error) {
      setEditError(error instanceof Error ? error.message : 'Não foi possível atualizar a sessão.');
      return;
    }
    setEditing(null);
    toast.show({ message: 'Sessão atualizada.', tone: 'info' });
  }

  async function deleteSession() {
    if (!editing) return;
    try {
      await remove.mutateAsync(editing.id);
      setConfirmDelete(false);
      setEditing(null);
      toast.show({ message: 'Sessão excluída.', tone: 'info' });
    } catch (error) {
      setEditError(error instanceof Error ? error.message : 'Não foi possível excluir a sessão.');
      setConfirmDelete(false);
    }
  }

  const loading = sessionsQuery.isLoading || summaryQuery.isLoading;
  const failed = sessionsQuery.isError || summaryQuery.isError;
  const summary = summaryQuery.data;
  const empty = !summary?.quantidade;

  return (
    <Screen>
      <ScreenTitle title="Atividades" />
      <View style={{ gap: 20, marginTop: 24 }}>
        <MonthSwitcher month={month} onChange={setMonth} />
        <SegmentedControl
          options={[
            { label: 'Tudo', value: 'ALL' },
            { label: 'Fitness', value: 'FITNESS' },
            { label: 'Estudo', value: 'ESTUDO' },
          ]}
          value={filter}
          onChange={setFilter}
        />
        {loading ? (
          <Skeleton count={3} />
        ) : failed ? (
          <ErrorCard
            title="Não deu para carregar as atividades"
            onRetry={() => {
              void sessionsQuery.refetch();
              void summaryQuery.refetch();
            }}
          />
        ) : empty ? (
          <EmptyState
            icon="timer"
            title={`Nenhuma sessão em ${formatMonth(month)}`}
            text="Treinos e estudos cronometrados aparecem aqui."
            action={{ label: 'Iniciar sessão', onPress: () => router.push(sessaoNova()) }}
          />
        ) : (
          <>
            <View style={{ gap: 8 }}>
              <Text variant="caption" tone="secondary">
                Total em {formatMonth(month)}
              </Text>
              <Text variant="balance">{formatDurationLong(summary?.segundos ?? 0)}</Text>
            </View>
            <View style={{ gap: 12 }}>
              {summary?.porTipo.map((column) => (
                <View
                  key={column.tipo}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
                >
                  <CategoryIcon category={sessionModule(column.tipo)} />
                  <View style={{ flex: 1 }}>
                    <Text variant="bodyStrong">{sessionTitle(column.tipo)}</Text>
                    <Text variant="caption" tone="secondary">
                      {column.quantidade} {column.quantidade === 1 ? 'sessão' : 'sessões'}
                      {column.distanciaKm != null ? ` · ${formatKm(column.distanciaKm)}` : ''}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
            {Object.entries(grouped).map(([day, items]) => (
              <View key={day}>
                <SectionLabel>{formatDateShort(day)}</SectionLabel>
                <View style={{ gap: 8 }}>
                  {items.map((item) => (
                    <ItemCard
                      key={item.id}
                      category={sessionModule(item.tipo)}
                      title={item.titulo || sessionTitle(item.tipo)}
                      meta={`${formatTime(item.inicio)} · ${sessionTitle(item.tipo)}`}
                      action="hora"
                      hora={formatDuration(item.duracaoSegundos)}
                      onPress={() => openEditor(item)}
                    />
                  ))}
                </View>
              </View>
            ))}
          </>
        )}
      </View>
      <Sheet visible={Boolean(editing)} title="Editar sessão" onClose={() => setEditing(null)}>
        <View style={{ gap: 16, marginTop: 16 }}>
          {editError && (
            <View
              accessible
              accessibilityRole="alert"
              style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
            >
              <Icon name="circle-alert" color={colors.category.reminder} size={18} />
              <Text variant="body" style={{ color: colors.category.reminder, flex: 1 }}>
                {editError}
              </Text>
            </View>
          )}
          <TextField label="Título" value={editTitle} onChangeText={setEditTitle} />
          {editing?.tipo === 'CORRIDA' && (
            <TextField
              label="Distância (km)"
              keyboardType="decimal-pad"
              value={editDistance}
              onChangeText={setEditDistance}
              error={editDistanceError}
            />
          )}
          <TextField
            label="Observação"
            value={editObservation}
            onChangeText={setEditObservation}
            multiline
          />
          <Button
            label="Salvar alterações"
            loading={update.isPending}
            onPress={() => void saveEdit()}
          />
          <Button label="Excluir" variant="text" onPress={() => setConfirmDelete(true)} />
        </View>
      </Sheet>
      <ConfirmDialog
        visible={confirmDelete}
        title="Excluir sessão?"
        onClose={() => setConfirmDelete(false)}
        buttons={[
          { label: 'Cancelar', onPress: () => setConfirmDelete(false), variant: 'ghost' },
          {
            label: 'Excluir',
            onPress: () => void deleteSession(),
            variant: 'text',
            icon: 'trash-2',
          },
        ]}
      >
        Esta sessão será removida permanentemente.
      </ConfirmDialog>
    </Screen>
  );
}
