import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Icon, Text } from '../../components';
import { formatClock } from '../../lib/format';
import { useWorkout } from './treinoEmAndamento';
import { useTheme } from '../../theme/useTheme';

export function TreinoBanner() {
  const router = useRouter();
  const { colors } = useTheme();
  const workout = useWorkout();
  if (!workout.treino) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Abrir treino em andamento"
      onPress={() => router.push('/treino/andamento' as never)}
      style={[styles.banner, { backgroundColor: colors.glass.base }]}
    >
      <Icon name="dumbbell" color={colors.accent} />
      <View style={styles.copy}>
        <Text variant="label">{workout.treino.titulo}</Text>
        <Text variant="caption" tone="secondary">
          {formatClock(workout.activeSeconds)}
          {workout.treino.status === 'paused' ? ' · pausado' : ''}
        </Text>
      </View>
      <Icon name="chevron-right" color={colors.text.secondary} />
    </Pressable>
  );
}
const styles = StyleSheet.create({
  banner: {
    marginHorizontal: 16,
    minHeight: 52,
    borderRadius: 24,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  copy: { flex: 1 },
});
