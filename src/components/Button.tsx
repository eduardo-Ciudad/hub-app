import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../theme/useTheme';
import { radius, spacing } from '../theme/tokens';
import { Text } from './Text';
import { Icon, type IconName } from './Icon';
export function Button({
  label,
  variant = 'primary',
  onPress,
  disabled = false,
  icon,
  loading = false,
  color,
  accessibilityLabel,
  style,
}: {
  label: string;
  variant?: 'primary' | 'ghost' | 'text';
  onPress?: () => void;
  disabled?: boolean;
  icon?: IconName;
  loading?: boolean;
  color?: string;
  accessibilityLabel?: string;
  style?: object;
}) {
  const { colors } = useTheme();
  const bg =
    variant === 'primary' ? colors.accent : variant === 'ghost' ? colors.glass.base : 'transparent';
  const tone = color ?? (variant === 'primary' ? colors.onAccent : colors.accent);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled, busy: loading }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: bg,
          borderTopColor: variant === 'ghost' ? colors.glass.highlight : 'transparent',
          opacity: disabled ? 0.45 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        variant === 'text' && styles.textButton,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={tone} />
      ) : (
        icon && <Icon name={icon} color={tone} size={20} strokeWidth={1.75} />
      )}
      <Text variant="bodyStrong" style={{ color: tone }}>
        {label}
      </Text>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: radius.control,
    paddingHorizontal: spacing[5],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    borderTopWidth: 1,
  },
  textButton: { paddingHorizontal: spacing[3] },
});
