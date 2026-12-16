import {
  ThemeProvider as NavigationThemeProvider,
  type Theme as NavigationTheme,
} from '@react-navigation/native';
import {
  Figtree_400Regular,
  Figtree_500Medium,
  Figtree_600SemiBold,
} from '@expo-google-fonts/figtree';
import { Newsreader_600SemiBold } from '@expo-google-fonts/newsreader';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider as AppThemeProvider } from '../src/theme/ThemeProvider';
import { typography } from '../src/theme/typography';
import { useTheme } from '../src/theme/useTheme';
import { AuthProvider, useAuth } from '../src/auth/AuthProvider';
import { queryClient } from '../src/api/queryClient';
import { ToastProvider } from '../src/components/Toast';

function AppNavigation() {
  const { name, colors } = useTheme();
  const { status } = useAuth();
  const navigationTheme: NavigationTheme = {
    dark: name === 'dark',
    colors: {
      primary: colors.accent,
      background: colors.bg.canvas,
      card: colors.glass.chrome,
      text: colors.text.primary,
      border: colors.rule,
      notification: colors.accent,
    },
    fonts: {
      regular: { fontFamily: typography.body.fontFamily, fontWeight: '400' },
      medium: { fontFamily: typography.bodyStrong.fontFamily, fontWeight: '500' },
      bold: { fontFamily: typography.bodyStrong.fontFamily, fontWeight: '600' },
      heavy: { fontFamily: typography.bodyStrong.fontFamily, fontWeight: '600' },
    },
  };

  return (
    <NavigationThemeProvider value={navigationTheme}>
      {status === 'loading' ? (
        <LoadingScreen />
      ) : (
        <Stack screenOptions={{ headerShown: false, contentStyle: styles.navigation }}>
          <Stack.Protected guard={status === 'signedIn'}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="compromisso/novo" options={{ presentation: 'modal' }} />
            <Stack.Screen name="compromisso/[id]" options={{ presentation: 'modal' }} />
            <Stack.Screen name="ficha/nova" options={{ presentation: 'modal' }} />
            <Stack.Screen name="ficha/[id]" options={{ presentation: 'modal' }} />
            <Stack.Screen name="treino/andamento" options={{ presentation: 'modal' }} />
            <Stack.Screen name="treino/resumo" options={{ presentation: 'modal' }} />
            <Stack.Screen name="treino/[sessaoId]" options={{ presentation: 'modal' }} />
            <Stack.Screen name="exercicio/[id]/evolucao" options={{ presentation: 'modal' }} />
            <Stack.Screen name="sessao/nova" options={{ presentation: 'modal' }} />
            <Stack.Screen name="sessao/cronometro" options={{ presentation: 'modal' }} />
            <Stack.Screen name="sessao/salvar" options={{ presentation: 'modal' }} />
            <Stack.Screen name="lancamento/novo" options={{ presentation: 'transparentModal' }} />
          </Stack.Protected>
          <Stack.Protected guard={status === 'signedOut'}>
            <Stack.Screen name="(auth)/login" />
          </Stack.Protected>
        </Stack>
      )}
    </NavigationThemeProvider>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({
    Figtree_400Regular,
    Figtree_500Medium,
    Figtree_600SemiBold,
    Newsreader_600SemiBold,
  });
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppThemeProvider>
          <QueryClientProvider client={queryClient}>
            <ToastProvider>
              <AuthProvider>{loaded ? <AppNavigation /> : <LoadingScreen />}</AuthProvider>
            </ToastProvider>
          </QueryClientProvider>
        </AppThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function LoadingScreen() {
  const { colors } = useTheme();
  return <View style={[styles.loading, { backgroundColor: colors.bg.canvas }]} />;
}

const styles = StyleSheet.create({
  loading: { flex: 1 },
  navigation: { backgroundColor: 'transparent' },
});
