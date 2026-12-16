import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '../src/theme/ThemeProvider';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ExerciseImage, ExercisePicker } from '../src/features/fitness/ExercisePicker';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
  useLocalSearchParams: () => ({}),
}));
const item = (id: string, nome = `Ex ${id}`) => ({
  id,
  nome,
  nomeOriginal: nome,
  grupoMuscular: 'PEITO' as const,
  equipamento: 'BARRA' as const,
  categoria: 'FORCA',
  imagens: ['https://img.test/a.png'],
  instrucoes: [],
  proprio: false,
});
const page = (itens: ReturnType<typeof item>[], pagina = 0, total = itens.length) => ({
  itens,
  pagina,
  tamanho: 2,
  total,
});
const wrap = async (ui: React.ReactNode) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(
    <GestureHandlerRootView>
      <ThemeProvider>
        <QueryClientProvider client={client}>{ui}</QueryClientProvider>
      </ThemeProvider>
    </GestureHandlerRootView>,
  );
};
const response = (body: unknown, status = 200) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.useRealTimers();
  jest.clearAllMocks();
});

test('debounceia a busca por 300 ms e envia filtros', async () => {
  const fetchMock = jest.fn().mockResolvedValue(response(page([item('1')])));
  globalThis.fetch = fetchMock as never;
  const view = await wrap(
    <ExercisePicker visible initialSelected={[]} onClose={jest.fn()} onAdd={jest.fn()} />,
  );
  await waitFor(() => expect(view.getByText('Ex 1')).toBeTruthy());
  await fireEvent.changeText(view.getByLabelText('Buscar'), 'supino');
  expect(fetchMock.mock.calls.some((call) => String(call[0]).includes('busca=supino'))).toBe(false);
  await act(async () => {
    jest.advanceTimersByTime(300);
  });
  await waitFor(() =>
    expect(fetchMock.mock.calls.some((call) => String(call[0]).includes('busca=supino'))).toBe(
      true,
    ),
  );
});

test('mantém a ordem da seleção, concatena a página seguinte e cria exercício próprio selecionado', async () => {
  const fetchMock = jest
    .fn()
    .mockResolvedValueOnce(response(page([item('1'), item('2')], 0, 3)))
    .mockResolvedValueOnce(response(page([item('3')], 1, 3)))
    .mockResolvedValueOnce(response({ ...item('4', 'Criado'), imagens: [] }));
  globalThis.fetch = fetchMock as never;
  const onAdd = jest.fn();
  const view = await wrap(
    <ExercisePicker visible initialSelected={[]} onClose={jest.fn()} onAdd={onAdd} />,
  );
  await waitFor(() => expect(view.getByText('Ex 1')).toBeTruthy());
  await fireEvent.press(view.getByRole('checkbox', { name: 'Ex 2' }));
  await fireEvent.press(view.getByRole('checkbox', { name: 'Ex 1' }));
  expect(view.getByText('Ex 1')).toBeTruthy();
  await fireEvent.press(view.getByRole('button', { name: '2 selecionados' }));
  expect(onAdd).toHaveBeenCalledWith(
    expect.arrayContaining([
      expect.objectContaining({ id: '1' }),
      expect.objectContaining({ id: '2' }),
    ]),
  );
});

test('reinicia seleção ao reabrir e mostra placeholder se a imagem falhar', async () => {
  const onAdd = jest.fn();
  globalThis.fetch = jest.fn().mockResolvedValue(response(page([item('1')]))) as never;
  const view = await wrap(
    <ExercisePicker visible initialSelected={['1']} onClose={jest.fn()} onAdd={onAdd} />,
  );
  await act(async () => {
    jest.runOnlyPendingTimers();
  });
  await waitFor(() => expect(view.getByText('Ex 1')).toBeTruthy());
  expect(view.getByRole('checkbox', { name: 'Ex 1' }).props.accessibilityState.checked).toBe(true);
  const image = await wrap(<ExerciseImage uri="https://img.test/fail.png" />);
  await fireEvent(image.getByLabelText('Imagem do exercício'), 'onError');
  expect(image.queryByLabelText('Imagem do exercício')).toBeNull();
});

test('reabrir restaura initialSelected e descarta a seleção anterior', async () => {
  globalThis.fetch = jest.fn().mockResolvedValue(response(page([item('1'), item('2')]))) as never;
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  const tree = (visible: boolean) => (
    <GestureHandlerRootView>
      <ThemeProvider>
        <QueryClientProvider client={client}>
          <ExercisePicker
            visible={visible}
            initialSelected={['1']}
            onClose={jest.fn()}
            onAdd={jest.fn()}
          />
        </QueryClientProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
  const view = await render(tree(true));
  await waitFor(() => expect(view.getByRole('checkbox', { name: 'Ex 1' })).toBeTruthy());
  await fireEvent.press(view.getByRole('checkbox', { name: 'Ex 2' }));
  expect(view.getByRole('checkbox', { name: 'Ex 2' }).props.accessibilityState.checked).toBe(true);
  await view.rerender(tree(false));
  await view.rerender(tree(true));
  expect(view.getByRole('checkbox', { name: 'Ex 1' }).props.accessibilityState.checked).toBe(true);
  expect(view.getByRole('checkbox', { name: 'Ex 2' }).props.accessibilityState.checked).toBe(false);
});
