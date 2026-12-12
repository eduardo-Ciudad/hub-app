import React from 'react';
import { StyleSheet, View } from 'react-native';
import { currentMonth, formatMonth, addMonths } from '../lib/dates';
import { IconButton } from './IconButton';
import { Text } from './Text';
import { spacing } from '../theme/tokens';
export function MonthSwitcher({
  month,
  onChange,
}: {
  month: string;
  onChange: (month: string) => void;
}) {
  const current = month === currentMonth();
  return (
    <View style={styles.row}>
      <IconButton
        name="chevron-left"
        accessibilityLabel="Mês anterior"
        onPress={() => onChange(addMonths(month, -1))}
      />
      <Text variant="bodyStrong">{formatMonth(month)}</Text>
      <IconButton
        name="chevron-right"
        accessibilityLabel={current ? 'Próximo mês, indisponível' : 'Próximo mês'}
        onPress={() => onChange(addMonths(month, 1))}
        disabled={current}
      />{' '}
    </View>
  );
}
const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
  },
});
