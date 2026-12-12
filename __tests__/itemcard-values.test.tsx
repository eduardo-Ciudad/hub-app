import React from 'react';
import { render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ItemCard } from '../src/components';
import { ThemeProvider } from '../src/theme/ThemeProvider';

const renderCard = (props: React.ComponentProps<typeof ItemCard>) =>
  render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 320, height: 640 },
        insets: { top: 0, right: 0, bottom: 0, left: 0 },
      }}
    >
      <ThemeProvider>
        <ItemCard {...props} />
      </ThemeProvider>
    </SafeAreaProvider>,
  );

const base = { category: 'OUTRO' as const, title: 'Sessão', meta: '', action: 'valor' as const };

test('ItemCard valor prioriza valueText', async () => {
  const view = await renderCard({ ...base, value: 10, valueText: '52 min' });
  expect(view.getByText('52 min')).toBeTruthy();
  expect(view.queryByText('R$ 10,00')).toBeNull();
});

test('ItemCard valor numérico usa sinal e cor de entrada/saída', async () => {
  const entrada = await renderCard({ ...base, category: 'ENTRADA', value: 6500 });
  expect(entrada.getByText('+ R$ 6.500,00')).toBeTruthy();
  const saida = await renderCard({ ...base, category: 'SAIDA', value: -312.4 });
  expect(saida.getByText('− R$ 312,40')).toBeTruthy();
});

test('ItemCard valorText aceita valueTone explícito', async () => {
  const view = await renderCard({ ...base, valueText: '− R$ 3,00', valueTone: 'out' });
  expect(view.getByText('− R$ 3,00')).toBeTruthy();
  expect(view.getByText('− R$ 3,00').props.style).toEqual(
    expect.arrayContaining([expect.objectContaining({ color: expect.any(String) })]),
  );
});
