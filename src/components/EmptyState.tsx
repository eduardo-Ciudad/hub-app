import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Card } from './Card';
import { CategoryIcon, type Category } from './CategoryIcon';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';
import { Button } from './Button';
import { spacing } from '../theme/tokens';
export function EmptyState({
  title,
  text,
  category,
  icon,
  action,
}: {
  title: string;
  text?: string;
  category?: Category;
  icon?: IconName;
  action?: { label: string; onPress: () => void };
}) {
  return (
    <Card>
      <View style={styles.wrap}>
        <View style={styles.icon}>
          {category ? <CategoryIcon category={category} /> : <Icon name={icon ?? 'ellipsis'} />}
        </View>
        <Text variant="bodyStrong">{title}</Text>
        {text && (
          <Text variant="caption" tone="secondary">
            {text}
          </Text>
        )}
        {action && <Button label={action.label} variant="ghost" onPress={action.onPress} />}
      </View>
    </Card>
  );
}
const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: spacing[2] },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
