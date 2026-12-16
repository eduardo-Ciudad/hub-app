import React from 'react';
import { render } from '@testing-library/react-native';
import { chartPoints, chartSegments } from '../src/features/fitness/evolution';
import { MonthSwitcher } from '../src/components/MonthSwitcher';
import { ThemeProvider } from '../src/theme/ThemeProvider';
import { currentMonth } from '../src/lib/dates';

test('chartPoints coloca os círculos sobre o path e ignora null', () => {
  const values = [10, null, 20, 15];
  const points = chartPoints(values, 100, 50);
  const paths = chartSegments(values, 100, 50);
  expect(points).toHaveLength(3);
  expect(points.map((point) => point.y)).toEqual([50, 0, 25]);
  expect(paths.join(' ')).toContain(`M ${points[0].x} ${points[0].y}`);
  expect(paths.join(' ')).toContain(`M ${points[1].x} ${points[1].y}`);
  expect(paths.join(' ')).toContain(`L ${points[2].x} ${points[2].y}`);
});

test('o seletor de mês começa no mês atual e não avança', async () => {
  const view = await render(
    <ThemeProvider>
      <MonthSwitcher month={currentMonth()} onChange={jest.fn()} />
    </ThemeProvider>,
  );
  const next = view.getByRole('button', { name: 'Próximo mês, indisponível' });
  expect(next.props.accessibilityState.disabled).toBe(true);
});
