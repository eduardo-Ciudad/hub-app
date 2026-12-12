import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing } from '../theme/tokens';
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
      <Button label={label} icon={icon} onPress={onPress} />
    </View>
  );
}
const styles = StyleSheet.create({ fab: { position: 'absolute', right: spacing[4] } });
