import React from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '../theme/tokens';
import { Text } from './Text';
export function ScreenTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.wrap}>
      <Text variant="display">{title}</Text>
      {subtitle && (
        <Text variant="label" tone="secondary" style={styles.subtitle}>
          {subtitle}
        </Text>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  wrap: { gap: spacing[2] },
  subtitle: { marginTop: -spacing[1] },
});
