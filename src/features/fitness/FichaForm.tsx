import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { Exercicio, ExercicioResumo, FichaRequest } from '../../api/types';
import {
  Button,
  Card,
  ConfirmDialog,
  Icon,
  IconButton,
  Screen,
  Text,
  TextField,
} from '../../components';
import { spacing } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';
import { ExerciseImage, ExercisePicker } from './ExercisePicker';
import { useCreateFicha, useDeleteFicha, useFicha, useFichas, useUpdateFicha } from './hooks';
import { grupoLabel } from './labels';

export default function FichaForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existingQuery = useFicha(id);
  const fichas = useFichas();
  if (id && existingQuery.isLoading)
    return (
      <Screen>
        <Text variant="body">Carregando ficha...</Text>
      </Screen>
    );
  return (
    <FichaEditor
      id={id}
      existing={existingQuery.data}
      usedLetters={fichas.data?.map((item) => item.letra) ?? []}
    />
  );
}

function FichaEditor({
  id,
  existing,
  usedLetters,
}: {
  id?: string;
  existing?: import('../../api/types').Ficha;
  usedLetters: string[];
}) {
  const router = useRouter();
  const { colors } = useTheme();
  const create = useCreateFicha();
  const update = useUpdateFicha();
  const remove = useDeleteFicha();
  const suggestion = useMemo(() => {
    const nextLetter =
      Array.from({ length: 26 }, (_, index) => 65 + index).find(
        (letter) => !usedLetters.includes(String.fromCharCode(letter)),
      ) ?? 65;
    return String.fromCharCode(nextLetter);
  }, [usedLetters]);
  const [letterTyped, setLetterTyped] = useState<string | undefined>(existing?.letra);
  const [title, setTitle] = useState(existing?.titulo ?? '');
  const [description, setDescription] = useState(existing?.descricao ?? '');
  const [exercises, setExercises] = useState<ExercicioResumo[]>(existing?.exercicios ?? []);
  const [picker, setPicker] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [letterError, setLetterError] = useState('');
  const [formError, setFormError] = useState('');
  const inactive = exercises.some((exercise) => !exercise.ativo);
  const letter = letterTyped ?? suggestion;
  const valid =
    /^[A-Z]$/.test(letter) && Boolean(title.trim()) && exercises.length > 0 && !inactive;
  const move = (index: number, offset: number) =>
    setExercises((current) => {
      const next = index + offset;
      if (next < 0 || next >= current.length) return current;
      const copy = [...current];
      [copy[index], copy[next]] = [copy[next], copy[index]];
      return copy;
    });
  const addExercises = (items: Exercicio[]) =>
    setExercises((current) => {
      const known = new Set(current.map((item) => item.id));
      return [
        ...current,
        ...items
          .filter((item) => !known.has(item.id))
          .map((item) => ({
            id: item.id,
            nome: item.nome,
            grupoMuscular: item.grupoMuscular,
            equipamento: item.equipamento,
            imagem: item.imagens[0] ?? null,
            ativo: true,
          })),
      ];
    });
  const save = async () => {
    setLetterError('');
    setFormError('');
    if (!valid) return;
    const body: FichaRequest = {
      letra: letter,
      titulo: title.trim(),
      ...(description.trim() ? { descricao: description.trim() } : {}),
      exercicioIds: exercises.map((exercise) => exercise.id),
    };
    try {
      if (id) await update.mutateAsync({ id, body });
      else await create.mutateAsync(body);
      router.replace('/fitness' as never);
    } catch (error) {
      const api = error as { campos?: Record<string, string>; message?: string };
      setLetterError(api.campos?.letra ?? (api.message?.includes('letra') ? api.message : ''));
      setFormError(api.campos ? '' : (api.message ?? 'Não foi possível salvar.'));
    }
  };
  const destroy = async () => {
    if (!id) return;
    await remove.mutateAsync(id);
    setConfirm(false);
    router.replace('/fitness' as never);
  };
  return (
    <Screen
      footer={
        <View style={styles.footer}>
          {id && (
            <Button
              label="Excluir"
              variant="text"
              icon="trash-2"
              color={colors.finance.out}
              onPress={() => setConfirm(true)}
            />
          )}
          <Button
            label="Salvar"
            onPress={() => void save()}
            disabled={!valid}
            loading={create.isPending || update.isPending}
            style={styles.save}
          />
        </View>
      }
    >
      <View style={styles.header}>
        <IconButton name="x" accessibilityLabel="Fechar" onPress={() => router.back()} />
        <Text variant="title">{id ? 'Editar ficha' : 'Nova ficha'}</Text>
        <View style={{ width: 48 }} />
      </View>
      <View style={styles.form}>
        <TextField
          label="Letra"
          value={letter}
          onChangeText={(value) => {
            setLetterTyped(value.slice(-1).toUpperCase());
            setLetterError('');
          }}
          maxLength={1}
          error={letterError}
          placeholder={suggestion}
        />
        <TextField
          label="Título"
          value={title}
          onChangeText={setTitle}
          maxLength={60}
          placeholder="Ex.: Força e hipertrofia"
        />
        <TextField
          label="Descrição (opcional)"
          value={description}
          onChangeText={setDescription}
          maxLength={280}
          multiline
          placeholder="Um resumo para lembrar o foco desta ficha"
        />
        <View style={styles.sectionHeader}>
          <Text variant="bodyStrong">Exercícios</Text>
          <Text variant="caption" tone="secondary">
            {exercises.length} selecionados
          </Text>
        </View>
        <View style={styles.exerciseList}>
          {exercises.map((exercise, index) => (
            <Card key={exercise.id} style={styles.exerciseCard}>
              <ExerciseImage uri={exercise.imagem} size={48} />
              <View style={styles.exerciseCopy}>
                <Text variant="bodyStrong">{exercise.nome}</Text>
                <Text variant="caption" tone="secondary">
                  {grupoLabel(exercise.grupoMuscular)}
                </Text>
                {!exercise.ativo && (
                  <Text variant="caption" style={{ color: colors.category.reminder }}>
                    Removido do catálogo
                  </Text>
                )}
              </View>
              <View style={styles.reorder}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Subir ${exercise.nome}`}
                  onPress={() => move(index, -1)}
                  disabled={index === 0}
                >
                  <Icon
                    name="chevron-left"
                    color={index === 0 ? colors.text.tertiary : colors.text.secondary}
                  />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Descer ${exercise.nome}`}
                  onPress={() => move(index, 1)}
                  disabled={index === exercises.length - 1}
                >
                  <Icon
                    name="chevron-right"
                    color={
                      index === exercises.length - 1 ? colors.text.tertiary : colors.text.secondary
                    }
                  />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remover ${exercise.nome}`}
                  onPress={() =>
                    setExercises((current) => current.filter((item) => item.id !== exercise.id))
                  }
                >
                  <Icon name="trash-2" color={colors.finance.out} />
                </Pressable>
              </View>
            </Card>
          ))}
        </View>
        <Button
          label="Adicionar exercícios"
          variant="ghost"
          icon="plus"
          onPress={() => setPicker(true)}
        />
        {inactive && (
          <Text
            accessibilityRole="alert"
            variant="caption"
            style={{ color: colors.category.reminder }}
          >
            Retire os exercícios removidos do catálogo para salvar.
          </Text>
        )}
        {formError && (
          <Text
            accessibilityRole="alert"
            variant="label"
            style={{ color: colors.category.reminder }}
          >
            {formError}
          </Text>
        )}
      </View>
      <ExercisePicker
        visible={picker}
        initialSelected={exercises.map((item) => item.id)}
        onClose={() => setPicker(false)}
        onAdd={addExercises}
      />
      <ConfirmDialog
        visible={confirm}
        onClose={() => setConfirm(false)}
        title={`Excluir ${title || 'esta ficha'}?`}
        buttons={[
          { label: 'Excluir', icon: 'trash-2', variant: 'ghost', onPress: () => void destroy() },
          { label: 'Cancelar', variant: 'text', onPress: () => setConfirm(false) },
        ]}
      >
        Esta ação remove a ficha e a ordem dos exercícios.
      </ConfirmDialog>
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
  form: { gap: spacing[5] },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  exerciseList: { gap: spacing[2] },
  exerciseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    padding: spacing[2],
  },
  exerciseCopy: { flex: 1, gap: 2 },
  reorder: { flexDirection: 'row', alignItems: 'center' },
  footer: { flexDirection: 'row', gap: spacing[2] },
  save: { flex: 1 },
});
