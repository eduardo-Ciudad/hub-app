import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TimeField } from '../src/components';
import { ThemeProvider } from '../src/theme/ThemeProvider';

const renderField = async (value: string | null, onChange: (value: string | null) => void) =>
  render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 320, height: 640 },
        insets: { top: 0, right: 0, bottom: 0, left: 0 },
      }}
    >
      <ThemeProvider>
        <TimeField value={value} onChange={onChange} />
      </ThemeProvider>
    </SafeAreaProvider>,
  );

test("TimeField escolher horário chama onChange com 'HH:mm'", async () => {
  const onChange = jest.fn();
  const view = await renderField(null, onChange);
  await fireEvent.press(view.getByRole('button'));
  await fireEvent.press(view.getByTestId('time-picker'));
  expect(onChange).toHaveBeenCalledWith('09:05');
});

test('TimeField Limpar chama onChange(null)', async () => {
  const onChange = jest.fn();
  const view = await renderField('07:30', onChange);
  await fireEvent.press(view.getByRole('button', { name: 'Limpar' }));
  expect(onChange).toHaveBeenCalledWith(null);
});
