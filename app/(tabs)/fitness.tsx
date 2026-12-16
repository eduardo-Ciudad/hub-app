import React from 'react';
import { Image, RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Card,
  EmptyState,
  ErrorCard,
  Fab,
  Icon,
  Screen,
  ScreenTitle,
  Skeleton,
  Text,
  MonthSwitcher,
  SegmentedControl,
  SectionLabel,
} from '../../src/components';
import { useTheme } from '../../src/theme/useTheme';
import { radius, spacing } from '../../src/theme/tokens';
import { grupoLabel } from '../../src/features/fitness/labels';
import { useFichas, useResumoTreinos } from '../../src/features/fitness/hooks';
import { currentMonth, formatMonth } from '../../src/lib/dates';
import { formatDurationLong, formatForce, formatKg, formatNumberPtBr } from '../../src/lib/format';
import { monthDays } from '../../src/features/fitness/evolution';
import { IniciarTreinoSheet } from '../../src/features/fitness/IniciarTreinoSheet';
import { useIniciarTreino } from '../../src/features/fitness/useIniciarTreino';

export default function FitnessScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [view, setView] = React.useState<'fichas' | 'evolucao'>('fichas');
  const [month, setMonth] = React.useState(currentMonth());
  const query = useFichas();
  const resumo = useResumoTreinos(month);
  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={query.isFetching}
          onRefresh={() => void query.refetch()}
          tintColor={colors.accent}
        />
      }
    >
      <ScreenTitle title="Fitness" />
      <SegmentedControl
        options={[
          { label: 'Fichas', value: 'fichas' },
          { label: 'Evolução', value: 'evolucao' },
        ]}
        value={view}
        onChange={setView}
      />
      {view === 'evolucao' ? (
        <EvolutionView month={month} onMonthChange={setMonth} query={resumo} router={router} />
      ) : (
        <FichasView query={query} router={router} colors={colors} />
      )}
      {view === 'fichas' && (
        <Fab label="Nova ficha" onPress={() => router.push('/ficha/nova' as never)} />
      )}
    </Screen>
  );
}

function FichasView({
  query,
  router,
  colors,
}: {
  query: ReturnType<typeof useFichas>;
  router: ReturnType<typeof useRouter>;
  colors: ReturnType<typeof useTheme>['colors'];
}) {
  return (
    <>
      {query.isLoading ? (
        <Skeleton count={3} height={136} />
      ) : query.error ? (
        <ErrorCard
          title="Não foi possível carregar suas fichas"
          detail={query.error.message}
          onRetry={() => void query.refetch()}
        />
      ) : query.data?.length ? (
        <View style={styles.list}>
          {query.data.map((ficha) => (
            <Card
              key={ficha.id}
              onPress={() => router.push(`/ficha/${ficha.id}` as never)}
              style={styles.card}
            >
              <View style={[styles.letter, { backgroundColor: colors.accentSoft }]}>
                <Text variant="title" style={{ color: colors.accent }}>
                  {ficha.letra}
                </Text>
              </View>
              <View style={styles.copy}>
                <Text variant="bodyStrong">{ficha.titulo}</Text>
                {ficha.descricao && (
                  <Text variant="caption" tone="secondary" numberOfLines={1}>
                    {ficha.descricao}
                  </Text>
                )}
                <Text variant="caption" tone="secondary">
                  {ficha.quantidadeExercicios}{' '}
                  {ficha.quantidadeExercicios === 1 ? 'exercício' : 'exercícios'}
                </Text>
                <View style={styles.chips}>
                  {ficha.gruposMusculares.map((grupo) => (
                    <View
                      key={grupo}
                      style={[styles.chip, { backgroundColor: colors.glass.subtle }]}
                    >
                      <Text variant="caption" tone="secondary">
                        {grupoLabel(grupo)}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
              <Icon name="chevron-right" color={colors.text.secondary} />
            </Card>
          ))}
        </View>
      ) : (
        <EmptyState
          icon="dumbbell"
          title="Nenhuma ficha ainda"
          text="Monte suas fichas A, B, C e organize seus treinos."
          action={{
            label: 'Criar primeira ficha',
            onPress: () => router.push('/ficha/nova' as never),
          }}
        />
      )}
    </>
  );
}

function EvolutionView({
  month,
  onMonthChange,
  query,
  router,
}: {
  month: string;
  onMonthChange: (month: string) => void;
  query: ReturnType<typeof useResumoTreinos>;
  router: ReturnType<typeof useRouter>;
}) {
  const { colors } = useTheme();
  const [workoutSheet, setWorkoutSheet] = React.useState(false);
  const fichas = useFichas(workoutSheet);
  const iniciarTreino = useIniciarTreino(() => setWorkoutSheet(false));
  if (query.isPending) return <Skeleton count={5} height={90} />;
  if (query.isError)
    return (
      <ErrorCard
        title={`Não foi possível carregar ${formatMonth(month)}`}
        onRetry={() => void query.refetch()}
      />
    );
  const data = query.data;
  if (!data) return null;
  const maxGroup = Math.max(...data.porGrupo.map((item) => item.volumeKg), 0);
  const calendar = monthDays(month);
  const days = new Set(data.diasComTreino);
  return (
    <View style={styles.evolution}>
      <MonthSwitcher month={month} onChange={onMonthChange} />
      <View style={styles.highlights}>
        <Highlight
          label="Treinos"
          value={String(data.treinos)}
          variation={data.comparacao.treinos}
        />
        <Highlight label="Tempo total" value={formatDurationLong(data.duracaoTotalSegundos)} />
        <Highlight label="Séries" value={formatNumberPtBr(data.series, 0)} />
        <Highlight
          label="Volume"
          value={formatKg(data.volumeKg, 0)}
          variation={data.comparacao.volumeKg}
        />
      </View>
      {data.treinos === 0 ? (
        <EmptyState
          icon="dumbbell"
          title="Nenhum treino neste mês"
          text="Comece um treino para acompanhar sua evolução."
          action={{ label: 'Iniciar treino', onPress: () => setWorkoutSheet(true) }}
        />
      ) : (
        <>
          <Card style={styles.calendarCard}>
            <Text variant="bodyStrong">Dias com treino</Text>
            <View style={styles.weekdays}>
              {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((day, index) => (
                <Text
                  key={`${day}-${index}`}
                  variant="caption"
                  tone="secondary"
                  style={styles.dayCell}
                >
                  {day}
                </Text>
              ))}
            </View>
            <View style={styles.calendarGrid}>
              {Array.from({ length: calendar.offset }).map((_, index) => (
                <View key={`empty-${index}`} style={styles.dayCell} />
              ))}
              {calendar.days.map((day) => {
                const date = `${month}-${String(day).padStart(2, '0')}`;
                const marked = days.has(date);
                return (
                  <View
                    key={date}
                    accessibilityLabel={marked ? `${date}, dia com treino` : date}
                    style={[
                      styles.dayCell,
                      marked && { backgroundColor: colors.accentSoft },
                      styles.calendarDay,
                    ]}
                  >
                    <Text variant="caption" style={marked ? { color: colors.accent } : undefined}>
                      {day}
                    </Text>
                  </View>
                );
              })}
            </View>
          </Card>
          {!!data.recordes.length && (
            <Card style={styles.records}>
              <Text variant="bodyStrong">Recordes do mês</Text>
              {data.recordes.map((record) => (
                <Text key={record.id} variant="body">
                  {record.nome}: {formatForce(record.forcaEstimadaKg)}, antes{' '}
                  {formatForce(record.anteriorKg)}
                </Text>
              ))}
            </Card>
          )}
          <SectionLabel>Volume por grupo muscular</SectionLabel>
          <Card style={styles.groupCard}>
            {data.porGrupo.map((item) => (
              <View key={item.grupoMuscular} style={styles.groupRow}>
                <View style={styles.groupText}>
                  <Text variant="caption">{grupoLabel(item.grupoMuscular)}</Text>
                  <Text variant="caption" tone="secondary">
                    {formatKg(item.volumeKg, 0)}
                  </Text>
                </View>
                <View style={[styles.barTrack, { backgroundColor: colors.glass.subtle }]}>
                  <View
                    accessibilityLabel={`${grupoLabel(item.grupoMuscular)}: ${maxGroup ? (item.volumeKg / maxGroup) * 100 : 0}%`}
                    style={[
                      styles.bar,
                      {
                        width: `${maxGroup ? (item.volumeKg / maxGroup) * 100 : 0}%`,
                        backgroundColor: colors.accent,
                      },
                    ]}
                  />
                </View>
              </View>
            ))}
          </Card>
          <SectionLabel>Exercícios do mês</SectionLabel>
          <View style={styles.exerciseList}>
            {data.exercicios.map((exercise) => (
              <Card
                key={exercise.id}
                onPress={() => router.push(`/exercicio/${exercise.id}/evolucao` as never)}
                style={styles.exerciseCard}
              >
                <View style={[styles.exerciseImage, { backgroundColor: colors.glass.subtle }]}>
                  {exercise.imagem ? (
                    <Image source={{ uri: exercise.imagem }} style={styles.exerciseImage} />
                  ) : (
                    <Icon name="dumbbell" color={colors.text.secondary} />
                  )}
                </View>
                <View style={styles.exerciseCopy}>
                  <View style={styles.exerciseTitle}>
                    <Text variant="bodyStrong" numberOfLines={1}>
                      {exercise.nome}
                    </Text>
                    {exercise.recorde && (
                      <View style={[styles.recordBadge, { backgroundColor: colors.accentSoft }]}>
                        <Text variant="caption" style={{ color: colors.accent }}>
                          Recorde
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text variant="caption" tone="secondary">
                    {exercise.vezes}x · máx. {formatKg(exercise.cargaMaximaKg)} · força{' '}
                    {formatForce(exercise.forcaEstimadaKg)}
                  </Text>
                  {exercise.variacaoForcaKg != null && exercise.variacaoForcaKg !== 0 && (
                    <Text
                      variant="caption"
                      style={{
                        color:
                          exercise.variacaoForcaKg > 0 ? colors.finance.in : colors.finance.out,
                      }}
                    >
                      {exercise.variacaoForcaKg > 0 ? '↑' : '↓'}{' '}
                      {formatForce(Math.abs(exercise.variacaoForcaKg))}
                    </Text>
                  )}
                </View>
                <Icon name="chevron-right" color={colors.text.secondary} />
              </Card>
            ))}
          </View>
        </>
      )}
      <IniciarTreinoSheet
        visible={workoutSheet}
        fichas={fichas.data ?? []}
        activeSession={iniciarTreino.activeSession}
        onClose={() => setWorkoutSheet(false)}
        onStartFree={iniciarTreino.startFree}
        onStartFicha={iniciarTreino.startFicha}
      />
    </View>
  );
}

function Highlight({
  label,
  value,
  variation = 0,
}: {
  label: string;
  value: string;
  variation?: number;
}) {
  const { colors } = useTheme();
  return (
    <Card accessibilityLabel={`${label}: ${value}`} style={styles.highlight}>
      <Text variant="caption" tone="secondary">
        {label}
      </Text>
      <Text variant="title">{value}</Text>
      {variation !== 0 && (
        <Text
          variant="caption"
          style={{ color: variation > 0 ? colors.finance.in : colors.finance.out }}
        >
          {variation > 0 ? '↑' : '↓'} {formatNumberPtBr(Math.abs(variation))}
        </Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  evolution: { gap: spacing[4] },
  highlights: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  highlight: { flexBasis: '48%', flexGrow: 1, gap: spacing[1], minHeight: 92 },
  calendarCard: { gap: spacing[3] },
  weekdays: { flexDirection: 'row' },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.285%', minHeight: 32, alignItems: 'center', justifyContent: 'center' },
  calendarDay: { borderRadius: radius.pill },
  records: { gap: spacing[2] },
  groupCard: { gap: spacing[3] },
  groupRow: { gap: spacing[1] },
  groupText: { flexDirection: 'row', justifyContent: 'space-between' },
  barTrack: { height: 8, borderRadius: radius.pill, overflow: 'hidden' },
  bar: { height: '100%', borderRadius: radius.pill },
  exerciseList: { gap: spacing[2] },
  exerciseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    padding: spacing[3],
  },
  exerciseImage: {
    width: 48,
    height: 48,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exerciseCopy: { flex: 1, gap: spacing[1] },
  exerciseTitle: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  recordBadge: {
    borderRadius: radius.pill,
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
  },
  list: { gap: spacing[3] },
  card: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing[3], padding: spacing[4] },
  letter: {
    width: 48,
    height: 48,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { flex: 1, gap: spacing[1] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[1], marginTop: spacing[1] },
  chip: { borderRadius: radius.pill, paddingHorizontal: spacing[2], paddingVertical: spacing[1] },
});
