import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme/useTheme';
import { layout, rgbaFromHex } from '../theme/tokens';
import { Icon, type IconName } from './Icon';
export type Category =
  'FITNESS' | 'ESTUDO' | 'LEMBRETE' | 'OUTRO' | 'ENTRADA' | 'SAIDA' | 'REFEICAO';
const map: Record<
  Category,
  { icon: IconName; key: 'fitness' | 'study' | 'reminder' | 'other' | 'in' | 'out' }
> = {
  FITNESS: { icon: 'dumbbell', key: 'fitness' },
  ESTUDO: { icon: 'book-open', key: 'study' },
  LEMBRETE: { icon: 'bell', key: 'reminder' },
  OUTRO: { icon: 'ellipsis', key: 'other' },
  ENTRADA: { icon: 'arrow-down-left', key: 'in' },
  SAIDA: { icon: 'arrow-up-right', key: 'out' },
  REFEICAO: { icon: 'utensils', key: 'other' },
};
export function CategoryIcon({ category }: { category: Category }) {
  const { colors } = useTheme();
  const item = map[category];
  const color =
    item.key === 'in' || item.key === 'out' ? colors.finance[item.key] : colors.category[item.key];
  return (
    <View
      testID={`category-${category}`}
      style={[styles.circle, { backgroundColor: rgbaFromHex(color, 0.16) }]}
    >
      <Icon name={item.icon} color={color} testID={`category-icon-${category}`} />
    </View>
  );
}
export const categoryIconMap = map;
const styles = StyleSheet.create({
  circle: {
    width: layout.iconCircle,
    height: layout.iconCircle,
    borderRadius: layout.iconCircle / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
