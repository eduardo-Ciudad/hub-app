import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Card, ErrorCard, IconButton, Screen, Skeleton, Text } from '../../src/components';
import { useTreinoRealizado } from '../../src/features/fitness/hooks';
import { grupoLabel } from '../../src/features/fitness/labels';
import { formatClock } from '../../src/lib/format';
import { spacing, radius } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';

export default function TreinoDetalhe() {
  const { sessaoId } = useLocalSearchParams<{ sessaoId: string }>();
  const router = useRouter();
  const query = useTreinoRealizado(sessaoId);
  const { colors } = useTheme();
  if (query.isPending)
    return (
      <Screen>
        <Skeleton count={3} height={100} />
      </Screen>
    );
  if (query.isError || !query.data)
    return (
      <Screen>
        <ErrorCard
          title="Treino não encontrado"
          detail={query.error?.message}
          onRetry={() => void query.refetch()}
        />
      </Screen>
    );
  const treino = query.data;
  return (
    <Screen>
      <View style={styles.header}>
        <IconButton name="x" accessibilityLabel="Fechar" onPress={() => router.back()} />
        <View style={styles.heading}>
          <Text variant="title">
            {treino.fichaLetra ? `${treino.fichaLetra} · ` : ''}
            {treino.fichaTitulo ?? treino.titulo}
          </Text>
          <Text variant="caption" tone="secondary">
            {formatClock(treino.duracaoSegundos)} · {treino.volumeKg.toFixed(2)} kg
          </Text>
        </View>
        <View style={{ width: 48 }} />
      </View>
      <View style={styles.list}>
        {treino.exercicios.map((exercise) => (
          <Card key={exercise.id}>
            <View style={styles.exerciseHeader}>
              {exercise.imagem ? (
                <Image source={{ uri: exercise.imagem }} style={styles.image} />
              ) : (
                <View style={[styles.image, { backgroundColor: colors.accentSoft }]}>
                  <Text variant="headline" tone="accent">
                    {exercise.nome.charAt(0)}
                  </Text>
                </View>
              )}
              <View style={styles.copy}>
                <Text variant="bodyStrong">{exercise.nome}</Text>
                <Text variant="caption" tone="secondary">
                  {grupoLabel(exercise.grupoMuscular)}
                </Text>
              </View>
            </View>
            {exercise.series.map((series, index) => (
              <Text key={index} variant="body">
                {index + 1}. {series.repeticoes} repetições
                {series.cargaKg !== null ? ` · ${series.cargaKg} kg` : ''}
              </Text>
            ))}
            <Text variant="caption" tone="secondary">
              Volume {exercise.volumeKg.toFixed(2)} kg
            </Text>
          </Card>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing[6],
  },
  heading: { alignItems: 'center', gap: spacing[1] },
  list: { gap: spacing[3] },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    marginBottom: spacing[3],
  },
  copy: { flex: 1, gap: spacing[1] },
  image: {
    width: 48,
    height: 48,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
