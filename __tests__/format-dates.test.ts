import {
  centsFromDigits,
  formatClock,
  formatDuration,
  formatDurationLong,
  formatKm,
  formatMoney,
  toAmount,
} from '../src/lib/format';
import {
  addMonths,
  formatDateLong,
  formatDateShort,
  formatMonth,
  formatTime,
  weekdayPlural,
} from '../src/lib/dates';

test('formatadores de dinheiro e máscara usam centavos inteiros', () => {
  expect(formatMoney(1234.56)).toBe('R$ 1.234,56');
  expect(formatMoney(6500, { sign: true })).toBe('+ R$ 6.500,00');
  expect(formatMoney(-312.4, { sign: true })).toBe('− R$ 312,40');
  expect(centsFromDigits('5')).toBe(5);
  expect(centsFromDigits('512')).toBe(512);
  expect(toAmount(512)).toBe(5.12);
});

test('formatadores de duração e distância', () => {
  expect(formatClock(1934)).toBe('00:32:14');
  expect(formatDuration(52 * 60)).toBe('52 min');
  expect(formatDuration(80 * 60)).toBe('1 h 20');
  expect(formatDurationLong((18 * 60 + 40) * 60)).toBe('18 h 40 min');
  expect(formatKm(5.2)).toBe('5,2 km');
});

test('formatadores de datas em português', () => {
  expect(formatDateLong('2026-12-11')).toBe('Sexta, 11 de dezembro');
  expect(formatDateShort('2026-12-11')).toBe('sex, 11 dez');
  expect(formatMonth('2026-12')).toBe('Dezembro de 2026');
  expect(addMonths('2026-12', 1)).toBe('2027-01');
  expect(weekdayPlural('FRIDAY')).toBe('sextas');
  expect(formatTime('2026-12-11T09:05:00-03:00')).toMatch(/^\d{2}:\d{2}$/);
});
