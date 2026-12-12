import { useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Card,
  CategoryIcon,
  EmptyState,
  ErrorCard,
  Fab,
  ItemCard,
  MonthSwitcher,
  Screen,
  ScreenTitle,
  SectionLabel,
  Skeleton,
  Text,
} from '../../src/components';
import { currentMonth, formatDateShort, formatMonth } from '../../src/lib/dates';
import { formatMoney } from '../../src/lib/format';
import { spacing } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';
import { lancamentoNovo } from '../../src/navigation/routes';
import { useFinanceiro } from '../../src/features/financeiro/hooks';

export default function FinanceScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [month, setMonth] = useState(currentMonth());
  const { saldo, resumo, transacoes } = useFinanceiro(month);
  const loading = saldo.isPending || resumo.isPending || transacoes.isPending;
  const error = saldo.isError || resumo.isError || transacoes.isError;
  const groups = useMemo(() => {
    const sorted = [...(transacoes.data ?? [])].sort((a, b) => b.data.localeCompare(a.data));
    return sorted.reduce<Record<string, typeof sorted>>((result, item) => {
      (result[item.data] ??= []).push(item);
      return result;
    }, {});
  }, [transacoes.data]);
  const refresh = () => void Promise.all([saldo.refetch(), resumo.refetch(), transacoes.refetch()]);
  return (
    <Screen
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={refresh} tintColor={colors.accent} />
      }
      footer={<Fab label="Lançar" onPress={() => router.push(lancamentoNovo({ tipo: 'SAIDA' }))} />}
    >
      <ScreenTitle title="Financeiro" />
      {saldo.isPending ? (
        <Skeleton height={100} />
      ) : saldo.isError ? (
        <ErrorCard title={`Não deu para carregar ${formatMonth(month)}`} onRetry={refresh} />
      ) : (
        <Card variant="strong" style={styles.balance}>
          <Text variant="caption" tone="secondary">
            Saldo total
          </Text>
          <Text variant="balance">{formatMoney(saldo.data?.saldo ?? 0)}</Text>
        </Card>
      )}
      <MonthSwitcher month={month} onChange={setMonth} />
      {error ? (
        <ErrorCard title={`Não deu para carregar ${formatMonth(month)}`} onRetry={refresh} />
      ) : loading ? (
        <Skeleton count={3} />
      ) : (
        <>
          <Card style={styles.summary}>
            <View style={styles.summaryRow}>
              <CategoryIcon category="ENTRADA" />
              <Text variant="bodyStrong" style={styles.summaryLabel}>
                Entradas
              </Text>
              <Text variant="bodyStrong" style={{ color: colors.finance.in }}>
                {formatMoney(resumo.data?.entradas ?? 0, { sign: true })}
              </Text>
            </View>
            <View style={[styles.rule, { backgroundColor: colors.rule }]} />
            <View style={styles.summaryRow}>
              <CategoryIcon category="SAIDA" />
              <Text variant="bodyStrong" style={styles.summaryLabel}>
                Saídas
              </Text>
              <Text variant="bodyStrong" style={{ color: colors.finance.out }}>
                {formatMoney(-(resumo.data?.saidas ?? 0), { sign: true })}
              </Text>
            </View>
            <View style={[styles.rule, { backgroundColor: colors.rule }]} />
            <View style={styles.summaryRow}>
              <Text variant="bodyStrong" style={styles.summaryLabel}>
                Saldo do mês
              </Text>
              <Text variant="bodyStrong">
                {formatMoney(resumo.data?.saldo ?? 0, { sign: true })}
              </Text>
            </View>
          </Card>
          {Object.keys(groups).length === 0 ? (
            <EmptyState
              icon="wallet"
              title={`Nenhum lançamento em ${formatMonth(month).toLowerCase()}`}
              text="Entradas e saídas do mês aparecem aqui."
              action={{
                label: 'Lançar agora',
                onPress: () => router.push(lancamentoNovo({ tipo: 'SAIDA' })),
              }}
            />
          ) : (
            Object.entries(groups).map(([date, items]) => (
              <View key={date} style={styles.group}>
                <SectionLabel>{formatDateShort(date)}</SectionLabel>
                {items.map((item) => (
                  <ItemCard
                    key={item.id}
                    category={item.tipo}
                    title={item.descricao}
                    meta={item.tipo === 'ENTRADA' ? 'Entrada' : 'Saída'}
                    action="valor"
                    value={item.tipo === 'SAIDA' ? -item.valor : item.valor}
                    onPress={() => router.push(lancamentoNovo({ id: item.id, mes: month }))}
                  />
                ))}
              </View>
            ))
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  balance: { marginTop: spacing[6], gap: spacing[1] },
  summary: { marginTop: spacing[4], gap: spacing[3] },
  summaryRow: { minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  summaryLabel: { flex: 1 },
  rule: { height: 1 },
  group: { marginTop: spacing[5], gap: spacing[2] },
});
