import React from 'react';
import { Text as RNText, type TextProps as RNTextProps } from 'react-native';
import { useTheme } from '../theme/useTheme';
import { typography, type TextVariant } from '../theme/typography';
export type AppTextProps = RNTextProps & {
  variant?: TextVariant;
  tone?: 'primary' | 'secondary' | 'tertiary' | 'accent';
};
export function Text({ variant = 'body', tone = 'primary', style, ...props }: AppTextProps) {
  const { colors } = useTheme();
  const color = tone === 'accent' ? colors.accent : colors.text[tone];
  const maxFontSizeMultiplier = variant === 'timer' || variant === 'balance' ? 1.3 : undefined;
  return (
    <RNText
      allowFontScaling
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[typography[variant], { color }, style]}
      {...props}
    />
  );
}
