import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { spacing } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Text } from './Text';
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: T }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="tablist" style={styles.row}>
      {options.map((option) => (
        <Pressable
          key={option.value}
          accessibilityRole="tab"
          accessibilityState={{ selected: option.value === value }}
          onPress={() => onChange(option.value)}
          style={[styles.item, option.value === value && { backgroundColor: colors.accentSoft }]}
        >
          <Text
            variant="label"
            style={option.value === value ? { color: colors.accent } : undefined}
          >
            {option.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing[2] },
  item: {
    minHeight: 40,
    paddingHorizontal: spacing[4],
    borderRadius: 20,
    justifyContent: 'center',
  },
});
