import { chartSegments, monthDays } from '../src/features/fitness/evolution';
import { formatForce, formatNumberPtBr } from '../src/lib/format';

describe('evolução fitness', () => {
  it('formata números no padrão pt-BR', () => {
    expect(formatNumberPtBr(48250, 0)).toBe('48.250');
    expect(formatForce(63.3)).toBe('63,3 kg');
    expect(formatNumberPtBr(50, 2)).toBe('50');
  });

  it('calcula os dias do mês para o calendário', () => {
    const result = monthDays('2026-12');
    expect(result.days).toHaveLength(31);
    expect(result.offset).toBe(2);
  });

  it('separa a linha quando há mês sem força estimada', () => {
    const paths = chartSegments([57, null, 63.3, null, 64], 100, 50);
    expect(paths).toHaveLength(3);
    expect(paths[0]).toContain('M 0');
    expect(paths[1]).toContain('M 50');
    expect(paths[2]).toContain('M 100');
    expect(paths[0]).not.toContain('L 50');
  });
});
