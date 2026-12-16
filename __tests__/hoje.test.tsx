import React from 'react';
import { AppState } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ThemeProvider } from '../src/theme/ThemeProvider';
import { ToastProvider } from '../src/components/Toast';
import HojeScreen from '../src/features/hoje/HojeScreen';
import { todayLocalDate } from '../src/lib/dates';

const mockRouter = { push: jest.fn() };
const mockSignOut = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('../src/auth/AuthProvider', () => ({
  useAuth: () => ({
    user: { id: 'u1', nome: 'Eduardo Silva', email: 'eduardo@example.com' },
    signOut: mockSignOut,
  }),
}));

const response = (body: unknown, status = 200) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: jest.fn(async () => body),
  }) as unknown as Response;
const feed = (overrides: Record<string, unknown> = {}) => ({
  saudacao: 'Boa tarde',
  nome: 'Eduardo Silva',
  data: '2026-12-12',
  diaDaSemana: 'SATURDAY',
  progresso: { concluidos: 2, total: 8 },
  compromissos: [
    { id: 'morning', titulo: 'Treino', categoria: 'FITNESS', horario: '08:00', concluido: false },
    { id: 'afternoon', titulo: 'Ler', categoria: 'ESTUDO', horario: '13:00', concluido: false },
    { id: 'night', titulo: 'Remédio', categoria: 'LEMBRETE', horario: '20:00', concluido: false },
    { id: 'none', titulo: 'Outro', categoria: 'OUTRO', horario: null, concluido: false },
  ],
  refeicoes: [{ id: 'meal', nome: 'Café', horario: '09:00', comeu: false }],
  atividadeDoDia: { sessoes: 3, minutosFitness: 24, minutosEstudo: 17 },
  financeiro: { saldo: 120, entradasDoMes: 500, saidasDoMes: 80 },
  ...overrides,
});

async function renderHoje(data = feed(), fetchImpl?: jest.Mock) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  globalThis.fetch = (fetchImpl ??
    jest.fn(async (url: string, init?: RequestInit) => {
      if (init?.method === 'PUT' || init?.method === 'DELETE') return response({}, 204);
      return response(data);
    })) as unknown as typeof fetch;
  return render(
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 320, height: 640 },
          insets: { top: 0, right: 0, bottom: 0, left: 0 },
        }}
      >
        <ThemeProvider>
          <QueryClientProvider client={client}>
            <ToastProvider>
              <HojeScreen />
            </ToastProvider>
          </QueryClientProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>,
  );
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
});

afterEach(() => {
  jest.useRealTimers();
});

test('mostra saudação, data longa, progresso tabular e ProgressBar', async () => {
  const view = await renderHoje();
  await waitFor(() => expect(view.getByText('Boa tarde, Eduardo')).toBeTruthy());
  expect(view.getByText('Sábado, 12 de dezembro')).toBeTruthy();
  expect(view.getByText('2 de 8')).toBeTruthy();
  expect(view.getByRole('progressbar')).toBeTruthy();
});

test('agrupa Manhã, Tarde, Noite e Sem horário sem grupos vazios', async () => {
  const view = await renderHoje(
    feed({ compromissos: [feed().compromissos[0], feed().compromissos[3]] }),
  );
  await waitFor(() => expect(view.getByText('Manhã')).toBeTruthy());
  expect(view.getByText('Sem horário')).toBeTruthy();
  expect(view.queryByText('Tarde')).toBeNull();
  expect(view.queryByText('Noite')).toBeNull();
});

test('mostra meta com rótulos de categoria em português', async () => {
  const view = await renderHoje();
  await waitFor(() => expect(view.getByText('08:00 · Fitness')).toBeTruthy());
  expect(view.getByText('13:00 · Estudo')).toBeTruthy();
  expect(view.getByText('20:00 · Lembrete')).toBeTruthy();
  expect(view.getAllByText('Outro').length).toBeGreaterThan(0);
});

test('usa check em lembrete, Iniciar em fitness/estudo e feito em concluídos', async () => {
  const data = feed({
    compromissos: [
      feed().compromissos[0],
      feed().compromissos[1],
      { ...feed().compromissos[2], concluido: true },
    ],
  });
  const view = await renderHoje(data);
  await waitFor(() => expect(view.getByText('Remédio')).toBeTruthy());
  expect(view.getAllByLabelText('Marcar como feito').length).toBeGreaterThan(0);
  expect(view.getAllByText('Iniciar').length).toBe(2);
  expect(view.getAllByLabelText('Feito. Tocar para desmarcar').length).toBeGreaterThan(0);
});

test('Iniciar fitness e estudo navega para a URL de sessão nova correta', async () => {
  const view = await renderHoje();
  await waitFor(() => expect(view.getAllByText('Iniciar').length).toBe(2));
  await fireEvent.press(view.getAllByText('Iniciar')[0]);
  await fireEvent.press(view.getAllByText('Iniciar')[1]);
  expect(mockRouter.push).toHaveBeenCalledWith(
    '/sessao/nova?modulo=FITNESS&compromissoId=morning&titulo=Treino',
  );
  expect(mockRouter.push).toHaveBeenCalledWith(
    '/sessao/nova?modulo=ESTUDO&compromissoId=afternoon&titulo=Ler',
  );
});

test('marcar compromisso faz PUT otimista, sobe o progresso e oferece Desfazer com DELETE', async () => {
  let resolvePut!: (value: Response) => void;
  const putPending = new Promise<Response>((resolve) => {
    resolvePut = resolve;
  });
  const marked = feed({
    progresso: { concluidos: 3, total: 8 },
    compromissos: feed().compromissos.map((item) =>
      item.id === 'night' ? { ...item, concluido: true } : item,
    ),
  });
  const fetchMock = jest
    .fn()
    .mockResolvedValueOnce(response(feed()))
    .mockReturnValueOnce(putPending)
    .mockResolvedValue(response(marked));
  const view = await renderHoje(feed(), fetchMock);
  await waitFor(() => expect(view.getByText('Remédio')).toBeTruthy());
  fireEvent.press(view.getAllByLabelText('Marcar como feito')[0]);
  await waitFor(() => expect(view.getByText('3 de 8')).toBeTruthy());
  expect(fetchMock.mock.calls[1][1]?.method).toBe('PUT');
  resolvePut(response({}, 204));
  await waitFor(() => expect(view.getByText('Desfazer')).toBeTruthy());
  fireEvent.press(view.getByText('Desfazer'));
  await waitFor(() =>
    expect(fetchMock.mock.calls.some((call) => call[1]?.method === 'DELETE')).toBe(true),
  );
});

test('falha ao marcar reverte item e progresso e mostra Toast de erro', async () => {
  const fetchMock = jest
    .fn()
    .mockResolvedValueOnce(response(feed()))
    .mockResolvedValueOnce(response({ detail: 'Falha ao marcar' }, 500))
    .mockResolvedValue(response(feed()));
  const view = await renderHoje(feed(), fetchMock);
  await waitFor(() => expect(view.getByText('Remédio')).toBeTruthy());
  await fireEvent.press(view.getAllByLabelText('Marcar como feito')[0]);
  await waitFor(() => expect(view.getByText('Falha ao marcar')).toBeTruthy());
  expect(view.getByText('2 de 8')).toBeTruthy();
});

test('segurar um card FITNESS marca o compromisso como feito', async () => {
  const fetchMock = jest
    .fn()
    .mockResolvedValueOnce(response(feed()))
    .mockReturnValueOnce(new Promise<Response>(() => undefined))
    .mockResolvedValue(response(feed()));
  const view = await renderHoje(feed(), fetchMock);
  await waitFor(() => expect(view.getByText('Treino')).toBeTruthy());
  fireEvent(view.getByText('Treino'), 'onLongPress');
  await waitFor(() => expect(view.getByText('3 de 8')).toBeTruthy());
  expect(fetchMock.mock.calls[1][1]?.method).toBe('PUT');
});

test('refeição alterna com PUT e DELETE mantendo o estado otimista', async () => {
  const pending = new Promise<Response>(() => undefined);
  const fetchMock = jest
    .fn()
    .mockImplementation((_: string, init?: RequestInit) =>
      init?.method === 'GET' || !init?.method ? Promise.resolve(response(feed())) : pending,
    );
  const view = await renderHoje(feed(), fetchMock);
  await waitFor(() => expect(view.getByText('Café')).toBeTruthy());
  fireEvent.press(view.getAllByLabelText('Marcar como feito').at(-1)!);
  await waitFor(() =>
    expect(fetchMock.mock.calls.some((call) => call[1]?.method === 'PUT')).toBe(true),
  );
  fireEvent.press(view.getAllByLabelText('Feito. Tocar para desmarcar').at(-1)!);
  await waitFor(() =>
    expect(fetchMock.mock.calls.some((call) => call[1]?.method === 'DELETE')).toBe(true),
  );
});

test('financeiro mostra valores formatados com sinais e navega para a aba', async () => {
  const view = await renderHoje();
  await waitFor(() => expect(view.getByText('R$ 120,00')).toBeTruthy());
  expect(view.getByText('+ R$ 500,00')).toBeTruthy();
  expect(view.getByText('− R$ 80,00')).toBeTruthy();
  await fireEvent.press(view.getByText('Saldo'));
  expect(mockRouter.push).toHaveBeenCalledWith('/(tabs)/financeiro');
});

test('Sheet Novo apresenta as quatro opções de criação', async () => {
  const view = await renderHoje();
  await waitFor(() => expect(view.getByRole('button', { name: 'Novo' })).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Novo' }));
  expect(view.getByRole('button', { name: 'Compromisso' })).toBeTruthy();
  expect(view.getByRole('button', { name: 'Lançamento' })).toBeTruthy();
  expect(view.getByRole('button', { name: 'Sessão de treino' })).toBeTruthy();
  expect(view.getByRole('button', { name: 'Sessão de estudo' })).toBeTruthy();
});

test('Sheet Novo usa as quatro rotas corretas', async () => {
  const view = await renderHoje();
  await waitFor(() => expect(view.getByRole('button', { name: 'Novo' })).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Novo' }));
  await fireEvent.press(view.getByRole('button', { name: 'Compromisso' }));
  await fireEvent.press(view.getByRole('button', { name: 'Lançamento' }));
  await fireEvent.press(view.getByRole('button', { name: 'Sessão de treino' }));
  await fireEvent.press(view.getByRole('button', { name: 'Sessão de estudo' }));
  expect(mockRouter.push).toHaveBeenCalledWith('/compromisso/novo');
  expect(mockRouter.push).toHaveBeenCalledWith('/lancamento/novo');
  expect(mockRouter.push).toHaveBeenCalledWith('/sessao/nova?modulo=FITNESS');
  expect(mockRouter.push).toHaveBeenCalledWith('/sessao/nova?modulo=ESTUDO');
});

test('Perfil mostra nome, e-mail e chama logout em Sair', async () => {
  const view = await renderHoje();
  await waitFor(() => expect(view.getByLabelText('Perfil')).toBeTruthy());
  await fireEvent.press(view.getByLabelText('Perfil'));
  expect(view.getByText('Eduardo Silva')).toBeTruthy();
  expect(view.getByText('eduardo@example.com')).toBeTruthy();
  await fireEvent.press(view.getByRole('button', { name: 'Sair' }));
  expect(mockSignOut).toHaveBeenCalled();
});

test('vazio mostra Nada marcado para hoje e abre a Rotina', async () => {
  const view = await renderHoje(feed({ compromissos: [], refeicoes: [] }));
  await waitFor(() => expect(view.getByText('Nada marcado para hoje')).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Abrir a Rotina' }));
  expect(mockRouter.push).toHaveBeenCalledWith('/(tabs)/rotina');
});

test('erro mostra Tentar de novo e refaz o fetch', async () => {
  const fetchMock = jest
    .fn()
    .mockResolvedValueOnce(response({ detail: 'falha' }, 500))
    .mockResolvedValueOnce(response(feed()));
  const view = await renderHoje(feed(), fetchMock);
  await waitFor(() => expect(view.getByText('Não deu para carregar o seu dia')).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Tentar de novo' }));
  await waitFor(() => expect(view.getByText('Boa tarde, Eduardo')).toBeTruthy());
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

test('AppState active refaz o GET do feed', async () => {
  const fetchMock = jest.fn().mockResolvedValue(response(feed({ data: todayLocalDate() })));
  const view = await renderHoje(feed({ data: todayLocalDate() }), fetchMock);
  await waitFor(() => expect(view.getByText('Boa tarde, Eduardo')).toBeTruthy());
  const callsBeforeActive = fetchMock.mock.calls.length;
  const changeCall = (AppState.addEventListener as jest.Mock).mock.calls.find(
    ([event]) => event === 'change',
  );
  changeCall[1]('active');
  await waitFor(() => expect(fetchMock.mock.calls.length).toBeGreaterThan(callsBeforeActive));
});

test('refaz o GET quando o feed está em outro dia', async () => {
  const staleFetch = jest.fn().mockResolvedValue(response(feed({ data: '2026-12-11' })));
  const staleView = await renderHoje(feed({ data: '2026-12-11' }), staleFetch);
  await waitFor(() => expect(staleView.getByText('Boa tarde, Eduardo')).toBeTruthy());
  await waitFor(() => expect(staleFetch).toHaveBeenCalledTimes(2));
  expect(staleFetch.mock.calls[0][1]?.method).toBe('GET');
  expect(staleFetch.mock.calls[1][1]?.method).toBe('GET');
  staleView.unmount();
});

test('não refaz o GET quando o feed é de hoje', async () => {
  const currentFetch = jest.fn().mockResolvedValue(response(feed({ data: '2026-12-12' })));
  const currentView = await renderHoje(feed({ data: '2026-12-12' }), currentFetch);
  await waitFor(() => expect(currentView.getByText('Boa tarde, Eduardo')).toBeTruthy());
  expect(currentFetch).toHaveBeenCalledTimes(1);
  currentView.unmount();
});
