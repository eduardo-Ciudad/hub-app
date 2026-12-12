import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme/useTheme';
import { radius, spacing } from '../theme/tokens';
import { useDelayedFlag } from './useDelayedFlag';
export function Skeleton({ count = 1, height = 76 }: { count?: number; height?: number }) {
  const { colors } = useTheme();
  const delayed = useDelayedFlag(300);
  if (!delayed) return null;
  return (
    <View style={styles.wrap}>
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={[styles.card, { height, backgroundColor: colors.glass.subtle }]} />
      ))}
    </View>
  );
}
const styles = StyleSheet.create({
  wrap: { gap: spacing[3] },
  card: { borderRadius: radius.card },
});
