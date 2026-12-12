import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet, View } from 'react-native';
import { layout, motion, radius } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

export function Switch({
  value,
  onValueChange,
  label,
}: {
  value: boolean;
  onValueChange: (value: boolean) => void;
  label?: string;
}) {
  const { colors } = useTheme();
  const [position] = useState(() => new Animated.Value(value ? 1 : 0));
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
  }, []);
  useEffect(() => {
    Animated.timing(position, {
      toValue: value ? 1 : 0,
      duration: reduced ? 0 : motion.short,
      useNativeDriver: true,
    }).start();
  }, [position, reduced, value]);
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => onValueChange(!value)}
      style={styles.touch}
    >
      <View
        style={[
          styles.track,
          {
            backgroundColor: value ? colors.accent : 'transparent',
            borderColor: value ? colors.accent : colors.text.tertiary,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.knob,
            {
              backgroundColor: value ? colors.onAccent : colors.text.tertiary,
              transform: [
                { translateX: position.interpolate({ inputRange: [0, 1], outputRange: [0, 20] }) },
              ],
            },
          ]}
        />
      </View>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  touch: { width: 52, height: layout.touchMin, alignItems: 'center', justifyContent: 'center' },
  track: {
    width: 52,
    height: 32,
    borderRadius: radius.pill,
    borderWidth: 2,
    justifyContent: 'center',
    padding: 2,
  },
  knob: { width: 24, height: 24, borderRadius: 12 },
});
