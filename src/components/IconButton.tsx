import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../theme/useTheme';
import { Icon, type IconName } from './Icon';
export function IconButton({
  name,
  label,
  onPress,
  children,
  accessibilityLabel,
  disabled = false,
}: {
  name?: IconName;
  label?: string;
  onPress?: () => void;
  children?: React.ReactNode;
  accessibilityLabel?: string;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      disabled={disabled}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: colors.glass.base,
          borderTopColor: colors.glass.highlight,
          transform: [{ scale: pressed ? 0.98 : 1 }],
          opacity: disabled ? 0.4 : 1,
        },
      ]}
    >
      {children ?? (name ? <Icon name={name} /> : null)}
    </Pressable>
  );
}
const styles = StyleSheet.create({
  button: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 1,
  },
});
