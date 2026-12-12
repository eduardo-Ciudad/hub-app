import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { radius, spacing } from '../theme/tokens';
import { tabBarHeight } from './TabBar';
import { Button } from './Button';
export function Fab({
  label,
  onPress,
  icon = 'plus',
}: {
  label: string;
  onPress: () => void;
  icon?: 'plus' | 'play';
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.fab, { bottom: tabBarHeight + insets.bottom + spacing[4] }]}>
      <Button label={label} icon={icon} onPress={onPress} style={styles.button} />
    </View>
  );
}
const styles = StyleSheet.create({
  fab: { position: 'absolute', right: spacing[4] },
  button: { minHeight: 56, borderRadius: radius.pill, paddingHorizontal: 22 },
});
