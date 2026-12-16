import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/useTheme';
import { layout, radius, spacing } from '../theme/tokens';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export const tabs = [
  { label: 'Hoje', icon: 'sun', route: '/' },
  { label: 'Atividades', icon: 'timer', route: '/atividades' },
  { label: 'Fitness', icon: 'dumbbell', route: '/fitness' },
  { label: 'Financeiro', icon: 'wallet', route: '/financeiro' },
  { label: 'Rotina', icon: 'repeat', route: '/rotina' },
] as const;

type TabBarProps = { activeRoute: string; onNavigate: (route: string) => void };

export function TabBar({ activeRoute, onNavigate }: TabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.bar,
        {
          bottom: insets.bottom + spacing[4],
          backgroundColor: colors.glass.chrome,
          borderTopColor: colors.glass.highlight,
        },
      ]}
    >
      {tabs.map((tab) => {
        const active = activeRoute === tab.route;
        return (
          <Pressable
            key={tab.route}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={tab.label}
            onPress={() => onNavigate(tab.route)}
            style={({ pressed }) => [styles.item, { transform: [{ scale: pressed ? 0.98 : 1 }] }]}
          >
            <View
              style={[
                styles.iconWrap,
                active && styles.activeIconWrap,
                active && { backgroundColor: colors.accentSoft },
              ]}
            >
              <Icon
                name={tab.icon as IconName}
                color={active ? colors.accent : colors.text.secondary}
                size={24}
                strokeWidth={active ? 2.25 : 1.75}
              />
            </View>
            <Text variant="caption" tone={active ? 'accent' : 'secondary'}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export const tabBarHeight = layout.tabBarHeight;

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: spacing[4],
    right: spacing[4],
    minHeight: layout.tabBarHeight,
    borderRadius: radius.tabbar,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: spacing[2],
  },
  item: {
    flex: 1,
    minWidth: 0,
    minHeight: layout.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeIconWrap: {
    paddingVertical: spacing[1],
    paddingHorizontal: spacing[4],
    borderRadius: radius.pill,
  },
});
