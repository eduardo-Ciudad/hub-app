import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Icon, Sheet, Text, TextField } from '../../components';
import type { Equipamento, Exercicio, GrupoMuscular } from '../../api/types';
import { useCreateExercicio, useExercicio, useExercicios } from './hooks';
import { equipamentoLabel, equipamentos, grupoLabel, gruposMusculares } from './labels';
import { radius, spacing } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';

export function ExerciseImage({ uri, size = 56 }: { uri?: string | null; size?: number }) {
  const { colors } = useTheme();
  const [failed, setFailed] = useState(false);
  if (!uri || failed)
    return (
      <View
        style={[
          styles.placeholder,
          { width: size, height: size, backgroundColor: colors.accentSoft },
        ]}
      >
        <Icon name="dumbbell" color={colors.accent} size={size * 0.45} />
      </View>
    );
  return (
    <Image
      source={{ uri }}
      onError={() => setFailed(true)}
      style={{ width: size, height: size, borderRadius: radius.control }}
      accessibilityLabel="Imagem do exercício"
      accessibilityIgnoresInvertColors
    />
  );
}

export function ExerciseDetail({
  id,
  visible,
  onClose,
}: {
  id?: string;
  visible: boolean;
  onClose: () => void;
}) {
  const query = useExercicio(id);
  const exercise = query.data;
  return (
    <Sheet visible={visible} title={exercise?.nome ?? 'Detalhe do exercício'} onClose={onClose}>
      {exercise && (
        <ScrollView style={styles.detail} showsVerticalScrollIndicator={false}>
          <View style={styles.photos}>
            <ExerciseImage uri={exercise.imagens[0]} size={132} />
            <ExerciseImage uri={exercise.imagens[1]} size={132} />
          </View>
          <Text variant="label" tone="secondary">
            Grupo muscular
          </Text>
          <Text variant="bodyStrong">{grupoLabel(exercise.grupoMuscular)}</Text>
          <Text variant="label" tone="secondary">
            Equipamento
          </Text>
          <Text variant="bodyStrong">{equipamentoLabel(exercise.equipamento)}</Text>
          <Text variant="label" tone="secondary">
            Instruções
          </Text>
          {exercise.instrucoes.map((instruction, index) => (
            <Text key={`${instruction}-${index}`} variant="body">
              {index + 1}. {instruction}
            </Text>
          ))}
        </ScrollView>
      )}
    </Sheet>
  );
}

type Props = {
  visible: boolean;
  initialSelected: string[];
  onClose: () => void;
  onAdd: (items: Exercicio[]) => void;
};
export function ExercisePicker(props: Props) {
  if (!props.visible) return null;
  return <ExercisePickerContent key={props.initialSelected.join(',')} {...props} />;
}

function ExercisePickerContent({ visible, initialSelected, onClose, onAdd }: Props) {
  const { colors } = useTheme();
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [group, setGroup] = useState<GrupoMuscular>();
  const [equipment, setEquipment] = useState<Equipamento>();
  const [selected, setSelected] = useState<string[]>(initialSelected);
  const [selectedItems, setSelectedItems] = useState<Exercicio[]>([]);
  const [detailId, setDetailId] = useState<string>();
  const [createdItems, setCreatedItems] = useState<Exercicio[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createGroup, setCreateGroup] = useState<GrupoMuscular>();
  const [createEquipment, setCreateEquipment] = useState<Equipamento>();
  const query = useExercicios({
    busca: debounced || undefined,
    grupo: group,
    equipamento: equipment,
  });
  const create = useCreateExercicio();
  const items = useMemo(
    () => [
      ...createdItems,
      ...(query.data?.pages.flatMap((page) => page.itens) ?? []).filter(
        (item) => !createdItems.some((created) => created.id === item.id),
      ),
    ],
    [createdItems, query.data],
  );
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);
  const toggle = (item: Exercicio) => {
    setSelected((current) => {
      if (current.includes(item.id)) {
        setSelectedItems((selectedCurrent) =>
          selectedCurrent.filter((selectedItem) => selectedItem.id !== item.id),
        );
        return current.filter((selectedId) => selectedId !== item.id);
      }
      setSelectedItems((selectedCurrent) => [...selectedCurrent, item]);
      return [...current, item.id];
    });
  };
  const submitCreate = async () => {
    if (!createName.trim() || !createGroup) return;
    const created = await create.mutateAsync({
      nome: createName.trim(),
      grupoMuscular: createGroup,
      ...(createEquipment ? { equipamento: createEquipment } : {}),
    });
    setCreatedItems((current) => [...current, created]);
    setSelected((current) => [...current, created.id]);
    setSelectedItems((current) => [...current, created]);
    setCreateOpen(false);
    setCreateName('');
    setCreateGroup(undefined);
    setCreateEquipment(undefined);
  };
  return (
    <>
      <Sheet visible={visible} title="Adicionar exercícios" onClose={onClose}>
        <TextField
          label="Buscar"
          placeholder="Nome do exercício"
          value={search}
          onChangeText={setSearch}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {gruposMusculares.slice(0, 8).map((item) => (
            <Pressable
              key={item.value}
              accessibilityRole="button"
              accessibilityState={{ selected: group === item.value }}
              onPress={() => setGroup(group === item.value ? undefined : item.value)}
              style={[
                styles.filter,
                { backgroundColor: group === item.value ? colors.accentSoft : colors.glass.base },
              ]}
            >
              <Text variant="caption">{item.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {equipamentos.map((item) => (
            <Pressable
              key={item.value}
              accessibilityRole="button"
              accessibilityState={{ selected: equipment === item.value }}
              onPress={() => setEquipment(equipment === item.value ? undefined : item.value)}
              style={[
                styles.filter,
                {
                  backgroundColor: equipment === item.value ? colors.accentSoft : colors.glass.base,
                },
              ]}
            >
              <Text variant="caption">{item.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <ScrollView
          style={styles.results}
          accessibilityLabel="Lista de exercícios"
          onScroll={({ nativeEvent }) => {
            if (
              nativeEvent.layoutMeasurement.height + nativeEvent.contentOffset.y >=
                nativeEvent.contentSize.height - 80 &&
              query.hasNextPage &&
              !query.isFetchingNextPage
            )
              void query.fetchNextPage();
          }}
          scrollEventThrottle={200}
        >
          {items.map((item) => (
            <ExerciseRow
              key={item.id}
              item={item}
              selected={selected.includes(item.id)}
              onPress={() => toggle(item)}
              onInfo={() => setDetailId(item.id)}
            />
          ))}
          <Button
            label="Criar exercício"
            variant="ghost"
            icon="plus"
            onPress={() => setCreateOpen(true)}
          />
        </ScrollView>
        <Button
          label={`${selected.length} selecionados`}
          onPress={() => {
            const known = new Map(
              [...selectedItems, ...items].map((item) => [item.id, item] as const),
            );
            onAdd(selected.map((id) => known.get(id)).filter((item): item is Exercicio => !!item));
            onClose();
          }}
          disabled={!selected.length}
        />
      </Sheet>
      <Sheet visible={createOpen} title="Criar exercício" onClose={() => setCreateOpen(false)}>
        <TextField label="Nome" value={createName} onChangeText={setCreateName} maxLength={80} />
        <Text variant="label" tone="secondary">
          Grupo muscular
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {gruposMusculares.map((item) => (
            <Pressable
              key={item.value}
              accessibilityRole="button"
              accessibilityState={{ selected: createGroup === item.value }}
              onPress={() => setCreateGroup(item.value)}
              style={[
                styles.filter,
                {
                  backgroundColor:
                    createGroup === item.value ? colors.accentSoft : colors.glass.base,
                },
              ]}
            >
              <Text variant="caption">{item.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <Text variant="label" tone="secondary">
          Equipamento (opcional)
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {equipamentos.map((item) => (
            <Pressable
              key={item.value}
              accessibilityRole="button"
              accessibilityState={{ selected: createEquipment === item.value }}
              onPress={() =>
                setCreateEquipment(createEquipment === item.value ? undefined : item.value)
              }
              style={[
                styles.filter,
                {
                  backgroundColor:
                    createEquipment === item.value ? colors.accentSoft : colors.glass.base,
                },
              ]}
            >
              <Text variant="caption">{item.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <Button
          label="Criar e adicionar"
          onPress={() => void submitCreate()}
          disabled={!createName.trim() || !createGroup}
          loading={create.isPending}
        />
      </Sheet>
      <ExerciseDetail
        id={detailId}
        visible={Boolean(detailId)}
        onClose={() => setDetailId(undefined)}
      />
    </>
  );
}

function ExerciseRow({
  item,
  selected,
  onPress,
  onInfo,
}: {
  item: Exercicio;
  selected: boolean;
  onPress: () => void;
  onInfo: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={item.nome}
      accessibilityHint={`${grupoLabel(item.grupoMuscular)} · ${equipamentoLabel(item.equipamento)}`}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      onLongPress={onInfo}
      style={[styles.row, { backgroundColor: selected ? colors.accentSoft : colors.glass.base }]}
    >
      <ExerciseImage uri={item.imagens[0]} />
      <View style={styles.rowCopy}>
        <Text variant="bodyStrong">{item.nome}</Text>
        <Text variant="caption" tone="secondary">
          {grupoLabel(item.grupoMuscular)} · {equipamentoLabel(item.equipamento)}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Detalhes de ${item.nome}`}
        onPress={onInfo}
        style={styles.iconButton}
      >
        <Icon name="circle-alert" color={colors.text.secondary} size={20} />
      </Pressable>
      <Icon
        name={selected ? 'check' : 'plus'}
        color={selected ? colors.accent : colors.text.secondary}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  placeholder: { borderRadius: radius.control, alignItems: 'center', justifyContent: 'center' },
  detail: { maxHeight: 460 },
  photos: { flexDirection: 'row', gap: spacing[2], marginBottom: spacing[4] },
  filters: { gap: spacing[2], paddingVertical: spacing[1] },
  filter: {
    minHeight: 40,
    borderRadius: radius.pill,
    paddingHorizontal: spacing[3],
    alignItems: 'center',
    justifyContent: 'center',
  },
  results: { maxHeight: 330 },
  row: {
    minHeight: 72,
    borderRadius: radius.control,
    padding: spacing[2],
    marginBottom: spacing[2],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  rowCopy: { flex: 1, gap: 2 },
  iconButton: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
});
