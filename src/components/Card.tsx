import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme/useTheme';
import { radius, spacing } from '../theme/tokens';
export function Card({
  children,
  variant = 'base',
  onPress,
  style,
  testID,
  accessibilityLabel,
}: {
  children: React.ReactNode;
  variant?: 'base' | 'strong';
  onPress?: () => void;
  style?: object;
  testID?: string;
  accessibilityLabel?: string;
}) {
  const { colors } = useTheme();
  const content = (
    <View
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.card,
        { backgroundColor: colors.glass[variant], borderTopColor: colors.glass.highlight },
        style,
      ]}
    >
      {children}
    </View>
  );
  return onPress ? (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.98 : 1 }] }]}
    >
      {content}
    </Pressable>
  ) : (
    content
  );
}
const styles = StyleSheet.create({
  card: {
    borderTopWidth: 1,
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    borderBottomLeftRadius: radius.card,
    borderBottomRightRadius: radius.card,
    padding: spacing[4],
  },
});
