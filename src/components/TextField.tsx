import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, type TextInputProps, View } from 'react-native';
import { useTheme } from '../theme/useTheme';
import { radius, spacing } from '../theme/tokens';
import { fontFamily } from '../theme/typography';
import { Icon } from './Icon';
import { Text } from './Text';

type TextFieldProps = TextInputProps & {
  label: string;
  error?: string;
  help?: string;
  rightSlot?: React.ReactNode;
};

export function TextField({ label, error, help, rightSlot, style, ...props }: TextFieldProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? colors.category.reminder : focused ? colors.accent : colors.rule;
  const borderWidth = error || focused ? 2 : 1;

  return (
    <View style={styles.field}>
      <Text variant="label" tone="secondary">
        {label}
      </Text>
      <View
        style={[
          styles.control,
          {
            backgroundColor: colors.glass.strong,
            borderColor,
            borderWidth,
          },
        ]}
      >
        <TextInput
          {...props}
          accessibilityLabel={label}
          accessibilityState={props.accessibilityState}
          editable={props.editable !== false}
          onBlur={(event) => {
            setFocused(false);
            props.onBlur?.(event);
          }}
          onFocus={(event) => {
            setFocused(true);
            props.onFocus?.(event);
          }}
          placeholderTextColor={props.placeholderTextColor ?? colors.text.tertiary}
          style={[styles.input, { color: colors.text.primary }, style]}
        />
        {rightSlot && <View style={styles.slot}>{rightSlot}</View>}
      </View>
      {error ? (
        <View accessible accessibilityRole="alert" style={styles.message}>
          <Icon name="circle-alert" size={16} color={colors.category.reminder} />
          <Text variant="caption" style={{ color: colors.category.reminder }}>
            {error}
          </Text>
        </View>
      ) : help ? (
        <Text variant="caption" tone="secondary" style={styles.help}>
          {help}
        </Text>
      ) : null}
    </View>
  );
}

export function VisibilityButton({ visible, onPress }: { visible: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={visible ? 'Ocultar senha' : 'Mostrar senha'}
      onPress={onPress}
      style={styles.visibility}
    >
      <Icon name={visible ? 'eye-off' : 'eye'} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing[2] },
  control: {
    minHeight: 52,
    borderRadius: radius.control,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  input: {
    flex: 1,
    minHeight: 50,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    fontFamily: fontFamily.body,
    fontSize: 16,
    lineHeight: 24,
  },
  slot: { width: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  visibility: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: { flexDirection: 'row', alignItems: 'center', gap: spacing[1] },
  help: { marginTop: -spacing[1] },
});
