import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { ApiError, request } from '../../src/api/client';
import { Button, Icon, Screen, ScreenTitle, Text, TextField, useToast } from '../../src/components';
import { clearWorkout, getSnapshot } from '../../src/features/fitness/treinoEmAndamento';
import { buildWorkoutPayload } from '../../src/features/fitness/treinoUtils';
import { enqueueWorkout } from '../../src/features/fitness/treinoSyncQueue';
import { queryClient } from '../../src/api/queryClient';
import { queryKeys } from '../../src/api/queryKeys';
import { formatClock } from '../../src/lib/format';
import { useTheme } from '../../src/theme/useTheme';

export default function TreinoResumo() {
  const router = useRouter();
  const toast = useToast();
  const { colors } = useTheme();
  const [observation, setObservation] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [now] = useState(() => new Date().toISOString());
  const treino = getSnapshot().treino;
  useEffect(() => {
    if (!treino) router.replace('/fitness' as never);
  }, [router, treino]);
  if (!treino) return null;
  const payload = buildWorkoutPayload(treino, now, observation);
  const doneSeries = treino.exercicios.reduce(
    (total, item) => total + item.series.filter((series) => series.feita).length,
    0,
  );
  const doneExercises = treino.exercicios.filter((item) =>
    item.series.some((series) => series.feita),
  ).length;
  const volume = treino.exercicios.reduce(
    (total, item) =>
      total +
      item.series
        .filter((series) => series.feita)
        .reduce(
          (sum, series) =>
            sum +
            (Number(series.repeticoes) || 0) *
              (parseFloat(String(series.cargaKg).replace(',', '.')) || 0),
          0,
        ),
    0,
  );
  const save = async () => {
    setError('');
    const built = buildWorkoutPayload(treino, new Date().toISOString(), observation);
    if (!built.body) {
      setError(built.error ?? 'Revise os dados do treino.');
      return;
    }
    setSaving(true);
    try {
      await request('POST', '/treinos/sessoes', { body: built.body });
      await clearWorkout();
      await queryClient.invalidateQueries({ queryKey: queryKeys.feed });
      await queryClient.invalidateQueries({ queryKey: ['sessoes'] });
      await queryClient.invalidateQueries({ queryKey: ['fitness'] });
      toast.show({ message: 'Treino salvo.', tone: 'info' });
      router.replace(`/treino/${built.body.id}` as never);
    } catch (caught) {
      if (caught instanceof ApiError && (caught.kind === 'network' || caught.kind === 'timeout')) {
        await enqueueWorkout(built.body);
        await clearWorkout();
        toast.show({
          message: 'Treino salvo no aparelho, enviaremos quando houver conexão.',
          tone: 'info',
        });
        router.dismissAll();
      } else
        setError(caught instanceof Error ? caught.message : 'Não foi possível salvar o treino.');
    } finally {
      setSaving(false);
    }
  };
  return (
    <Screen
      footer={
        <Button
          label="Salvar treino"
          onPress={() => void save()}
          loading={saving}
          disabled={!payload.body}
        />
      }
    >
      <ScreenTitle title="Resumo do treino" subtitle={treino.titulo} />
      <View style={{ gap: 12, marginTop: 24 }}>
        <Text variant="headline">{formatClock(getSnapshot().activeSeconds)}</Text>
        <Text variant="body" tone="secondary">
          {doneExercises} exercícios · {doneSeries} séries · {volume.toFixed(2)} kg
        </Text>
        <TextField
          label="Observação (opcional)"
          value={observation}
          onChangeText={setObservation}
          multiline
          placeholder="Como foi?"
          style={{ height: 96, textAlignVertical: 'top' }}
        />
        {error && (
          <View accessible accessibilityRole="alert" style={{ flexDirection: 'row', gap: 8 }}>
            <Icon name="circle-alert" color={colors.category.reminder} />
            <Text variant="body" style={{ color: colors.category.reminder }}>
              {error}
            </Text>
          </View>
        )}
      </View>
    </Screen>
  );
}
