import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { FichaResumo } from '../../api/types';
import type { ActiveSession } from '../sessoes/activeSession';
import { Icon, Sheet, Text } from '../../components';
import { spacing } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';

export function IniciarTreinoSheet({
  visible,
  fichas,
  activeSession,
  onClose,
  onStartFree,
  onStartFicha,
}: {
  visible: boolean;
  fichas: FichaResumo[];
  activeSession: ActiveSession | null;
  onClose: () => void;
  onStartFree: () => void | Promise<void>;
  onStartFicha: (ficha: FichaResumo) => void | Promise<void>;
}) {
  const { colors } = useTheme();
  return (
    <Sheet visible={visible} title="Iniciar treino" onClose={onClose}>
      <View style={styles.list}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Treino livre"
          onPress={onStartFree}
        >
          <View style={styles.row}>
            <Icon name="dumbbell" color={colors.accent} />
            <Text variant="bodyStrong">Treino livre</Text>
          </View>
        </Pressable>
        {fichas.map((ficha) => (
          <Pressable
            key={ficha.id}
            accessibilityRole="button"
            accessibilityLabel={`${ficha.letra} · ${ficha.titulo} · ${ficha.quantidadeExercicios} exercícios`}
            onPress={() => void onStartFicha(ficha)}
          >
            <View style={styles.row}>
              <Icon name="dumbbell" color={colors.accent} />
              <Text variant="body">{`${ficha.letra} · ${ficha.titulo} · ${ficha.quantidadeExercicios} exercícios`}</Text>
            </View>
          </Pressable>
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing[3] },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
});
