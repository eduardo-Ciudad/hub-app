import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import {
  Button,
  Card,
  ConfirmDialog,
  ErrorCard,
  Icon,
  IconButton,
  Screen,
  Text,
  TextField,
} from '../../src/components';
import { ExerciseImage, ExercisePicker } from '../../src/features/fitness/ExercisePicker';
import { emptySerie, useWorkout } from '../../src/features/fitness/treinoEmAndamento';
import { grupoLabel } from '../../src/features/fitness/labels';
import { formatClock } from '../../src/lib/format';
import { spacing, radius } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';

export default function TreinoAndamento() {
  const router = useRouter();
  const workout = useWorkout();
  const { colors } = useTheme();
  useKeepAwake();
  const [picker, setPicker] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  if (!workout.hydrated)
    return (
      <Screen>
        <Text variant="body">Carregando treino...</Text>
      </Screen>
    );
  if (!workout.treino)
    return (
      <Screen>
        <ErrorCard title="Nenhum treino em andamento" onRetry={() => router.back()} />
      </Screen>
    );
  const treino = workout.treino;
  const paused = treino.status === 'paused';
  const setExercise = (
    exerciseIndex: number,
    update: (exercise: (typeof treino.exercicios)[number]) => (typeof treino.exercicios)[number],
  ) =>
    void workout.update((current) => ({
      ...current,
      exercicios: current.exercicios.map((item, index) =>
        index === exerciseIndex ? update(item) : item,
      ),
    }));
  const addExercises = (items: import('../../src/api/types').Exercicio[]) =>
    void workout.update((current) => ({
      ...current,
      exercicios: [
        ...current.exercicios,
        ...items
          .filter((item) => !current.exercicios.some((selected) => selected.id === item.id))
          .map((item) => ({
            id: item.id,
            nome: item.nome,
            grupoMuscular: item.grupoMuscular,
            imagem: item.imagens[0] ?? null,
            series: [emptySerie(), emptySerie(), emptySerie()],
          })),
      ],
    }));
  const finish = () => {
    const done = treino.exercicios.some((exercise) =>
      exercise.series.some((series) => series.feita),
    );
    if (!done) {
      setError('Marque pelo menos uma série feita antes de finalizar.');
      return;
    }
    setError('');
    router.push('/treino/resumo' as never);
  };
  return (
    <Screen
      footer={
        <View style={styles.footer}>
          <Button label="Finalizar" onPress={finish} />
        </View>
      }
    >
      <View style={styles.header}>
        <IconButton
          name="trash-2"
          accessibilityLabel="Descartar treino"
          onPress={() => setConfirm(true)}
        />
        <View style={styles.title}>
          <Text variant="title">{treino.titulo}</Text>
          <Text variant="caption" tone="secondary">
            {treino.fichaId ? 'Ficha' : 'Treino livre'}
          </Text>
        </View>
        <View style={{ width: 48 }} />
      </View>
      <View style={styles.timer}>
        <Text variant="balance">{formatClock(workout.activeSeconds)}</Text>
        <Text variant="caption" tone="secondary">
          {paused ? 'pausado' : 'tempo ativo'}
        </Text>
        <Button
          label={paused ? 'Retomar' : 'Pausar'}
          variant="ghost"
          icon={paused ? 'play' : 'pause'}
          onPress={() => void (paused ? workout.resume() : workout.pause())}
        />
      </View>
      <View style={styles.exerciseList}>
        {treino.exercicios.map((exercise, exerciseIndex) => (
          <Card key={exercise.id} style={styles.exerciseCard}>
            <View style={styles.exerciseHeader}>
              <ExerciseImage uri={exercise.imagem} size={56} />
              <View style={styles.exerciseCopy}>
                <Text variant="bodyStrong">{exercise.nome}</Text>
                <Text variant="caption" tone="secondary">
                  {grupoLabel(exercise.grupoMuscular)}
                </Text>
                {exercise.ultimaVez && (
                  <Text variant="caption" tone="secondary">
                    Última vez: {exercise.series.length}×{exercise.series[0]?.repeticoes || '—'}
                    {exercise.series[0]?.cargaKg ? ` · ${exercise.series[0].cargaKg} kg` : ''}
                  </Text>
                )}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remover ${exercise.nome}`}
                onPress={() =>
                  void workout.update((current) => ({
                    ...current,
                    exercicios: current.exercicios.filter((_, index) => index !== exerciseIndex),
                  }))
                }
                style={styles.iconButton}
              >
                <Icon name="trash-2" color={colors.finance.out} />
              </Pressable>
            </View>
            <View style={styles.series}>
              {exercise.series.map((series, seriesIndex) => (
                <View
                  key={`${exercise.id}-${seriesIndex}`}
                  style={[styles.seriesRow, { borderTopColor: colors.rule }]}
                >
                  <Text variant="bodyStrong" style={styles.seriesNumber}>
                    {seriesIndex + 1}
                  </Text>
                  <TextField
                    label={`Repetições série ${seriesIndex + 1}`}
                    value={String(series.repeticoes)}
                    onChangeText={(value) =>
                      setExercise(exerciseIndex, (item) => ({
                        ...item,
                        series: item.series.map((current, index) =>
                          index === seriesIndex
                            ? { ...current, repeticoes: value.replace(/[^0-9]/g, '') }
                            : current,
                        ),
                      }))
                    }
                    keyboardType="number-pad"
                    style={styles.numberInput}
                  />
                  <TextField
                    label={`Carga série ${seriesIndex + 1}`}
                    value={
                      series.cargaKg === '' || series.cargaKg === null ? '' : String(series.cargaKg)
                    }
                    onChangeText={(value) =>
                      setExercise(exerciseIndex, (item) => ({
                        ...item,
                        series: item.series.map((current, index) =>
                          index === seriesIndex
                            ? { ...current, cargaKg: value.replace(/[^0-9,\.]/g, '') }
                            : current,
                        ),
                      }))
                    }
                    keyboardType="decimal-pad"
                    placeholder="kg"
                    style={styles.numberInput}
                  />
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityLabel={`Marcar série ${seriesIndex + 1} de ${exercise.nome}`}
                    accessibilityState={{ checked: series.feita }}
                    onPress={() =>
                      setExercise(exerciseIndex, (item) => ({
                        ...item,
                        series: item.series.map((current, index) =>
                          index === seriesIndex ? { ...current, feita: !current.feita } : current,
                        ),
                      }))
                    }
                    style={[
                      styles.done,
                      {
                        borderColor: series.feita ? colors.accent : colors.rule,
                        backgroundColor: series.feita ? colors.accentSoft : colors.glass.base,
                      },
                    ]}
                  >
                    {series.feita && <Icon name="check" color={colors.accent} size={18} />}
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remover série ${seriesIndex + 1} de ${exercise.nome}`}
                    onPress={() =>
                      setExercise(exerciseIndex, (item) => ({
                        ...item,
                        series: item.series.filter((_, index) => index !== seriesIndex),
                      }))
                    }
                    style={styles.iconButton}
                  >
                    <Icon name="x" color={colors.text.secondary} size={18} />
                  </Pressable>
                </View>
              ))}
            </View>
            <Button
              label="Adicionar série"
              variant="text"
              onPress={() =>
                setExercise(exerciseIndex, (item) => ({
                  ...item,
                  series: [...item.series, emptySerie()],
                }))
              }
            />
          </Card>
        ))}
      </View>
      <Button
        label="Adicionar exercício"
        variant="ghost"
        icon="plus"
        onPress={() => setPicker(true)}
      />
      {error && (
        <Text accessibilityRole="alert" variant="label" style={{ color: colors.category.reminder }}>
          {error}
        </Text>
      )}
      <ExercisePicker
        visible={picker}
        initialSelected={treino.exercicios.map((item) => item.id)}
        onClose={() => setPicker(false)}
        onAdd={addExercises}
      />
      <ConfirmDialog
        visible={confirm}
        onClose={() => setConfirm(false)}
        title="Descartar treino?"
        buttons={[
          {
            label: 'Descartar',
            variant: 'ghost',
            onPress: () => {
              void workout.discard();
              setConfirm(false);
              router.dismissAll();
            },
          },
          { label: 'Cancelar', variant: 'text', onPress: () => setConfirm(false) },
        ]}
      >
        O tempo e as séries anotadas serão perdidos.
      </ConfirmDialog>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing[5],
  },
  title: { alignItems: 'center', gap: spacing[1] },
  timer: { alignItems: 'center', gap: spacing[2], marginBottom: spacing[5] },
  exerciseList: { gap: spacing[3] },
  exerciseCard: { padding: spacing[3], gap: spacing[3] },
  exerciseHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  exerciseCopy: { flex: 1, gap: 2 },
  series: { gap: spacing[2] },
  seriesRow: {
    borderTopWidth: 1,
    paddingTop: spacing[2],
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing[1],
  },
  seriesNumber: { width: 24, paddingBottom: spacing[3] },
  numberInput: { flex: 1, minWidth: 72 },
  done: {
    width: 48,
    height: 52,
    borderRadius: radius.control,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 0,
  },
  iconButton: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  footer: { flexDirection: 'row' },
});
