import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { radius, spacing } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import type { DayOfWeek } from '../api/types';
import { CategoryIcon, type Category } from './CategoryIcon';
import { Icon } from './Icon';
import { Switch } from './Switch';
import { Text } from './Text';
import { formatMoney } from '../lib/format';

const days: { key: DayOfWeek; short: string; full: string }[] = [
  { key: 'MONDAY', short: 'S', full: 'seg' },
  { key: 'TUESDAY', short: 'T', full: 'ter' },
  { key: 'WEDNESDAY', short: 'Q', full: 'qua' },
  { key: 'THURSDAY', short: 'Q', full: 'qui' },
  { key: 'FRIDAY', short: 'S', full: 'sex' },
  { key: 'SATURDAY', short: 'S', full: 'sáb' },
  { key: 'SUNDAY', short: 'D', full: 'dom' },
];
export function ItemCard({
  category,
  title,
  meta,
  active = true,
  dias,
  action = 'chevron',
  onPress,
  onToggle,
  onAction,
  onLongPress,
  selected: isSelected = false,
  value,
  valueText,
  valueTone,
  hora,
}: {
  category: Category;
  title: string;
  meta: string;
  active?: boolean;
  dias?: DayOfWeek[];
  action?: 'switch' | 'chevron' | 'check' | 'feito' | 'iniciar' | 'valor' | 'hora' | 'radio';
  onPress?: () => void;
  onToggle?: (value: boolean) => void;
  onAction?: (action: string) => void;
  onLongPress?: () => void;
  selected?: boolean;
  value?: number;
  valueText?: string;
  valueTone?: 'in' | 'out' | 'default';
  hora?: string;
}) {
  const { colors } = useTheme();
  const selected = new Set(dias ?? []);
  const dayLabel = dias
    ? `Dias: ${days
        .filter((day) => selected.has(day.key))
        .map((day) => day.full)
        .join(', ')}`
    : undefined;
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={
        action === 'check' || action === 'feito' || action === 'iniciar'
          ? () => onAction?.(action)
          : onPress
      }
      onLongPress={onLongPress}
      accessibilityLabel={
        action === 'check'
          ? 'Marcar como feito'
          : action === 'feito'
            ? 'Feito. Tocar para desmarcar'
            : undefined
      }
      style={[
        styles.card,
        {
          backgroundColor: isSelected ? colors.glass.strong : colors.glass.base,
          borderTopColor: colors.glass.highlight,
        },
        action === 'radio' && isSelected && { borderWidth: 2, borderColor: colors.accent },
      ]}
    >
      <View style={[styles.icon, !active && styles.muted]}>
        <CategoryIcon category={category} />
      </View>
      <View style={styles.copy}>
        <Text
          variant="bodyStrong"
          style={[!active && styles.muted, (action === 'feito' || !active) && styles.muted]}
        >
          {title}
        </Text>
        <Text variant="caption" tone="secondary" style={!active ? styles.muted : undefined}>
          {meta}
        </Text>
        {dias && (
          <View accessible accessibilityLabel={dayLabel} style={styles.days}>
            {days.map((day) => (
              <View
                key={day.key}
                style={[
                  styles.day,
                  selected.has(day.key)
                    ? { backgroundColor: colors.accentSoft }
                    : { backgroundColor: colors.glass.subtle },
                ]}
              >
                <Text
                  variant="caption"
                  style={{ color: selected.has(day.key) ? colors.accent : colors.text.tertiary }}
                >
                  {day.short}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>
      {action === 'switch' ? (
        <View
          onStartShouldSetResponder={() => true}
          onTouchEnd={(event) => event.stopPropagation()}
        >
          <Switch value={active} onValueChange={(value) => onToggle?.(value)} />
        </View>
      ) : action === 'check' || action === 'feito' ? (
        <View
          style={[
            styles.actionCircle,
            { borderColor: colors.text.tertiary },
            action === 'feito' && { backgroundColor: colors.accent, borderColor: colors.accent },
          ]}
          accessible
          accessibilityLabel={
            action === 'feito' ? 'Feito. Tocar para desmarcar' : 'Marcar como feito'
          }
        >
          {action === 'feito' && <Icon name="check" size={16} color={colors.onAccent} />}
        </View>
      ) : action === 'iniciar' ? (
        <View style={[styles.startPill, { backgroundColor: colors.accentSoft }]}>
          <Icon name="play" size={16} color={colors.accent} />
          <Text variant="label" style={{ color: colors.accent }}>
            Iniciar
          </Text>
        </View>
      ) : action === 'valor' ? (
        <Text
          variant="bodyStrong"
          style={{
            color:
              valueTone === 'in' || (!valueTone && category === 'ENTRADA')
                ? colors.finance.in
                : valueTone === 'out' || (!valueTone && category === 'SAIDA')
                  ? colors.finance.out
                  : colors.text.primary,
          }}
        >
          {valueText ??
            (value !== undefined
              ? formatMoney(value, {
                  sign: category === 'ENTRADA' || category === 'SAIDA',
                })
              : '')}
        </Text>
      ) : action === 'hora' ? (
        <Text variant="label" tone="secondary" style={styles.tabular}>
          {hora ?? meta}
        </Text>
      ) : action === 'radio' ? (
        <View
          style={[styles.radio, { borderColor: isSelected ? colors.accent : colors.text.tertiary }]}
        >
          {isSelected && <View style={[styles.radioDot, { backgroundColor: colors.accent }]} />}
        </View>
      ) : (
        <Icon name="chevron-right" color={colors.text.secondary} />
      )}
    </Pressable>
  );
}
const styles = StyleSheet.create({
  card: {
    minHeight: 76,
    borderRadius: radius.card,
    borderTopWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  icon: { width: 36, height: 36 },
  copy: { flex: 1, gap: 2 },
  muted: { opacity: 0.55 },
  days: { flexDirection: 'row', gap: 4, marginTop: 4 },
  day: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  actionCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: undefined,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startPill: {
    minHeight: 44,
    borderRadius: 22,
    paddingHorizontal: spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: { width: 12, height: 12, borderRadius: 6 },
  tabular: { fontVariant: ['tabular-nums'] },
});
