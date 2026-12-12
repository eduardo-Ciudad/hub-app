import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Card } from './Card';
import { Icon } from './Icon';
import { Text } from './Text';
import { Button } from './Button';
import { spacing, rgbaFromHex } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
export function ErrorCard({
  title = 'Não deu para carregar a rotina',
  detail,
  onRetry,
}: {
  title?: string;
  detail?: string;
  onRetry: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Card>
      <View style={styles.row}>
        <View
          style={[styles.icon, { backgroundColor: rgbaFromHex(colors.category.reminder, 0.16) }]}
        >
          <Icon name="circle-alert" color={colors.category.reminder} />
        </View>
        <View style={styles.copy}>
          <Text variant="bodyStrong">{title}</Text>
          {detail && (
            <Text variant="caption" tone="secondary">
              {detail}
            </Text>
          )}
          <Button label="Tentar de novo" variant="text" onPress={onRetry} />
        </View>
      </View>
    </Card>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing[3] },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, gap: spacing[1] },
});
