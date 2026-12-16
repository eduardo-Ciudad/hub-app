import { fireEvent, render, waitFor, within } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import FinanceScreen from '../app/(tabs)/financeiro';
import NovoLancamento from '../app/lancamento/novo';
import { ToastProvider } from '../src/components/Toast';
import { ThemeProvider } from '../src/theme/ThemeProvider';
import { queryKeys } from '../src/api/queryKeys';
import { todayLocalDate } from '../src/lib/dates';
import { lancamentoNovo } from '../src/navigation/routes';

const mockPush = jest.fn();
let mockParams: Record<string, string> = {};
const testClients: QueryClient[] = [];

function createClient() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  testClients.push(client);
  return client;
}

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: jest.fn() }),
  useLocalSearchParams: () => mockParams,
}));

const transaction = (
  id: string,
  tipo: 'ENTRADA' | 'SAIDA',
  data: string,
  descricao: string,
  valor: number,
) => ({
  id,
  tipo,
  data,
  descricao,
  valor,
});

const response = (value: unknown, status = 200) =>
  Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: async () => value,
  } as Response);

function createWrapper(client: QueryClient) {
  return ({ children }: { children: React.ReactNode }) => (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 320, height: 640 },
          insets: { top: 0, right: 0, bottom: 0, left: 0 },
        }}
      >
        <ThemeProvider>
          <QueryClientProvider client={client}>
            <ToastProvider>{children}</ToastProvider>
          </QueryClientProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function installFinanceFetch(
  items = [
    transaction('1', 'SAIDA', '2026-12-20', 'Café', 12),
    transaction('2', 'ENTRADA', '2026-12-21', 'Freela', 300),
  ],
) {
  globalThis.fetch = jest.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (init?.method === 'POST') return response({ id: 'new', ...JSON.parse(String(init.body)) });
    if (init?.method === 'PUT') return response({ id: '1', ...JSON.parse(String(init.body)) });
    if (init?.method === 'DELETE') return response(undefined, 204);
    if (url.endsWith('/financeiro/saldo')) return response({ saldo: 100 });
    if (url.includes('/financeiro/resumo'))
      return response({
        mes: url.includes('2026-11') ? '2026-11' : '2026-12',
        entradas: 300,
        saidas: 12,
        saldo: 288,
        quantidade: items.length,
      });
    if (url.includes('/financeiro/transacoes')) return response(items);
    return response({});
  }) as jest.Mock;
}

beforeEach(() => {
  jest.useFakeTimers({
    doNotFake: [
      'nextTick',
      'setImmediate',
      'queueMicrotask',
      'setTimeout',
      'clearTimeout',
      'setInterval',
      'clearInterval',
    ],
    now: new Date(2026, 11, 12, 15, 0, 0),
  });
  jest.clearAllMocks();
  mockParams = {};
  installFinanceFetch();
});

afterEach(() => {
  testClients.forEach((client) => client.clear());
  testClients.length = 0;
  jest.useRealTimers();
});

test('Mostra saldo total, resumo do mês com + e − e a lista agrupada por data, dia mais recente primeiro', async () => {
  const client = createClient();
  const view = await render(<FinanceScreen />, { wrapper: createWrapper(client) });
  await waitFor(() => expect(view.getByText('Saldo total')).toBeTruthy());
  expect(view.getByText('R$ 100,00')).toBeTruthy();
  expect(view.getAllByText(/^[+] R\$\s*300,00$/)).toHaveLength(2);
  expect(view.getAllByText('− R$ 12,00')).toHaveLength(2);
  expect(view.getByText('seg, 21 dez')).toBeTruthy();
  expect(view.getByText('dom, 20 dez')).toBeTruthy();
  expect(view.getByText('Freela')).toBeTruthy();
  expect(within(view.getByText('Entradas').parent!).getByText(/^[+] R\$\s*300,00$/)).toBeTruthy();
  expect(
    within(view.getByText('Freela').parent!.parent!).getByText(/^[+] R\$\s*300,00$/),
  ).toBeTruthy();
  expect(view.getByText('Café')).toBeTruthy();
});

test('Tocar Mês anterior refaz resumo e transações com ?mes=2026-11; Próximo mês fica desabilitado no mês atual', async () => {
  const client = createClient();
  const view = await render(<FinanceScreen />, { wrapper: createWrapper(client) });
  await waitFor(() => expect(view.getByText('Saldo total')).toBeTruthy());
  expect(view.getByRole('button', { name: /Próximo mês/ }).props.accessibilityState.disabled).toBe(
    true,
  );
  await fireEvent.press(view.getByRole('button', { name: 'Mês anterior' }));
  await waitFor(() =>
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/financeiro/resumo?mes=2026-11'),
      expect.anything(),
    ),
  );
  expect(globalThis.fetch).toHaveBeenCalledWith(
    expect.stringContaining('/financeiro/transacoes?mes=2026-11'),
    expect.anything(),
  );
});

test('Mostra Nenhum lançamento em dezembro de 2026 e Lançar agora chama push com lancamentoNovo', async () => {
  installFinanceFetch([]);
  const client = createClient();
  const view = await render(<FinanceScreen />, { wrapper: createWrapper(client) });
  await waitFor(() => expect(view.getByText('Nenhum lançamento em dezembro de 2026')).toBeTruthy());
  await fireEvent.press(view.getByText('Lançar agora'));
  expect(mockPush).toHaveBeenCalledWith(lancamentoNovo({ tipo: 'SAIDA' }));
});

test('Erro mostra ErrorCard com Tentar de novo e refaz o fetch', async () => {
  const fetchMock = jest
    .fn()
    .mockRejectedValueOnce(new Error('offline'))
    .mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/financeiro/saldo')) return response({ saldo: 0 });
      if (url.includes('/financeiro/resumo'))
        return response({ mes: '2026-12', entradas: 0, saidas: 0, saldo: 0, quantidade: 0 });
      return response([]);
    });
  globalThis.fetch = fetchMock;
  const client = createClient();
  const view = await render(<FinanceScreen />, { wrapper: createWrapper(client) });
  await waitFor(() => expect(view.getAllByText('Tentar de novo').length).toBeGreaterThan(0));
  await fireEvent.press(view.getAllByText('Tentar de novo')[0]);
  await waitFor(() => expect(fetchMock.mock.calls.length).toBeGreaterThan(3));
});

test('Tocar um lançamento faz push com id e mes', async () => {
  const client = createClient();
  const view = await render(<FinanceScreen />, { wrapper: createWrapper(client) });
  await waitFor(() => expect(view.getByText('Freela')).toBeTruthy());
  await fireEvent.press(view.getByText('Freela'));
  expect(mockPush).toHaveBeenCalledWith('/lancamento/novo?id=2&mes=2026-12');
});

test('Novo: digitar 1234 mostra 12,34 e Salvar faz POST de saída com descrição e hoje', async () => {
  const client = createClient();
  const view = await render(<NovoLancamento />, { wrapper: createWrapper(client) });
  await fireEvent.changeText(view.getByLabelText('Valor'), '1234');
  await fireEvent.changeText(view.getByLabelText('Descrição'), 'Mercado');
  expect(view.getByLabelText('Valor').props.value).toBe('12,34');
  await fireEvent.press(view.getByText('Salvar'));
  await waitFor(() =>
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/financeiro/transacoes'),
      expect.objectContaining({ method: 'POST' }),
    ),
  );
  expect(JSON.parse(String((globalThis.fetch as jest.Mock).mock.calls.at(-1)?.[1]?.body))).toEqual({
    tipo: 'SAIDA',
    valor: 12.34,
    descricao: 'Mercado',
    data: todayLocalDate(),
  });
});

test('Entrada mostra prefixo + R$ e faz POST com tipo ENTRADA', async () => {
  const client = createClient();
  const view = await render(<NovoLancamento />, { wrapper: createWrapper(client) });
  await fireEvent.press(view.getByText('Entrada'));
  expect(view.getByText('+ R$')).toBeTruthy();
  await fireEvent.changeText(view.getByLabelText('Valor'), '1234');
  await fireEvent.changeText(view.getByLabelText('Descrição'), 'Pagamento');
  await fireEvent.press(view.getByText('Salvar'));
  await waitFor(() =>
    expect(
      JSON.parse(String((globalThis.fetch as jest.Mock).mock.calls.at(-1)?.[1]?.body)).tipo,
    ).toBe('ENTRADA'),
  );
});

test('Salvar com valor zero e descrição vazia mostra os dois erros e não chama fetch', async () => {
  const client = createClient();
  const view = await render(<NovoLancamento />, { wrapper: createWrapper(client) });
  await fireEvent.press(view.getByText('Salvar'));
  expect(view.getByText('Informe um valor maior que zero.')).toBeTruthy();
  expect(view.getByText('Informe uma descrição')).toBeTruthy();
  expect(globalThis.fetch).not.toHaveBeenCalled();
});

test('Edição com transação no cache preenche campos, faz PUT e ao mudar mês invalida os dois meses', async () => {
  const client = createClient();
  client.setQueryData(queryKeys.transacoes('2026-12'), [
    transaction('1', 'SAIDA', '2026-12-12', 'Conta', 12.34),
  ]);
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  mockParams = { id: '1', mes: '2026-12' };
  const view = await render(<NovoLancamento />, { wrapper: createWrapper(client) });
  await waitFor(() => expect(view.getByLabelText('Descrição').props.value).toBe('Conta'));
  expect(view.getByLabelText('Valor').props.value).toBe('12,34');
  await fireEvent.press(view.getByText(/Hoje/));
  await fireEvent.press(view.getByTestId('time-picker'));
  await fireEvent.changeText(view.getByLabelText('Descrição'), 'Conta atualizada');
  await fireEvent.press(view.getByText('Salvar'));
  await waitFor(() =>
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/financeiro/transacoes/1'),
      expect.objectContaining({ method: 'PUT' }),
    ),
  );
  expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.saldo });
  expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.resumoFinanceiro('2026-12') });
  expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.transacoes('2026-12') });
  expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.resumoFinanceiro('2020-01') });
  expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.transacoes('2020-01') });
  expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.feed });
});

test('Edição sem cache busca ?mes= do parâmetro e id inexistente mostra Lançamento não encontrado', async () => {
  mockParams = { id: 'missing', mes: '2026-11' };
  const client = createClient();
  const view = await render(<NovoLancamento />, { wrapper: createWrapper(client) });
  await waitFor(() => expect(view.getByText('Lançamento não encontrado')).toBeTruthy());
  expect(globalThis.fetch).toHaveBeenCalledWith(
    expect.stringContaining('/financeiro/transacoes?mes=2026-11'),
    expect.anything(),
  );
});

test('Excluir abre a confirmação e só depois faz DELETE', async () => {
  const client = createClient();
  client.setQueryData(queryKeys.transacoes('2026-12'), [
    transaction('1', 'SAIDA', '2026-12-12', 'Conta', 12.34),
  ]);
  mockParams = { id: '1', mes: '2026-12' };
  const view = await render(<NovoLancamento />, { wrapper: createWrapper(client) });
  await waitFor(() => expect(view.getByText('Excluir')).toBeTruthy());
  await fireEvent.press(view.getByText('Excluir'));
  expect(globalThis.fetch).not.toHaveBeenCalledWith(
    expect.stringContaining('/financeiro/transacoes/1'),
    expect.objectContaining({ method: 'DELETE' }),
  );
  const deleteButtons = view.getAllByText('Excluir');
  await fireEvent.press(deleteButtons.at(-1)!);
  await waitFor(() =>
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/financeiro/transacoes/1'),
      expect.objectContaining({ method: 'DELETE' }),
    ),
  );
});

test('400 mostra detail no alerta dentro do Sheet e campos.descricao no campo', async () => {
  globalThis.fetch = jest.fn((input: RequestInfo | URL, init?: RequestInit) => {
    if (init?.method === 'POST')
      return response(
        { detail: 'Descrição inválida', campos: { descricao: 'Descrição recusada' } },
        400,
      );
    return response({});
  }) as jest.Mock;
  const client = createClient();
  const view = await render(<NovoLancamento />, { wrapper: createWrapper(client) });
  await fireEvent.changeText(view.getByLabelText('Valor'), '1234');
  await fireEvent.changeText(view.getByLabelText('Descrição'), 'x');
  await fireEvent.press(view.getByText('Salvar'));
  await waitFor(() => expect(view.getByText('Descrição inválida')).toBeTruthy());
  expect(view.getByText('Descrição recusada')).toBeTruthy();
});

test('Criar invalida saldo, resumo, transações do mês e feed', async () => {
  const client = createClient();
  const clientInvalidate = jest.spyOn(client, 'invalidateQueries');
  const view = await render(<NovoLancamento />, { wrapper: createWrapper(client) });
  await fireEvent.changeText(view.getByLabelText('Valor'), '1234');
  await fireEvent.changeText(view.getByLabelText('Descrição'), 'Teste');
  await fireEvent.press(view.getByText('Salvar'));
  await waitFor(() =>
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/financeiro/transacoes'),
      expect.objectContaining({ method: 'POST' }),
    ),
  );
  await waitFor(() => expect(clientInvalidate).toHaveBeenCalledWith({ queryKey: queryKeys.saldo }));
  expect(clientInvalidate).toHaveBeenCalledWith({
    queryKey: queryKeys.resumoFinanceiro(todayLocalDate().slice(0, 7)),
  });
  expect(clientInvalidate).toHaveBeenCalledWith({
    queryKey: queryKeys.transacoes(todayLocalDate().slice(0, 7)),
  });
  expect(clientInvalidate).toHaveBeenCalledWith({ queryKey: queryKeys.feed });
});
