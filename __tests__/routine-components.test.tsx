import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ItemCard, Switch } from '../src/components';
import { ThemeProvider } from '../src/theme/ThemeProvider';

const renderWithTheme = async (ui: React.ReactElement) =>
  render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 320, height: 640 },
        insets: { top: 0, right: 0, bottom: 0, left: 0 },
      }}
    >
      <ThemeProvider>{ui}</ThemeProvider>
    </SafeAreaProvider>,
  );

test('Switch alterna o valor e expõe checked', async () => {
  const onChange = jest.fn();
  const view = await renderWithTheme(
    <Switch value={false} onValueChange={onChange} label="Ativo" />,
  );
  const control = view.getByRole('switch');
  expect(control.props.accessibilityState).toEqual({ checked: false });
  await fireEvent.press(control);
  expect(onChange).toHaveBeenCalledWith(true);
});

test('ItemCard mostra meta, dias e não dispara o corpo ao alternar', async () => {
  const onCard = jest.fn();
  const onToggle = jest.fn();
  const view = await renderWithTheme(
    <ItemCard
      category="FITNESS"
      title="Treino"
      meta="07:00 · Fitness"
      dias={['MONDAY', 'WEDNESDAY', 'FRIDAY']}
      active
      action="switch"
      onPress={onCard}
      onToggle={onToggle}
    />,
  );
  expect(view.getByText('07:00 · Fitness')).toBeTruthy();
  expect(view.getByLabelText('Dias: seg, qua, sex')).toBeTruthy();
  await fireEvent.press(view.getByRole('switch'));
  expect(onToggle).toHaveBeenCalledWith(false);
  expect(onCard).not.toHaveBeenCalled();
});
