/* eslint-disable react-hooks/set-state-in-effect */
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { RefeicaoResponse } from '../../api/types';
import {
  Button,
  ConfirmDialog,
  Sheet,
  Switch,
  Text,
  TextField,
  TimeField,
  useToast,
} from '../../components';
import {
  useCreateRefeicao,
  useDeleteRefeicao,
  useToggleRefeicao,
  useUpdateRefeicao,
} from './hooks';

export function RefeicaoSheet({
  visible,
  meal,
  onClose,
}: {
  visible: boolean;
  meal: RefeicaoResponse | null;
  onClose: () => void;
}) {
  const toast = useToast();
  const create = useCreateRefeicao();
  const update = useUpdateRefeicao();
  const remove = useDeleteRefeicao();
  const toggle = useToggleRefeicao();
  const [name, setName] = useState('');
  const [time, setTime] = useState<string | null>(null);
  const [active, setActive] = useState(true);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    if (visible) {
      setName(meal?.nome ?? '');
      setTime(meal?.horario ?? null);
      setActive(meal?.ativa ?? true);
      setError('');
    }
  }, [visible, meal]);
  const save = async () => {
    if (!name.trim()) return setError('Informe um nome');
    setError('');
    try {
      if (meal) {
        await update.mutateAsync({
          id: meal.id,
          body: { nome: name.trim(), ...(time ? { horario: time } : {}) },
        });
        if (meal.ativa !== active) await toggle.mutateAsync({ id: meal.id, ativa: active });
      } else await create.mutateAsync({ nome: name.trim(), ...(time ? { horario: time } : {}) });
      onClose();
      toast.show({ message: 'Refeição salva', tone: 'info' });
    } catch (err) {
      setError((err as { message?: string }).message ?? 'Não foi possível salvar.');
    }
  };
  const destroy = async () => {
    if (meal) {
      await remove.mutateAsync(meal.id);
      setConfirm(false);
      onClose();
    }
  };
  return (
    <>
      <Sheet visible={visible} title={meal ? 'Editar refeição' : 'Nova refeição'} onClose={onClose}>
        <TextField
          label="Nome"
          placeholder="Ex.: Café"
          value={name}
          onChangeText={setName}
          error={error}
        />
        <TimeField value={time} onChange={setTime} />
        <View style={styles.row}>
          <Text variant="bodyStrong">Ativa</Text>
          <Switch value={active} onValueChange={setActive} />
        </View>
        {meal && (
          <Button label="Excluir" variant="text" icon="trash-2" onPress={() => setConfirm(true)} />
        )}
        <Button label="Salvar" onPress={save} />
      </Sheet>
      <ConfirmDialog
        visible={confirm}
        onClose={() => setConfirm(false)}
        title={`Excluir ${name}?`}
        buttons={[
          { label: 'Excluir', variant: 'ghost', icon: 'trash-2', onPress: destroy },
          { label: 'Cancelar', variant: 'text', onPress: () => setConfirm(false) },
        ]}
      >
        O histórico de refeições marcadas será apagado.
      </ConfirmDialog>
    </>
  );
}
const styles = StyleSheet.create({
  row: {
    minHeight: 52,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
