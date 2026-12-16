import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, RefreshControl, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ApiError, request, requestVoid } from '../../api/client';
import type { Categoria, FeedResponse, TreinoEmAndamento } from '../../api/types';
import { queryKeys } from '../../api/queryKeys';
import { formatDateLong, todayLocalDate } from '../../lib/dates';
import { formatClock, formatDuration, formatMoney } from '../../lib/format';
import { useAuth } from '../../auth/AuthProvider';
import {
  Button,
  Card,
  CategoryIcon,
  EmptyState,
  ErrorCard,
  Fab,
  IconButton,
  ItemCard,
  ProgressBar,
  Screen,
  ScreenTitle,
  SectionLabel,
  Sheet,
  Skeleton,
  Text,
  useDelayedFlag,
  useToast,
} from '../../components';
import { ActiveSessionBanner } from '../sessoes/ActiveSessionBanner';
import { spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';
import { useTheme } from '../../theme/useTheme';
import { lancamentoNovo, sessaoNova } from '../../navigation/routes';
import { useFichas, useUltimoTreino } from '../fitness/hooks';
import { buildWorkoutExercises, useWorkout } from '../fitness/treinoEmAndamento';
import { useActiveSession } from '../sessoes/activeSession';

type Feed = FeedResponse;
type GroupKey = 'morning' | 'afternoon' | 'night' | 'unscheduled';

const GROUPS: { key: GroupKey; label: string }[] = [
  { key: 'morning', label: 'Manhã' },
  { key: 'afternoon', label: 'Tarde' },
  { key: 'night', label: 'Noite' },
  { key: 'unscheduled', label: 'Sem horário' },
];

function updateFeed(client: ReturnType<typeof useQueryClient>, update: (feed: Feed) => Feed) {
  client.setQueryData<Feed>(queryKeys.feed, (current) => (current ? update(current) : current));
}

function groupCommitments(items: Feed['compromissos']) {
  const result = { morning: [], afternoon: [], night: [], unscheduled: [] } as Record<
    GroupKey,
    Feed['compromissos']
  >;
  items.forEach((item) => {
    const hour = item.horario == null ? null : Number(item.horario.slice(0, 2));
    const key: GroupKey =
      hour == null ? 'unscheduled' : hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'night';
    result[key].push(item);
  });
  return result;
}

function errorMessage(error: unknown) {
  return error instanceof ApiError && error.message
    ? error.message
    : 'Não deu para atualizar. Verifique sua conexão e tente novamente.';
}

export default function HojeScreen() {
  const router = useRouter();
  const client = useQueryClient();
  const toast = useToast();
  const { user, signOut } = useAuth();
  const { colors } = useTheme();
  const [profileOpen, setProfileOpen] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [workoutSheet, setWorkoutSheet] = useState(false);
  const [selectedFichaId, setSelectedFichaId] = useState<string>();
  const workout = useWorkout();
  const startWorkout = workout.start;
  const activeSession = useActiveSession();
  const fichas = useFichas(workoutSheet);
  const ultimo = useUltimoTreino(selectedFichaId);
  const delayedLoading = useDelayedFlag();
  const toggleCommitmentRef = useRef<(id: string, current: boolean) => void>(() => undefined);

  const feedQuery = useQuery({
    queryKey: queryKeys.feed,
    queryFn: () => request<Feed>('GET', '/feed'),
  });
  const refetch = feedQuery.refetch;
  const feed = feedQuery.data;

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refetch();
    });
    return () => subscription.remove();
  }, [refetch]);

  useEffect(() => {
    if (feed?.data && feed.data !== todayLocalDate()) void refetch();
  }, [feed?.data, refetch]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  const toggleCommitment = useCallback(
    async (id: string, current: boolean) => {
      if (!feed) return;
      const next = !current;
      updateFeed(client, (value) => ({
        ...value,
        progresso: {
          ...value.progresso,
          concluidos: Math.max(0, value.progresso.concluidos + (next ? 1 : -1)),
        },
        compromissos: value.compromissos.map((item) =>
          item.id === id ? { ...item, concluido: next } : item,
        ),
      }));
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      try {
        await requestVoid(next ? 'PUT' : 'DELETE', `/compromissos/${id}/conclusoes/${feed.data}`, {
          ...(next ? { body: { data: feed.data } } : {}),
        });
        if (next) {
          toast.show({
            tone: 'info',
            message: 'Concluído',
            action: { label: 'Desfazer', onPress: () => toggleCommitmentRef.current(id, true) },
          });
        }
      } catch (error) {
        updateFeed(client, (value) => ({
          ...value,
          progresso: {
            ...value.progresso,
            concluidos: Math.max(0, value.progresso.concluidos + (next ? -1 : 1)),
          },
          compromissos: value.compromissos.map((item) =>
            item.id === id ? { ...item, concluido: current } : item,
          ),
        }));
        toast.show({
          tone: 'error',
          message: errorMessage(error),
          action: {
            label: 'Tentar de novo',
            onPress: () => toggleCommitmentRef.current(id, current),
          },
        });
      } finally {
        await client.invalidateQueries({ queryKey: queryKeys.feed });
      }
    },
    [client, feed, toast],
  );

  const toggleMeal = useCallback(
    async (id: string, current: boolean) => {
      if (!feed) return;
      const next = !current;
      updateFeed(client, (value) => ({
        ...value,
        refeicoes: value.refeicoes.map((meal) =>
          meal.id === id ? { ...meal, comeu: next } : meal,
        ),
      }));
      try {
        await requestVoid(next ? 'PUT' : 'DELETE', `/refeicoes/${id}/registros/${feed.data}`, {
          ...(next ? { body: { data: feed.data } } : {}),
        });
      } catch (error) {
        updateFeed(client, (value) => ({
          ...value,
          refeicoes: value.refeicoes.map((meal) =>
            meal.id === id ? { ...meal, comeu: current } : meal,
          ),
        }));
        toast.show({ tone: 'error', message: errorMessage(error) });
      } finally {
        await client.invalidateQueries({ queryKey: queryKeys.feed });
      }
    },
    [client, feed, toast],
  );

  useEffect(() => {
    toggleCommitmentRef.current = (id, current) => void toggleCommitment(id, current);
  }, [toggleCommitment]);

  useEffect(() => {
    if (!selectedFichaId || !ultimo.data) return;
    if (activeSession.session) {
      toast.show({
        message: 'Finalize o cronômetro atual antes de iniciar um treino.',
        tone: 'info',
      });
      setTimeout(() => setSelectedFichaId(undefined), 0);
      return;
    }
    void startWorkout({
      fichaId: selectedFichaId,
      titulo: fichas.data?.find((item) => item.id === selectedFichaId)?.titulo ?? 'Treino',
      exercicios: buildWorkoutExercises(ultimo.data.exercicios),
    }).then((started) => {
      if (started) {
        setSelectedFichaId(undefined);
        setWorkoutSheet(false);
        router.push('/treino/andamento' as never);
      }
    });
  }, [
    activeSession.session,
    fichas.data,
    router,
    selectedFichaId,
    toast,
    ultimo.data,
    startWorkout,
  ]);

  if (feedQuery.isPending && delayedLoading) {
    return (
      <Screen>
        <Skeleton count={4} />
        <Skeleton count={2} height={120} />
      </Screen>
    );
  }
  if (feedQuery.isPending) {
    return (
      <Screen>
        <View />
      </Screen>
    );
  }
  if (feedQuery.isError || !feed) {
    return (
      <Screen>
        <ErrorCard
          title="Não deu para carregar o seu dia"
          detail={feedQuery.error instanceof Error ? feedQuery.error.message : undefined}
          onRetry={() => void feedQuery.refetch()}
        />
      </Screen>
    );
  }

  const groups = groupCommitments(feed.compromissos);
  const firstName = feed.nome.trim().split(/\s+/)[0] || 'Eduardo';
  const isEmpty = feed.compromissos.length === 0 && feed.refeicoes.length === 0;

  return (
    <Screen
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} />
      }
      footer={<Fab label="Novo" onPress={() => setNewOpen(true)} />}
    >
      <ActiveSessionBanner />
      <WorkoutHomeCard
        active={workout.treino}
        activeSeconds={workout.activeSeconds}
        onPress={() =>
          workout.treino ? router.push('/treino/andamento' as never) : setWorkoutSheet(true)
        }
      />
      <View style={styles.header}>
        <ScreenTitle
          title={`${feed.saudacao}, ${firstName}`}
          subtitle={formatDateLong(feed.data)}
        />
        <IconButton accessibilityLabel="Perfil" onPress={() => setProfileOpen(true)}>
          <Text variant="label">{firstName.charAt(0).toUpperCase()}</Text>
        </IconButton>
      </View>

      <View style={styles.progressHeader}>
        <Text variant="label" tone="secondary">
          {feed.progresso.concluidos} de {feed.progresso.total}
        </Text>
        <Text variant="label" tone="secondary">
          concluídos hoje
        </Text>
      </View>
      <ProgressBar
        value={feed.progresso.concluidos}
        max={feed.progresso.total}
        label="Progresso do dia"
      />

      {isEmpty ? (
        <View style={styles.empty}>
          <EmptyState
            title="Nada marcado para hoje"
            action={{ label: 'Abrir a Rotina', onPress: () => router.push('/(tabs)/rotina') }}
          />
        </View>
      ) : (
        GROUPS.map(({ key, label }) =>
          groups[key].length ? (
            <View key={key} style={styles.section}>
              <SectionLabel>{label}</SectionLabel>
              <View style={styles.cards}>
                {groups[key].map((item) => (
                  <CommitmentItem
                    key={item.id}
                    item={item}
                    onToggle={toggleCommitment}
                    onStart={() =>
                      router.push(
                        sessaoNova({
                          modulo: item.categoria === 'FITNESS' ? 'FITNESS' : 'ESTUDO',
                          compromissoId: item.id,
                          titulo: item.titulo,
                        }),
                      )
                    }
                  />
                ))}
              </View>
            </View>
          ) : null,
        )
      )}

      {feed.refeicoes.length > 0 && <Meals meals={feed.refeicoes} onToggle={toggleMeal} />}
      <ActivitySummary activity={feed.atividadeDoDia} />
      <FinanceSummary finance={feed.financeiro} onPress={() => router.push('/(tabs)/financeiro')} />

      <Sheet visible={newOpen} title="Novo" onClose={() => setNewOpen(false)}>
        <View style={styles.newList}>
          <NewRow label="Compromisso" onPress={() => router.push('/compromisso/novo')} />
          <NewRow label="Lançamento" onPress={() => router.push(lancamentoNovo())} />
          <NewRow
            label="Sessão de treino"
            category="FITNESS"
            onPress={() => router.push(sessaoNova({ modulo: 'FITNESS' }))}
          />
          <NewRow
            label="Sessão de estudo"
            category="ESTUDO"
            onPress={() => router.push(sessaoNova({ modulo: 'ESTUDO' }))}
          />
        </View>
      </Sheet>

      <Sheet visible={workoutSheet} title="Iniciar treino" onClose={() => setWorkoutSheet(false)}>
        <View style={styles.newList}>
          <NewRow
            label="Treino livre"
            category="FITNESS"
            onPress={() => {
              if (activeSession.session) {
                toast.show({
                  message: 'Finalize o cronômetro atual antes de iniciar um treino.',
                  tone: 'info',
                });
                return;
              }
              setWorkoutSheet(false);
              void workout.start({ titulo: 'Treino livre', exercicios: [] }).then((started) => {
                if (started) router.push('/treino/andamento' as never);
              });
            }}
          />
          {(Array.isArray(fichas.data) ? fichas.data : []).map((ficha) => (
            <NewRow
              key={ficha.id}
              label={`${ficha.letra} · ${ficha.titulo} · ${ficha.quantidadeExercicios} exercícios`}
              category="FITNESS"
              onPress={() => setSelectedFichaId(ficha.id)}
            />
          ))}
        </View>
      </Sheet>

      <Sheet visible={profileOpen} title="Perfil" onClose={() => setProfileOpen(false)}>
        <View style={styles.profile}>
          <View style={[styles.profileCircle, { backgroundColor: colors.accentSoft }]}>
            <Text variant="headline" tone="accent">
              {firstName.charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text variant="headline">{user?.nome ?? feed.nome}</Text>
          <Text variant="caption" tone="secondary">
            {user?.email ?? ''}
          </Text>
          <Button label="Sair" variant="ghost" icon="log-out" onPress={() => void signOut()} />
        </View>
      </Sheet>
    </Screen>
  );
}

function WorkoutHomeCard({
  active,
  activeSeconds,
  onPress,
}: {
  active: TreinoEmAndamento | null;
  activeSeconds: number;
  onPress: () => void;
}) {
  return (
    <Card onPress={onPress}>
      <View style={styles.workoutCard}>
        <CategoryIcon category="FITNESS" />
        <View style={styles.workoutCopy}>
          <Text variant="bodyStrong">{active ? 'Treino em andamento' : 'Seu treino'}</Text>
          <Text variant="caption" tone="secondary">
            {active
              ? `Continuar treino · ${formatClock(activeSeconds)}`
              : 'Organize suas séries e cargas'}
          </Text>
        </View>
        <Button
          label={active ? 'Continuar treino' : 'Iniciar treino'}
          variant="text"
          onPress={onPress}
        />
      </View>
    </Card>
  );
}

function CommitmentItem({
  item,
  onToggle,
  onStart,
}: {
  item: Feed['compromissos'][number];
  onToggle: (id: string, current: boolean) => void;
  onStart: () => void;
}) {
  const labels: Record<Categoria, string> = {
    FITNESS: 'Fitness',
    ESTUDO: 'Estudo',
    LEMBRETE: 'Lembrete',
    OUTRO: 'Outro',
  };
  const action = item.concluido
    ? 'feito'
    : item.categoria === 'FITNESS' || item.categoria === 'ESTUDO'
      ? 'iniciar'
      : 'check';
  const meta = item.horario
    ? `${item.horario.slice(0, 5)} · ${labels[item.categoria]}`
    : labels[item.categoria];
  return (
    <ItemCard
      category={item.categoria}
      title={item.titulo}
      meta={meta}
      action={action}
      onAction={() =>
        item.concluido || action === 'check' ? onToggle(item.id, item.concluido) : onStart()
      }
      onLongPress={
        item.categoria === 'FITNESS' && !item.concluido ? () => onToggle(item.id, false) : undefined
      }
    />
  );
}

function Meals({
  meals,
  onToggle,
}: {
  meals: Feed['refeicoes'];
  onToggle: (id: string, current: boolean) => void;
}) {
  return (
    <View style={styles.section}>
      <SectionLabel>Refeições</SectionLabel>
      <View style={styles.cards}>
        {meals.map((meal) => (
          <ItemCard
            key={meal.id}
            category="REFEICAO"
            title={meal.nome}
            meta={meal.horario ? meal.horario.slice(0, 5) : 'Sem horário'}
            action={meal.comeu ? 'feito' : 'check'}
            onAction={() => onToggle(meal.id, meal.comeu)}
          />
        ))}
      </View>
    </View>
  );
}

function ActivitySummary({ activity }: { activity: Feed['atividadeDoDia'] }) {
  return (
    <View style={styles.section}>
      <SectionLabel>Atividade de hoje</SectionLabel>
      <Card>
        <View style={styles.activityGrid}>
          <ActivityCell
            label="Fitness"
            value={formatDuration(activity.minutosFitness * 60)}
            category="FITNESS"
          />
          <ActivityCell
            label="Estudo"
            value={formatDuration(activity.minutosEstudo * 60)}
            category="ESTUDO"
          />
        </View>
        <Text variant="caption" tone="secondary" style={styles.sessionCaption}>
          {activity.sessoes} {activity.sessoes === 1 ? 'sessão' : 'sessões'}
        </Text>
      </Card>
    </View>
  );
}

function ActivityCell({
  category,
  label,
  value,
}: {
  category: 'FITNESS' | 'ESTUDO';
  label: string;
  value: string;
}) {
  return (
    <View style={styles.activityCell}>
      <CategoryIcon category={category} />
      <Text variant="caption" tone="secondary">
        {label}
      </Text>
      <Text variant="headline" style={styles.activityValue}>
        {value}
      </Text>
    </View>
  );
}

function FinanceSummary({
  finance,
  onPress,
}: {
  finance: Feed['financeiro'];
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.section}>
      <SectionLabel>Financeiro</SectionLabel>
      <Card variant="strong" onPress={onPress}>
        <Text variant="caption" tone="secondary">
          Saldo
        </Text>
        <Text variant="balance">{formatMoney(finance.saldo)}</Text>
        <View style={[styles.rule, { backgroundColor: colors.rule }]} />
        <View style={styles.financeGrid}>
          <View style={styles.financeItem}>
            <Text variant="caption" tone="secondary">
              Entradas do mês
            </Text>
            <Text variant="money" style={{ color: colors.finance.in }}>
              {formatMoney(finance.entradasDoMes, { sign: true })}
            </Text>
          </View>
          <View style={styles.financeItem}>
            <Text variant="caption" tone="secondary">
              Saídas do mês
            </Text>
            <Text variant="money" style={{ color: colors.finance.out }}>
              {formatMoney(-Math.abs(finance.saidasDoMes), { sign: true })}
            </Text>
          </View>
        </View>
      </Card>
    </View>
  );
}

function NewRow({
  label,
  category = 'OUTRO',
  onPress,
}: {
  label: string;
  category?: Categoria;
  onPress: () => void;
}) {
  return (
    <View style={styles.newRow}>
      <CategoryIcon category={category} />
      <Button label={label} variant="text" onPress={onPress} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  progressHeader: {
    marginTop: spacing[8],
    marginBottom: spacing[2],
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  activityValue: {
    fontFamily: typography.bodyStrong.fontFamily,
    fontSize: 17,
    lineHeight: 24,
    fontVariant: ['tabular-nums'],
  },
  empty: { marginTop: spacing[6] },
  section: { marginTop: spacing[6] },
  cards: { gap: spacing[2] },
  activityGrid: { flexDirection: 'row', gap: spacing[8] },
  activityCell: { flex: 1, gap: spacing[1] },
  sessionCaption: { marginTop: spacing[4] },
  rule: { height: 1, marginVertical: spacing[4] },
  financeGrid: { flexDirection: 'row', gap: spacing[4] },
  financeItem: { flex: 1 },
  profile: { alignItems: 'center', gap: spacing[2] },
  profileCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[2],
  },
  newList: { gap: spacing[1] },
  newRow: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  workoutCard: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  workoutCopy: { flex: 1, gap: spacing[1] },
});
