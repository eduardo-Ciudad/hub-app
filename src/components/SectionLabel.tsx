import React from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '../theme/tokens';
import { Text } from './Text';
export function SectionLabel({ children }: { children: string }) {
  return (
    <View style={styles.wrap}>
      <Text variant="label" tone="secondary">
        {children}
      </Text>
    </View>
  );
}
const styles = StyleSheet.create({ wrap: { marginTop: spacing[6], marginBottom: spacing[2] } });
