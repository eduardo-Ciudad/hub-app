export const spacing = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40 } as const;

export const radius = { control: 14, card: 22, tabbar: 24, sheet: 28, pill: 999 } as const;

export const layout = { touchMin: 48, iconCircle: 36, tabBarHeight: 76 } as const;

export const motion = {
  instant: 100,
  short: 180,
  medium: 260,
  long: 360,
  pressScale: 0.98,
} as const;

export type ThemeName = 'dark' | 'light';

export const rgbaFromHex = (hex: string, alpha = 0.16) => {
  const clean = hex.replace('#', '');
  const value =
    clean.length === 3
      ? clean
          .split('')
          .map((part) => part + part)
          .join('')
      : clean;
  const rgb = [0, 2, 4].map((index) => parseInt(value.slice(index, index + 2), 16));
  return `rgba(${rgb.join(',')},${alpha})`;
};

const darkBase = {
  bg: { canvas: '#0A1213', blob1: '#123234', blob2: '#2E2117', blob3: '#142A2E' },
  glass: {
    subtle: 'rgba(23,35,37,0.55)',
    base: 'rgba(23,35,37,0.70)',
    strong: 'rgba(23,35,37,0.85)',
    chrome: 'rgba(23,35,37,0.60)',
    sheet: 'rgba(23,35,37,0.92)',
    highlight: 'rgba(255,255,255,0.07)',
  },
  rule: 'rgba(255,255,255,0.08)',
  scrim: 'rgba(0,0,0,0.45)',
  text: { primary: '#E9F0EF', secondary: '#9FB0AE', tertiary: '#869795' },
  accent: '#86C9C3',
  accentPressed: '#A3D8D3',
  onAccent: '#0B2524',
  accentSoft: rgbaFromHex('#86C9C3'),
  finance: { in: '#86CFA0', out: '#F29A9A' },
  category: { fitness: '#F0A27E', study: '#AEB6F2', reminder: '#E6C46A', other: '#B3BAC4' },
  focusRing: '#86C9C3',
} as const;

const lightBase = {
  bg: { canvas: '#F3EEE7', blob1: '#CFE0DE', blob2: '#EBD6C6', blob3: '#D6E3DF' },
  glass: {
    subtle: 'rgba(252,250,247,0.45)',
    base: 'rgba(252,250,247,0.62)',
    strong: 'rgba(252,250,247,0.80)',
    chrome: 'rgba(252,250,247,0.55)',
    sheet: 'rgba(252,250,247,0.92)',
    highlight: 'rgba(255,255,255,0.85)',
  },
  rule: 'rgba(16,32,31,0.07)',
  scrim: 'rgba(10,18,19,0.30)',
  text: { primary: '#10201F', secondary: '#4B5A59', tertiary: '#5A6766' },
  accent: '#1D5C5A',
  accentPressed: '#174A48',
  onAccent: '#FFFFFF',
  accentSoft: rgbaFromHex('#1D5C5A'),
  finance: { in: '#2E6B47', out: '#B23A3A' },
  category: { fitness: '#9A4422', study: '#4C5AA3', reminder: '#7A590B', other: '#5F6670' },
  focusRing: '#1D5C5A',
} as const;

export const darkColors = darkBase;
export const lightColors = lightBase;
export const colors = { dark: darkBase, light: lightBase } as const;
export type AppColors = typeof darkBase;
