import React, { useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/theme/useTheme';
import { spacing } from '../../src/theme/tokens';
import {
  Button,
  ErrorCard,
  ItemCard,
  Screen,
  ScreenTitle,
  Skeleton,
  Text,
} from '../../src/components';
import {
  useCompromissos,
  useRefeicoes,
  useToggleCompromisso,
  useToggleRefeicao,
} from '../../src/features/rotina/hooks';
import { RefeicaoSheet } from '../../src/features/rotina/RefeicaoSheet';

export default function RoutineScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const commitments = useCompromissos();
  const meals = useRefeicoes();
  const toggleCommitment = useToggleCompromisso();
  const toggleMeal = useToggleRefeicao();
  const [refreshing, setRefreshing] = useState(false);
  const [mealSheet, setMealSheet] = useState(false);
  const [selectedMeal, setSelectedMeal] = useState<
    import('../../src/api/types').RefeicaoResponse | null
  >(null);
  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([commitments.refetch(), meals.refetch()]);
    setRefreshing(false);
  };
  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={refreshing || commitments.isFetching || meals.isFetching}
          onRefresh={refresh}
          tintColor={colors.accent}
        />
      }
    >
      <ScreenTitle title="Rotina" />
      <Section
        title="Compromissos"
        action="Novo"
        onAction={() => router.push('/compromisso/novo')}
      />
      <ListState
        loading={commitments.isLoading}
        error={commitments.error}
        empty={!commitments.isLoading && !commitments.error && !commitments.data.length}
        emptyText="Nenhum compromisso ainda."
        retry={() => commitments.refetch()}
      >
        {commitments.data.map((item) => (
          <ItemCard
            key={item.id}
            category={item.categoria}
            title={item.titulo}
            dias={item.dias}
            active={item.ativo}
            action="switch"
            onToggle={(ativo) => toggleCommitment.mutate({ id: item.id, ativo })}
            meta={`${item.horario ? `${item.horario} · ` : ''}${label(item.categoria)}${item.notificar ? ' · notifica' : ''}${!item.ativo ? ' · pausado' : ''}`}
            onPress={() => router.push(`/compromisso/${item.id}` as never)}
          />
        ))}
      </ListState>
      <Section title="Refeições" action="Nova" onAction={() => setMealSheet(true)} />
      <ListState
        loading={meals.isLoading}
        error={meals.error}
        empty={!meals.isLoading && !meals.error && !meals.data.length}
        emptyText="Nenhuma refeição ainda."
        retry={() => meals.refetch()}
      >
        {meals.data.map((item) => (
          <ItemCard
            key={item.id}
            category="REFEICAO"
            title={item.nome}
            active={item.ativa}
            action="switch"
            onToggle={(ativa) => toggleMeal.mutate({ id: item.id, ativa })}
            meta={`${item.horario ?? 'Sem horário'}${!item.ativa ? ' · pausada' : ''}`}
            onPress={() => {
              setSelectedMeal(item);
              setMealSheet(true);
            }}
          />
        ))}
      </ListState>
      <RefeicaoSheet
        visible={mealSheet}
        meal={selectedMeal}
        onClose={() => {
          setMealSheet(false);
          setSelectedMeal(null);
        }}
      />
    </Screen>
  );
}

function label(value: string) {
  return value === 'FITNESS'
    ? 'Fitness'
    : value === 'ESTUDO'
      ? 'Estudo'
      : value === 'LEMBRETE'
        ? 'Lembrete'
        : 'Outro';
}

function Section({
  title,
  action,
  onAction,
}: {
  title: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <View style={styles.sectionHeader}>
      <Text variant="label" tone="secondary">
        {title}
      </Text>
      <Button
        label={action}
        accessibilityLabel={action}
        variant="text"
        icon="plus"
        onPress={onAction}
      />
    </View>
  );
}

function ListState({
  loading,
  error,
  empty,
  emptyText,
  retry,
  children,
}: {
  loading: boolean;
  error: Error | null;
  empty: boolean;
  emptyText: string;
  retry: () => void;
  children: React.ReactNode;
}) {
  const { colors } = useTheme();
  if (loading) return <Skeleton count={2} />;
  if (error)
    return (
      <ErrorCard title="Não deu para carregar a rotina" detail={error.message} onRetry={retry} />
    );
  if (empty)
    return (
      <View style={[styles.empty, { backgroundColor: colors.glass.base }]}>
        <Text variant="body" tone="secondary">
          {emptyText}
        </Text>
      </View>
    );
  return <View style={styles.list}>{children}</View>;
}

const styles = StyleSheet.create({
  sectionHeader: {
    marginTop: spacing[6],
    marginBottom: spacing[2],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  list: { gap: spacing[2] },
  empty: { borderRadius: 22, padding: 16 },
});
