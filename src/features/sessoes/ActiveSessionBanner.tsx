import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CategoryIcon, Text } from '../../components';
import { formatClock } from '../../lib/format';
import { sessaoCronometro } from '../../navigation/routes';
import { useActiveSession } from './activeSession';
import { sessionModule, sessionTitle } from './utils';

export function ActiveSessionBanner() {
  const router = useRouter();
  const { session, activeSeconds } = useActiveSession();

  if (!session) return null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Abrir cronômetro"
      onPress={() =>
        router.push(
          sessaoCronometro({
            tipo: session.tipo,
            compromissoId: session.compromissoId,
            titulo: session.titulo,
          }),
        )
      }
      style={styles.banner}
    >
      <CategoryIcon category={sessionModule(session.tipo)} />
      <View style={styles.copy}>
        <Text variant="label">{session.titulo ?? sessionTitle(session.tipo)}</Text>
        <Text variant="caption" tone="secondary">
          {formatClock(activeSeconds)}
          {session.status === 'paused' ? ' · pausada' : ''}
        </Text>
      </View>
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
