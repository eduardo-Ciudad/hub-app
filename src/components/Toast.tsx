import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { layout, radius, spacing } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Icon } from './Icon';
import { Text } from './Text';
type ToastAction = { label: string; onPress: () => void };
type ToastOptions = { message: string; tone: 'error' | 'info'; action?: ToastAction };
const ToastContext = createContext<{ show: (options: ToastOptions) => void }>({
  show: () => undefined,
});
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastOptions | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const show = useCallback((options: ToastOptions) => {
    if (timer.current) clearTimeout(timer.current);
    setToast(options);
    AccessibilityInfo.announceForAccessibility(options.message);
    timer.current = setTimeout(() => setToast(null), 4000);
  }, []);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {toast && (
        <View
          accessible
          accessibilityLiveRegion="polite"
          style={[
            styles.toast,
            {
              bottom: layout.tabBarHeight + insets.bottom + spacing[4],
              backgroundColor: colors.glass.sheet,
              borderTopColor: colors.glass.highlight,
            },
          ]}
        >
          <Icon
            name={toast.tone === 'error' ? 'circle-alert' : 'check'}
            color={toast.tone === 'error' ? colors.category.reminder : colors.accent}
            size={18}
          />
          <Text variant="label" style={styles.message}>
            {toast.message}
          </Text>
          {toast.action && (
            <Pressable onPress={toast.action.onPress}>
              <Text variant="label" style={{ color: colors.accent }}>
                {toast.action.label}
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </ToastContext.Provider>
  );
}
export const useToast = () => useContext(ToastContext);
const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: spacing[4],
    right: spacing[4],
    minHeight: 56,
    borderRadius: radius.control,
    borderTopWidth: 1,
    paddingHorizontal: spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    elevation: 3,
  },
  message: { flex: 1 },
});
