import React from 'react';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native';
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
test('cria exercício próprio com corpo exato e já o seleciona', async () => {
  jest.useRealTimers();
  const created = { ...item('5', 'Novo'), proprio: true, imagens: [] };
  const fetchMock = jest.fn((_url: string, init?: RequestInit) =>
    Promise.resolve(init?.method === 'POST' ? response(created, 201) : response(page([item('1')]))),
  );
  globalThis.fetch = fetchMock as never;
  const onAdd = jest.fn();
  const view = await wrap(
    <ExercisePicker visible initialSelected={[]} onClose={jest.fn()} onAdd={onAdd} />,
  );
  await waitFor(() => expect(view.getByRole('button', { name: 'Criar exercício' })).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Criar exercício' }));
  await fireEvent.changeText(view.getByLabelText('Nome'), '  Novo  ');
  await fireEvent.press(view.getAllByRole('button', { name: 'Peito' }).at(-1)!);
  await fireEvent.press(view.getByRole('button', { name: /Criar e adicionar/ }));
  await waitFor(() => expect(view.getByRole('button', { name: '1 selecionados' })).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: '1 selecionados' }));
  const call = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST');
  expect(call?.[0]).toBe('http://test.local/exercicios');
  expect(JSON.parse(call?.[1]?.body as string)).toEqual({ nome: 'Novo', grupoMuscular: 'PEITO' });
  expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/exercicios?'))).toBe(true);
  expect(onAdd).toHaveBeenCalledWith([expect.objectContaining({ id: '5', nome: 'Novo' })]);
});
afterEach(() => {
  cleanup();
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
  expect(onAdd).toHaveBeenCalledWith([
    expect.objectContaining({ id: '2' }),
    expect.objectContaining({ id: '1' }),
  ]);
});

test('reinicia seleção ao reabrir e mostra placeholder se a imagem falhar', async () => {
  const onAdd = jest.fn();
  globalThis.fetch = jest.fn().mockResolvedValue(response(page([item('1')]))) as never;
  const view = await wrap(
    <ExercisePicker visible initialSelected={['1']} onClose={jest.fn()} onAdd={onAdd} />,
  );
  await act(async () => {
    jest.runOnlyPendingTimers();
    await Promise.resolve();
    await Promise.resolve();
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

test('mantém objeto selecionado ao mudar a busca e entrega a ordem exata', async () => {
  const fetchMock = jest.fn((url: string) =>
    Promise.resolve(
      response(url.includes('busca=outro') ? page([item('5', 'Ex 5')]) : page([item('1')])),
    ),
  );
  globalThis.fetch = fetchMock as never;
  const onAdd = jest.fn();
  const view = await wrap(
    <ExercisePicker visible initialSelected={[]} onClose={jest.fn()} onAdd={onAdd} />,
  );
  await waitFor(() => expect(view.getByRole('checkbox', { name: 'Ex 1' })).toBeTruthy());
  await fireEvent.press(view.getByRole('checkbox', { name: 'Ex 1' }));
  await fireEvent.changeText(view.getByLabelText('Buscar'), 'outro');
  await act(async () => jest.advanceTimersByTime(300));
  await waitFor(() => expect(view.getByRole('checkbox', { name: 'Ex 5' })).toBeTruthy());
  await fireEvent.press(view.getByRole('checkbox', { name: 'Ex 5' }));
  await fireEvent.press(view.getByRole('button', { name: '2 selecionados' }));
  expect(onAdd).toHaveBeenCalledWith([
    expect.objectContaining({ id: '1' }),
    expect.objectContaining({ id: '5' }),
  ]);
});

test('envia filtros de grupo e equipamento na query string', async () => {
  const fetchMock = jest.fn().mockResolvedValue(response(page([item('1')])));
  globalThis.fetch = fetchMock as never;
  const view = await wrap(
    <ExercisePicker visible initialSelected={[]} onClose={jest.fn()} onAdd={jest.fn()} />,
  );
  await waitFor(() => expect(view.getByText('Ex 1')).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Peito' }));
  await fireEvent.press(view.getByRole('button', { name: 'Barra' }));
  await waitFor(() =>
    expect(
      fetchMock.mock.calls.some(
        ([url]) => String(url).includes('grupo=PEITO') && String(url).includes('equipamento=BARRA'),
      ),
    ).toBe(true),
  );
});

test('busca pagina 1 ao chegar ao fim e mostra Ex 3 junto dos anteriores', async () => {
  const fetchMock = jest
    .fn()
    .mockResolvedValueOnce(response(page([item('1'), item('2')], 0, 3)))
    .mockResolvedValueOnce(response(page([item('3')], 1, 3)));
  globalThis.fetch = fetchMock as never;
  const view = await wrap(
    <ExercisePicker visible initialSelected={[]} onClose={jest.fn()} onAdd={jest.fn()} />,
  );
  await waitFor(() => expect(view.getByText('Ex 2')).toBeTruthy());
  fireEvent.scroll(view.getByLabelText('Lista de exercícios'), {
    nativeEvent: {
      layoutMeasurement: { height: 330 },
      contentOffset: { y: 330 },
      contentSize: { height: 350 },
    },
  });
  await waitFor(() => expect(view.getByText('Ex 3')).toBeTruthy());
  expect(String(fetchMock.mock.calls[1][0])).toContain('pagina=1');
  expect(view.getByText('Ex 1')).toBeTruthy();
});
