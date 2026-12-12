import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { request } from '../../src/api/client';
import { queryClient } from '../../src/api/queryClient';
import { queryKeys } from '../../src/api/queryKeys';
import type { TipoTransacao, TransacaoResponse } from '../../src/api/types';
import {
  Button,
  ConfirmDialog,
  ErrorCard,
  Icon,
  IconButton,
  Sheet,
  Text,
  TextField,
  useToast,
} from '../../src/components';
import {
  useCreateTransacao,
  useDeleteTransacao,
  useUpdateTransacao,
} from '../../src/features/financeiro/hooks';
import { currentMonth, formatDateShort, todayLocalDate } from '../../src/lib/dates';
import { centsFromDigits, toAmount } from '../../src/lib/format';
import { rgbaFromHex, radius, spacing } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';

export default function NovoLancamento() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tipo?: string; id?: string; mes?: string }>();
  const { colors } = useTheme();
  const toast = useToast();
  const id = typeof params.id === 'string' ? params.id : undefined;
  const parameterMonth = typeof params.mes === 'string' ? params.mes : currentMonth();
  const cached = useMemo(() => {
    if (!id) return undefined;
    for (const [, value] of queryClient.getQueriesData<TransacaoResponse[]>({
      queryKey: ['financeiro', 'transacoes'],
    })) {
      const found = value?.find((item) => item.id === id);
      if (found) return found;
    }
    return undefined;
  }, [id]);
  const remote = useQuery({
    queryKey: queryKeys.transacoes(parameterMonth),
    queryFn: () =>
      request<TransacaoResponse[]>('GET', `/financeiro/transacoes?mes=${parameterMonth}`),
    enabled: Boolean(id && !cached),
  });
  const transaction = cached ?? remote.data?.find((item) => item.id === id);
  const [tipo, setTipo] = useState<TipoTransacao>(params.tipo === 'ENTRADA' ? 'ENTRADA' : 'SAIDA');
  const [digits, setDigits] = useState('');
  const [descricao, setDescricao] = useState('');
  const [data, setData] = useState(todayLocalDate());
  const [showDate, setShowDate] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [valueError, setValueError] = useState<string>();
  const [descriptionError, setDescriptionError] = useState<string>();
  const [generalError, setGeneralError] = useState<string>();
  const [originalMonth, setOriginalMonth] = useState<string>();
  const month = data.slice(0, 7) || currentMonth();
  const create = useCreateTransacao(month);
  const update = useUpdateTransacao(month, originalMonth ?? month);
  const remove = useDeleteTransacao(originalMonth ?? month);
  const mutation = id ? update : create;

  useEffect(() => {
    if (!transaction) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTipo(transaction.tipo);
    setDigits(String(Math.round(transaction.valor * 100)));
    setDescricao(transaction.descricao);
    setData(transaction.data);
    setOriginalMonth(transaction.data.slice(0, 7));
  }, [transaction]);

  const amount = toAmount(centsFromDigits(digits));
  const valueText = digits
    ? `${(centsFromDigits(digits) / 100).toFixed(2).replace('.', ',')}`
    : '0,00';
  const save = () => {
    const nextValueError = amount <= 0 ? 'Informe um valor maior que zero.' : undefined;
    const nextDescriptionError = !descricao.trim() ? 'Informe uma descrição' : undefined;
    setValueError(nextValueError);
    setDescriptionError(nextDescriptionError);
    setGeneralError(undefined);
    if (nextValueError || nextDescriptionError) return;
    const body = { tipo, valor: amount, descricao: descricao.trim(), data };
    const action = id ? update.mutateAsync({ id, body }) : create.mutateAsync(body);
    void action
      .then(() => {
        router.back();
        toast.show({ message: 'Lançamento salvo', tone: 'info' });
      })
      .catch((error) => {
        if (error?.campos?.valor) setValueError(error.campos.valor);
        if (error?.campos?.descricao) setDescriptionError(error.campos.descricao);
        setGeneralError(error instanceof Error ? error.message : 'Tente novamente.');
      });
  };
  const deleteItem = () =>
    void remove
      .mutateAsync(id!)
      .then(() => {
        setConfirmDelete(false);
        router.back();
        toast.show({ message: 'Lançamento excluído', tone: 'info' });
      })
      .catch((error) =>
        setGeneralError(error instanceof Error ? error.message : 'Tente novamente.'),
      );
  const onDateChange = (event: DateTimePickerEvent, selected?: Date) => {
    setShowDate(false);
    if (event.type === 'set' && selected)
      setData(
        `${selected.getFullYear()}-${String(selected.getMonth() + 1).padStart(2, '0')}-${String(selected.getDate()).padStart(2, '0')}`,
      );
  };
  const missing = Boolean(id && !remote.isPending && !transaction);
  return (
    <Sheet
      visible
      title={id ? 'Editar lançamento' : 'Novo lançamento'}
      onClose={() => {
        Keyboard.dismiss();
        router.back();
      }}
    >
      <View style={styles.header}>
        <View />
        <IconButton name="x" accessibilityLabel="Fechar" onPress={() => router.back()} />
      </View>
      {missing ? (
        <ErrorCard title="Lançamento não encontrado" onRetry={() => void remote.refetch()} />
      ) : (
        <>
          <View style={styles.selector}>
            {(['ENTRADA', 'SAIDA'] as TipoTransacao[]).map((option) => {
              const color = colors.finance[option === 'ENTRADA' ? 'in' : 'out'];
              return (
                <Pressable
                  key={option}
                  accessibilityRole="button"
                  accessibilityState={{ selected: tipo === option }}
                  onPress={() => setTipo(option)}
                  style={[
                    styles.option,
                    {
                      borderColor: tipo === option ? color : colors.rule,
                      backgroundColor: tipo === option ? rgbaFromHex(color, 0.16) : 'transparent',
                      borderWidth: tipo === option ? 2 : 1,
                    },
                  ]}
                >
                  <Icon
                    name={option === 'ENTRADA' ? 'arrow-down-left' : 'arrow-up-right'}
                    color={color}
                  />
                  <Text variant="bodyStrong">{option === 'ENTRADA' ? 'Entrada' : 'Saída'}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.valueField}>
            <Text style={styles.prefix}>{tipo === 'ENTRADA' ? '+ R$' : '− R$'}</Text>
            <TextInput
              autoFocus
              accessibilityLabel="Valor"
              keyboardType="decimal-pad"
              value={valueText}
              onChangeText={(value) => {
                setDigits(value.replace(/\D/g, ''));
                setValueError(undefined);
              }}
              style={[
                styles.valueInput,
                {
                  color: colors.text.primary,
                  borderBottomColor: valueError ? colors.category.reminder : colors.rule,
                },
              ]}
              selectTextOnFocus={false}
            />
          </View>
          {valueError && (
            <View accessible accessibilityRole="alert" style={styles.error}>
              <Icon name="circle-alert" color={colors.category.reminder} size={16} />
              <Text variant="caption" style={{ color: colors.category.reminder }}>
                {valueError}
              </Text>
            </View>
          )}
          <TextField
            label="Descrição"
            value={descricao}
            onChangeText={(value) => {
              setDescricao(value);
              setDescriptionError(undefined);
            }}
            error={descriptionError}
          />
          <View style={styles.dateRow}>
            <Text variant="bodyStrong">Data</Text>
            <Button
              variant="ghost"
              label={
                data === todayLocalDate() ? `Hoje, ${formatDateShort(data)}` : formatDateShort(data)
              }
              icon="calendar"
              onPress={() => setShowDate(true)}
            />
          </View>
          {showDate && (
            <DateTimePicker
              value={new Date(`${data}T12:00:00`)}
              mode="date"
              maximumDate={new Date()}
              onChange={onDateChange}
              {...({ onValueChange: onDateChange } as unknown as Record<string, unknown>)}
              onTouchCancel={() => setShowDate(false)}
            />
          )}
          {generalError && (
            <View accessible accessibilityRole="alert" style={styles.error}>
              <Icon name="circle-alert" color={colors.category.reminder} size={16} />
              <Text variant="caption" style={{ color: colors.category.reminder }}>
                {generalError}
              </Text>
            </View>
          )}
          <Button label="Salvar" onPress={save} loading={mutation.isPending} />
          {id && (
            <Button
              label="Excluir"
              variant="text"
              icon="trash-2"
              color={colors.finance.out}
              onPress={() => setConfirmDelete(true)}
            />
          )}
        </>
      )}
      <ConfirmDialog
        visible={confirmDelete}
        title={`Excluir ${descricao}?`}
        onClose={() => setConfirmDelete(false)}
        buttons={[
          { label: 'Cancelar', onPress: () => setConfirmDelete(false) },
          { label: 'Excluir', variant: 'text', icon: 'trash-2', onPress: deleteItem },
        ]}
      >
        Essa ação não pode ser desfeita.
      </ConfirmDialog>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  header: { position: 'absolute', right: 0, top: -8 },
  selector: { flexDirection: 'row', gap: spacing[3], marginTop: spacing[2] },
  option: {
    flex: 1,
    minHeight: 56,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing[2],
  },
  valueField: { flexDirection: 'row', alignItems: 'center', marginTop: spacing[2] },
  prefix: { fontSize: 20, lineHeight: 28, fontWeight: '600', marginRight: spacing[2] },
  valueInput: {
    flex: 1,
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '600',
    paddingVertical: spacing[2],
    borderBottomWidth: 2,
    fontVariant: ['tabular-nums'],
  },
  error: { flexDirection: 'row', alignItems: 'center', gap: spacing[1] },
  dateRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
