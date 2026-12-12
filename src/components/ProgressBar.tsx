import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme/useTheme';
import { radius } from '../theme/tokens';

type ProgressBarProps = { value: number; min?: number; max?: number; label?: string };

export function ProgressBar({ value, min = 0, max = 100, label = 'Progresso' }: ProgressBarProps) {
  const { colors } = useTheme();
  const percentage = Math.max(0, Math.min(1, (value - min) / (max - min || 1)));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ now: value, min, max }}
      style={[styles.track, { backgroundColor: colors.rule }]}
    >
      <View
        testID="progress-fill"
        style={[styles.fill, { width: `${percentage * 100}%`, backgroundColor: colors.accent }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 6, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
});
