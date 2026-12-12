import React, { createContext, useContext, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { getTheme, type Theme } from './theme';
import type { ThemeName } from './tokens';

type ThemeContextValue = Theme & {
  forcedTheme?: ThemeName;
  setForcedTheme: (theme?: ThemeName) => void;
};
const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [forcedTheme, setForcedTheme] = useState<ThemeName | undefined>();
  const name = forcedTheme ?? (system === 'light' ? 'light' : 'dark');
  const value = useMemo(
    () => ({ ...getTheme(name), forcedTheme, setForcedTheme }),
    [name, forcedTheme],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme precisa estar dentro de ThemeProvider');
  return context;
};
