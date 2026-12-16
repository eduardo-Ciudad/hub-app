import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Path, Circle, Line } from 'react-native-svg';
import {
  Card,
  ErrorCard,
  IconButton,
  Screen,
  ScreenTitle,
  SegmentedControl,
  Skeleton,
  Text,
} from '../../../src/components';
import { useEvolucaoExercicio } from '../../../src/features/fitness/hooks';
import {
  chartPoints,
  chartSegments,
  formatMonthShort,
} from '../../../src/features/fitness/evolution';
import { formatForce, formatKg, formatNumberPtBr } from '../../../src/lib/format';
import { spacing } from '../../../src/theme/tokens';
import { useTheme } from '../../../src/theme/useTheme';

export default function ExerciseEvolutionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const [months, setMonths] = React.useState<3 | 6 | 12>(6);
  const query = useEvolucaoExercicio(id, months);
  const data = query.data;
  return (
    <Screen>
      <IconButton name="chevron-left" accessibilityLabel="Voltar" onPress={() => router.back()} />
      <ScreenTitle title={data?.nome ?? 'Evolução'} />
      <SegmentedControl
        options={[
          { label: '3 meses', value: '3' },
          { label: '6 meses', value: '6' },
          { label: '12 meses', value: '12' },
        ]}
        value={String(months) as '3' | '6' | '12'}
        onChange={(value) => setMonths(Number(value) as 3 | 6 | 12)}
      />
      {query.isPending ? (
        <Skeleton count={3} height={100} />
      ) : query.isError ? (
        <ErrorCard
          title="Não foi possível carregar a evolução"
          onRetry={() => void query.refetch()}
        />
      ) : data ? (
        <ScrollView contentContainerStyle={styles.content}>
          <Card style={styles.chartCard}>
            <Text variant="bodyStrong">Força estimada</Text>
            <Text variant="caption" tone="secondary">
              Estimativa de 1 repetição máxima pela melhor série.
            </Text>
            <EvolutionChart
              values={data.meses.map((item) => item.forcaEstimadaKg)}
              labels={data.meses.map((item) => formatMonthShort(item.mes))}
              color={colors.accent}
            />
          </Card>
          <Card style={styles.table}>
            <View style={styles.tableRow}>
              <Text variant="caption" tone="secondary" style={styles.month}>
                Mês
              </Text>
              <Text variant="caption" tone="secondary">
                Vezes
              </Text>
              <Text variant="caption" tone="secondary">
                Carga
              </Text>
              <Text variant="caption" tone="secondary">
                Volume
              </Text>
            </View>
            {data.meses.map((item) => (
              <View key={item.mes} style={styles.tableRow}>
                <Text variant="caption" style={styles.month}>
                  {formatMonthShort(item.mes)}
                </Text>
                <Text variant="caption">{formatNumberPtBr(item.vezes, 0)}</Text>
                <Text variant="caption">{formatForce(item.cargaMaximaKg)}</Text>
                <Text variant="caption">{formatKg(item.volumeKg, 0)}</Text>
              </View>
            ))}
          </Card>
        </ScrollView>
      ) : null}
    </Screen>
  );
}

function EvolutionChart({
  values,
  labels,
  color,
}: {
  values: (number | null)[];
  labels: string[];
  color: string;
}) {
  const width = 320;
  const height = 150;
  const chartWidth = width - 24;
  const chartHeight = height - 24;
  const segments = chartSegments(values, chartWidth, chartHeight);
  const points = chartPoints(values, chartWidth, chartHeight);
  const valid = values.filter((value): value is number => value != null);
  const trend =
    valid.length > 1
      ? `Força estimada ${valid[valid.length - 1] >= valid[0] ? 'subiu' : 'caiu'} de ${formatForce(valid[0])} para ${formatForce(valid[valid.length - 1])} em ${values.length} meses`
      : 'Força estimada sem dados suficientes para tendência';
  return (
    <View>
      <Svg width="100%" height={height} accessibilityLabel={trend}>
        <Line x1="0" y1={height - 24} x2={width} y2={height - 24} stroke={color} opacity={0.2} />
        {segments.map((path, index) => (
          <Path key={path + index} d={path} fill="none" stroke={color} strokeWidth={3} />
        ))}
        {points.map((point, index) => (
          <Circle
            key={`${index}-${point.x}-${point.y}`}
            cx={point.x}
            cy={point.y}
            r={4}
            fill={color}
          />
        ))}
      </Svg>
      <View style={styles.labels}>
        {labels.map((label, index) => (
          <Text key={`${label}-${index}`} variant="caption" tone="secondary">
            {label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing[4], paddingBottom: spacing[6] },
  chartCard: { gap: spacing[2] },
  table: { gap: spacing[2] },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing[2],
    minHeight: 32,
    alignItems: 'center',
  },
  month: { flex: 1 },
  labels: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: spacing[2] },
});
