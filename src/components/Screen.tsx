import React from 'react';
import { RefreshControlProps, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing } from '../theme/tokens';
import { Background } from './Background';
import { tabBarHeight } from './TabBar';

export function Screen({
  children,
  refreshControl,
  footer,
}: {
  children: React.ReactNode;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  footer?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Background>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + spacing[8],
            paddingBottom: tabBarHeight + insets.bottom + spacing[10] + (footer ? 76 : 0),
          },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
      >
        {children}
      </ScrollView>
      {footer && (
        <View style={[styles.footer, { bottom: insets.bottom + spacing[4] }]}>{footer}</View>
      )}
    </Background>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: spacing[4] },
  footer: { position: 'absolute', left: spacing[4], right: spacing[4] },
});
