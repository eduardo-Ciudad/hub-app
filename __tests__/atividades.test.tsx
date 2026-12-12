import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '../src/theme/ThemeProvider';
import { ToastProvider } from '../src/components/Toast';
import ActivitiesScreen from '../app/(tabs)/atividades';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), dismissAll: jest.fn() };
let mockMode: 'normal' | 'empty' | 'error' = 'normal';

jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => ({}),
}));

const sessions = [
  {
    id: 'session-1',
    compromissoId: null,
    tipo: 'CORRIDA',
    modulo: 'FITNESS',
    titulo: 'Corrida',
    inicio: '2026-12-08T08:00:00.000Z',
    fim: '2026-12-08T09:30:00.000Z',
    duracaoSegundos: 5400,
    distanciaKm: 8.25,
    observacao: 'Treino leve',
  },
  {
    id: 'session-2',
    compromissoId: null,
    tipo: 'ESTUDO',
    modulo: 'ESTUDO',
    titulo: 'Leitura',
    inicio: '2026-12-07T19:00:00.000Z',
    fim: '2026-12-07T20:00:00.000Z',
    duracaoSegundos: 3600,
    distanciaKm: null,
    observacao: null,
  },
];

const summary = {
  mes: '2026-12',
  modulo: 'FITNESS',
  quantidade: 2,
  segundos: 9000,
  porTipo: [
    { tipo: 'CORRIDA', quantidade: 1, segundos: 5400, distanciaKm: 8.25 },
    { tipo: 'ESTUDO', quantidade: 1, segundos: 3600, distanciaKm: null },
  ],
};

function Wrapper({ children }: { children: React.ReactNode }) {
  const client = React.useMemo(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
    [],
  );
  return (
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

function setFetch() {
  globalThis.fetch = jest.fn(async (url: RequestInfo, init?: RequestInit) => {
    if (mockMode === 'error') throw new Error('offline');
    const path = String(url);
    if (init?.method === 'PATCH' || init?.method === 'DELETE')
      return { ok: true, status: 200, json: async () => ({}) };
    if (path.includes('/sessoes/resumo')) {
      return {
        ok: true,
        status: 200,
        json: async () =>
          mockMode === 'empty' ? { ...summary, quantidade: 0, segundos: 0, porTipo: [] } : summary,
      };
    }
    return { ok: true, status: 200, json: async () => (mockMode === 'empty' ? [] : sessions) };
  }) as jest.Mock;
}

beforeEach(() => {
  jest.useRealTimers();
  mockMode = 'normal';
  mockRouter.push.mockClear();
  setFetch();
});

afterEach(() => jest.useRealTimers());

async function renderActivities() {
  const view = await render(
    <Wrapper>
      <ActivitiesScreen />
    </Wrapper>,
  );
  await waitFor(() => expect(view.getByText('Total em Dezembro de 2026')).toBeTruthy());
  return view;
}

test('atividades mostra resumo com formatDurationLong e colunas', async () => {
  const view = await renderActivities();
  expect(view.getByText('2 h 30 min')).toBeTruthy();
  expect(view.getByText(/1 sessão · 8,25 km/)).toBeTruthy();
  expect(view.getByText('Leitura')).toBeTruthy();
});

test('filtro Estudo refaz consultas com modulo=ESTUDO', async () => {
  const view = await renderActivities();
  await act(async () => fireEvent.press(view.getByRole('tab', { name: 'Estudo' })));
  await waitFor(() =>
    expect(
      (globalThis.fetch as jest.Mock).mock.calls.some(([url]) =>
        String(url).includes('modulo=ESTUDO'),
      ),
    ).toBe(true),
  );
});

test('mês anterior refaz consultas com mes=2026-11', async () => {
  const view = await renderActivities();
  await act(async () => fireEvent.press(view.getByLabelText(/anterior/i)));
  await waitFor(() =>
    expect(
      (globalThis.fetch as jest.Mock).mock.calls.some(([url]) =>
        String(url).includes('mes=2026-11'),
      ),
    ).toBe(true),
  );
});

test('lista agrupada mostra duração em texto e não dinheiro', async () => {
  const view = await renderActivities();
  expect(view.getByText('1 h 30')).toBeTruthy();
  expect(view.queryByText(/R\$/)).toBeNull();
});

test('edição faz PATCH e mostra erro no Sheet', async () => {
  const view = await renderActivities();
  const corrida = view.getAllByText('Corrida').at(-1);
  await act(async () => fireEvent.press(corrida!));
  await act(async () => fireEvent.changeText(view.getByLabelText('Título'), 'Corrida nova'));
  await act(async () => fireEvent.press(view.getByLabelText('Salvar alterações')));
  await waitFor(() =>
    expect(
      (globalThis.fetch as jest.Mock).mock.calls.some(([, init]) => init?.method === 'PATCH'),
    ).toBe(true),
  );
  mockMode = 'error';
  const item = view.getAllByText('Corrida').at(-1);
  const second = view;
  await act(async () => fireEvent.press(item!));
  await act(async () => fireEvent.press(second.getByLabelText('Salvar alterações')));
  await waitFor(() => expect(second.getByRole('alert')).toBeTruthy());
});

test('exclusão faz DELETE depois da confirmação', async () => {
  const view = await renderActivities();
  await act(async () => fireEvent.press(view.getAllByText('Corrida').at(-1)!));
  await act(async () => fireEvent.press(view.getByLabelText('Excluir')));
  const confirms = view.getAllByLabelText('Excluir');
  await act(async () => fireEvent.press(confirms[confirms.length - 1]));
  await waitFor(() =>
    expect(
      (globalThis.fetch as jest.Mock).mock.calls.some(([, init]) => init?.method === 'DELETE'),
    ).toBe(true),
  );
});

test('atividades mostra vazio com mês e erro com Tentar de novo', async () => {
  mockMode = 'empty';
  let view = await render(
    <Wrapper>
      <ActivitiesScreen />
    </Wrapper>,
  );
  await waitFor(() => expect(view.getByText('Nenhuma sessão em Dezembro de 2026')).toBeTruthy());
  mockMode = 'error';
  view.unmount();
  view = await render(
    <Wrapper>
      <ActivitiesScreen />
    </Wrapper>,
  );
  await waitFor(() => expect(view.getByText('Tentar de novo')).toBeTruthy());
});
