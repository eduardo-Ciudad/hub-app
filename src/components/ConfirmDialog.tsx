import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { radius, spacing } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Button } from './Button';
import { Text } from './Text';
export function ConfirmDialog({
  visible,
  title,
  children,
  buttons,
  onClose,
}: {
  visible: boolean;
  title: string;
  children: React.ReactNode;
  buttons: {
    label: string;
    onPress: () => void;
    variant?: 'primary' | 'ghost' | 'text';
    icon?: 'trash-2';
  }[];
  onClose: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable style={[styles.scrim, { backgroundColor: colors.scrim }]} onPress={onClose} />
        <View
          accessible
          accessibilityViewIsModal
          testID="confirm-dialog"
          style={[styles.dialog, { backgroundColor: colors.glass.sheet }]}
        >
          <Text variant="title" accessibilityRole="header">
            {title}
          </Text>
          <Text variant="body" tone="secondary">
            {children}
          </Text>
          {buttons.map((button) => (
            <Button
              key={button.label}
              label={button.label}
              variant={button.variant ?? 'text'}
              icon={button.icon}
              color={button.label === 'Excluir' ? colors.finance.out : undefined}
              onPress={button.onPress}
            />
          ))}
        </View>
      </View>
    </Modal>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'center', padding: spacing[6] },
  scrim: { ...StyleSheet.absoluteFill },
  dialog: { borderRadius: radius.sheet, padding: spacing[6], gap: spacing[4] },
});
