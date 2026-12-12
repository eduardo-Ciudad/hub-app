import { colors, darkColors, lightColors, rgbaFromHex } from '../src/theme/tokens';

test('os dois temas têm exatamente as mesmas chaves', () => {
  expect(Object.keys(darkColors)).toEqual(Object.keys(lightColors));
});

test('soft gera cor a 16%', () => {
  expect(rgbaFromHex('#86C9C3')).toBe('rgba(134,201,195,0.16)');
});

test('soft aceita alpha explícito', () => {
  expect(rgbaFromHex('#1D5C5A', 0.16)).toBe('rgba(29,92,90,0.16)');
});

test('tema exportado contém dark e light', () => {
  expect(Object.keys(colors)).toEqual(['dark', 'light']);
});
