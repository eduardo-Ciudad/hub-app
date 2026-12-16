import { colors, darkColors, lightColors, rgbaFromHex } from '../src/theme/tokens';

test('os dois temas tÃªm exatamente as mesmas chaves', () => {
  expect(Object.keys(darkColors)).toEqual(Object.keys(lightColors));
});

test('soft gera cor a 16%', () => {
  expect(rgbaFromHex('#86C9C3')).toBe('rgba(134,201,195,0.16)');
});

test('soft aceita alpha explÃ­cito', () => {
  expect(rgbaFromHex('#1D5C5A', 0.16)).toBe('rgba(29,92,90,0.16)');
});

test('tema exportado contÃ©m dark e light', () => {
  expect(Object.keys(colors)).toEqual(['dark', 'light']);
});

const alphaFromRgba = (value: string) => {
  const match = value.match(/rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*(\d*\.?\d+)\s*\)/);
  if (!match) throw new Error(`Valor rgba inválido: ${value}`);
  return Number(match[1]);
};

test.each([
  ['dark', darkColors.glass.chrome],
  ['light', lightColors.glass.chrome],
])('glass.chrome do tema %s tem alpha opaco o bastante', (_theme, chrome) => {
  expect(alphaFromRgba(chrome)).toBeGreaterThanOrEqual(0.85);
});
