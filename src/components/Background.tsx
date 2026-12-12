import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../theme/useTheme';

export function Background({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.root, { backgroundColor: colors.bg.canvas }]}>
      <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <RadialGradient id="blob1" cx="0%" cy="0%" rx="75%" ry="55%">
            <Stop offset="0" stopColor={colors.bg.blob1} stopOpacity="1" />
            <Stop offset="0.7" stopColor={colors.bg.blob1} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="blob3" cx="100%" cy="42%" rx="65%" ry="55%">
            <Stop offset="0" stopColor={colors.bg.blob3} stopOpacity="1" />
            <Stop offset="0.7" stopColor={colors.bg.blob3} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="blob2" cx="40%" cy="100%" rx="85%" ry="55%">
            <Stop offset="0" stopColor={colors.bg.blob2} stopOpacity="1" />
            <Stop offset="0.7" stopColor={colors.bg.blob2} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#blob1)" />
        <Rect width="100%" height="100%" fill="url(#blob3)" />
        <Rect width="100%" height="100%" fill="url(#blob2)" />
      </Svg>
      {children}
    </View>
  );
}
const styles = StyleSheet.create({ root: { flex: 1 } });
