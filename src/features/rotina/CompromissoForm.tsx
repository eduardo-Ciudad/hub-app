import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type {
  Categoria,
  CompromissoRequest,
  CompromissoResponse,
  DayOfWeek,
} from '../../api/types';
import { radius, spacing } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';
import {
  Button,
  CategoryIcon,
  ConfirmDialog,
  Icon,
  IconButton,
  Screen,
  Switch,
  Text,
  TextField,
  TimeField,
  useToast,
} from '../../components';
import {
  useCompromissos,
  useCreateCompromisso,
  useDeleteCompromisso,
  useToggleCompromisso,
  useUpdateCompromisso,
} from './hooks';

const categories: { value: Categoria; label: string }[] = [
  { value: 'FITNESS', label: 'Fitness' },
  { value: 'ESTUDO', label: 'Estudo' },
  { value: 'LEMBRETE', label: 'Lembrete' },
  { value: 'OUTRO', label: 'Outro' },
];
const week: { value: DayOfWeek; label: string; full: string }[] = [
  { value: 'MONDAY', label: 'S', full: 'segunda' },
  { value: 'TUESDAY', label: 'T', full: 'terça' },
  { value: 'WEDNESDAY', label: 'Q', full: 'quarta' },
  { value: 'THURSDAY', label: 'Q', full: 'quinta' },
  { value: 'FRIDAY', label: 'S', full: 'sexta' },
  { value: 'SATURDAY', label: 'S', full: 'sábado' },
  { value: 'SUNDAY', label: 'D', full: 'domingo' },
];
type InitialValues = {
  title: string;
  category: Categoria;
  days: DayOfWeek[];
  time: string | null;
  notify: boolean;
  active: boolean;
};
const defaults: InitialValues = {
  title: '',
  category: 'FITNESS',
  days: [],
  time: null,
  notify: false,
  active: true,
};

export default function CompromissoForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data } = useCompromissos();
  const existing = useMemo(() => data.find((item) => item.id === id), [data, id]);
  const initial: InitialValues = existing
    ? {
        title: existing.titulo,
        category: existing.categoria,
        days: existing.dias,
        time: existing.horario,
        notify: existing.notificar,
        active: existing.ativo,
      }
    : defaults;
  return (
    <CommitmentForm key={existing?.id ?? 'novo'} id={id} initial={initial} existing={existing} />
  );
}

function CommitmentForm({
  id,
  initial,
  existing,
}: {
  id?: string;
  initial: InitialValues;
  existing?: CompromissoResponse;
}) {
  const router = useRouter();
  const { colors } = useTheme();
  const toast = useToast();
  const editing = Boolean(id);
  const create = useCreateCompromisso();
  const update = useUpdateCompromisso();
  const remove = useDeleteCompromisso();
  const toggle = useToggleCompromisso();
  const [title, setTitle] = useState(initial.title);
  const [category, setCategory] = useState(initial.category);
  const [days, setDays] = useState(initial.days);
  const [time, setTime] = useState(initial.time);
  const [notify, setNotify] = useState(initial.notify);
  const [active, setActive] = useState(initial.active);
  const [titleError, setTitleError] = useState('');
  const [daysError, setDaysError] = useState('');
  const [timeError, setTimeError] = useState('');
  const [alert, setAlert] = useState('');
  const [confirm, setConfirm] = useState(false);
  const save = async () => {
    setTitleError('');
    setDaysError('');
    setTimeError('');
    setAlert('');
    if (!title.trim()) return setTitleError('Informe um título');
    if (!days.length) return setDaysError('Escolha pelo menos um dia');
    if (notify && !time) return setTimeError('Defina um horário para notificar');
    const body: CompromissoRequest = {
      titulo: title.trim(),
      categoria: category,
      dias: days,
      ...(time ? { horario: time } : {}),
      notificar: notify,
    };
    try {
      if (editing && id) {
        await update.mutateAsync({ id, body });
        if (existing && existing.ativo !== active) await toggle.mutateAsync({ id, ativo: active });
      } else await create.mutateAsync(body);
      router.back();
      toast.show({ message: 'Compromisso salvo', tone: 'info' });
    } catch (error) {
      const api = error as { campos?: Record<string, string>; message?: string };
      setTitleError(api.campos?.titulo ?? '');
      setAlert(api.campos ? '' : (api.message ?? 'Não foi possível salvar.'));
    }
  };
  const pause = async () => {
    if (!id) return;
    try {
      await toggle.mutateAsync({ id, ativo: false });
      setConfirm(false);
      router.back();
    } catch (error) {
      toast.show({
        message: error instanceof Error ? error.message : 'Não foi possível pausar.',
        tone: 'error',
      });
    }
  };
  const destroy = async () => {
    if (!id) return;
    try {
      await remove.mutateAsync(id);
      setConfirm(false);
      router.replace('/rotina');
    } catch (error) {
      toast.show({
        message: error instanceof Error ? error.message : 'Não foi possível excluir.',
        tone: 'error',
      });
    }
  };
  const footer = (
    <View style={styles.footer}>
      {editing && (
        <Button
          label="Excluir"
          variant="text"
          icon="trash-2"
          onPress={() => setConfirm(true)}
          color={colors.finance.out}
        />
      )}
      <Button label="Salvar" onPress={save} />
    </View>
  );
  return (
    <Screen footer={footer}>
      <View style={styles.header}>
        <IconButton name="x" accessibilityLabel="Fechar" onPress={() => router.back()} />
        <Text variant="title">{editing ? 'Editar compromisso' : 'Novo compromisso'}</Text>
        <View style={{ width: 48 }} />
      </View>
      <View style={styles.form}>
        <TextField
          label="Título"
          value={title}
          onChangeText={setTitle}
          error={titleError}
          placeholder="Ex.: Treino"
        />
        <Text variant="label" tone="secondary">
          Categoria
        </Text>
        <View style={styles.grid}>
          {categories.map((item) => (
            <Pressable
              key={item.value}
              accessibilityRole="button"
              accessibilityState={{ selected: category === item.value }}
              onPress={() => setCategory(item.value)}
              style={[
                styles.category,
                {
                  backgroundColor:
                    category === item.value ? colors.glass.strong : colors.glass.base,
                  borderColor: category === item.value ? colors.accent : colors.rule,
                },
              ]}
            >
              <CategoryIcon category={item.value} />
              <Text variant="label">{item.label}</Text>
            </Pressable>
          ))}
        </View>
        <Text variant="label" tone="secondary">
          Dias da semana
        </Text>
        <View style={styles.week}>
          {week.map((day) => {
            const chosen = days.includes(day.value);
            return (
              <Pressable
                key={day.value}
                accessibilityRole="button"
                accessibilityLabel={day.full}
                onPress={() =>
                  setDays((current) =>
                    chosen ? current.filter((item) => item !== day.value) : [...current, day.value],
                  )
                }
                style={[
                  styles.weekDay,
                  { backgroundColor: chosen ? colors.accentSoft : colors.glass.base },
                ]}
              >
                <Text
                  variant="bodyStrong"
                  style={{ color: chosen ? colors.accent : colors.text.tertiary }}
                >
                  {day.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {daysError && (
          <View style={styles.inlineError}>
            <Icon name="circle-alert" size={16} color={colors.category.reminder} />
            <Text variant="caption" style={{ color: colors.category.reminder }}>
              {daysError}
            </Text>
          </View>
        )}
        <View style={styles.shortcuts}>
          <Pressable onPress={() => setDays(week.map((item) => item.value))}>
            <Text variant="caption" tone="secondary">
              Todo dia
            </Text>
          </Pressable>
          <Pressable onPress={() => setDays(week.slice(0, 5).map((item) => item.value))}>
            <Text variant="caption" tone="secondary">
              Dias úteis
            </Text>
          </Pressable>
        </View>
        <TimeField value={time} onChange={setTime} error={timeError} />
        <View style={[styles.settings, { backgroundColor: colors.glass.base }]}>
          <View style={styles.row}>
            <View>
              <Text variant="bodyStrong">Notificar</Text>
              <Text variant="caption" tone="secondary">
                Aviso no horário
              </Text>
            </View>
            <Switch value={notify} onValueChange={setNotify} />
          </View>
          {editing && (
            <View style={[styles.row, { borderTopColor: colors.rule, borderTopWidth: 1 }]}>
              <View>
                <Text variant="bodyStrong">Ativo</Text>
                <Text variant="caption" tone="secondary">
                  Pausar mantém o histórico
                </Text>
              </View>
              <Switch value={active} onValueChange={setActive} />
            </View>
          )}
        </View>
        {alert && (
          <Text
            accessibilityRole="alert"
            variant="label"
            style={{ color: colors.category.reminder }}
          >
            {alert}
          </Text>
        )}
      </View>
      <ConfirmDialog
        visible={confirm}
        onClose={() => setConfirm(false)}
        title={`Excluir ${title}?`}
        buttons={[
          { label: 'Pausar em vez disso', variant: 'ghost', onPress: pause },
          { label: 'Excluir', variant: 'ghost', icon: 'trash-2', onPress: destroy },
          { label: 'Cancelar', variant: 'text', onPress: () => setConfirm(false) },
        ]}
      >
        O histórico de conclusões deste compromisso será apagado. As sessões registradas continuam
        em Atividades. Para parar só por um tempo, pause.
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
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  category: {
    width: '48%',
    minHeight: 52,
    borderWidth: 2,
    borderRadius: radius.control,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    paddingHorizontal: spacing[3],
  },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  weekDay: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    marginTop: -spacing[4],
  },
  shortcuts: { flexDirection: 'row', gap: spacing[4], marginTop: -spacing[3] },
  settings: { borderRadius: radius.card, paddingHorizontal: spacing[4] },
  row: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footer: { flexDirection: 'row', gap: spacing[2] },
});
