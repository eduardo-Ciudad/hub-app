import React from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '../src/theme/ThemeProvider';
import { Button, Text } from '../src/components';
import { ToastProvider } from '../src/components/Toast';
import {
  calculateActiveSeconds,
  clearActiveSession,
  getFinishedSession,
  useActiveSession,
} from '../src/features/sessoes/activeSession';
import {
  enqueueSession,
  getQueue,
  startSyncQueue,
  syncPending,
} from '../src/features/sessoes/syncQueue';
import type { SessaoRequest } from '../src/api/types';
import { queryClient as appQueryClient } from '../src/api/queryClient';
import NovaSessao from '../app/sessao/nova';
import Cronometro from '../app/sessao/cronometro';
import SalvarSessao from '../app/sessao/salvar';
import { ActiveSessionBanner } from '../src/features/sessoes/ActiveSessionBanner';

const mockRouter = { back: jest.fn(), dismissAll: jest.fn(), push: jest.fn(), replace: jest.fn() };
let mockParams: Record<string, string> = {};

jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));

const activeKey = '@hub/active-session';
const finishedKey = '@hub/finished-session';

function response(status: number, body: unknown = {}) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

function Wrapper({ children, client }: { children: React.ReactNode; client?: QueryClient }) {
  const queryClient = client ?? new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 320, height: 640 },
          insets: { top: 0, right: 0, bottom: 0, left: 0 },
        }}
      >
        <ThemeProvider>
          <QueryClientProvider client={queryClient}>
            <ToastProvider>{children}</ToastProvider>
          </QueryClientProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

async function renderApp(element: React.ReactElement, client?: QueryClient) {
  return await render(<Wrapper client={client}>{element}</Wrapper>);
}

async function resetState() {
  await AsyncStorage.clear();
  await clearActiveSession();
  mockParams = {};
  mockRouter.back.mockClear();
  mockRouter.dismissAll.mockClear();
  mockRouter.push.mockClear();
  mockRouter.replace.mockClear();
  jest.clearAllMocks();
}

async function startFromNova(tipo: 'CORRIDA' | 'ACADEMIA' = 'CORRIDA') {
  const view = await renderApp(<NovaSessao />);
  if (!view.queryByText('Iniciar')) view.debug();
  await waitFor(() => expect(view.getByText('Iniciar')).toBeTruthy());
  if (tipo === 'ACADEMIA') await fireEvent.press(view.getByText('Academia'));
  await fireEvent.press(view.getByText('Iniciar'));
  expect(await AsyncStorage.getItem(activeKey)).not.toBeNull();
  return view;
}

async function startFromCronometro(tipo: 'CORRIDA' | 'ACADEMIA') {
  const nova = await startFromNova(tipo);
  await nova.unmount();
  mockParams = {};
  const view = await renderApp(<Cronometro />);
  await waitFor(() => expect(view.getByText('00:00:00')).toBeTruthy());
  return view;
}

async function prepareFinished(tipo: 'CORRIDA' | 'ACADEMIA') {
  const cronometro = await startFromCronometro(tipo);
  await act(async () => jest.advanceTimersByTime(60 * 60 * 1000));
  await fireEvent.press(cronometro.getByLabelText('Finalizar'));
  await cronometro.unmount();
  return renderApp(<SalvarSessao />);
}

function HookProbe({ name }: { name: string }) {
  const active = useActiveSession();
  return (
    <>
      <Text>{`${name}:${active.session?.status ?? 'none'}:${active.activeSeconds}`}</Text>
      <Button label={`${name} iniciar`} onPress={() => void active.start({ tipo: 'CORRIDA' })} />
    </>
  );
}

beforeEach(async () => {
  jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
  jest.setSystemTime(new Date('2026-12-01T08:00:00.000Z'));
  globalThis.fetch = jest.fn(async () => response(201)) as jest.Mock;
  await resetState();
});

afterEach(async () => {
  await clearActiveSession();
  jest.useRealTimers();
});

test('calculateActiveSeconds desconta pausas abertas e fechadas', () => {
  const session = {
    id: '1',
    tipo: 'CORRIDA' as const,
    inicio: '2026-12-01T08:00:00.000Z',
    status: 'running' as const,
    pausas: [
      { inicio: '2026-12-01T08:10:00.000Z', fim: '2026-12-01T08:15:00.000Z' },
      { inicio: '2026-12-01T08:30:00.000Z' },
    ],
  };
  expect(calculateActiveSeconds(session, Date.parse('2026-12-01T08:40:00.000Z'))).toBe(1500);
});

test('sessao persiste no AsyncStorage e e recuperada num novo mount', async () => {
  jest.setSystemTime(new Date('2026-12-01T08:00:00.000Z'));
  const first = await startFromNova('CORRIDA');
  await first.unmount();
  const cronometro = await renderApp(<Cronometro />);
  expect(cronometro.getByText('00:00:00')).toBeTruthy();
  expect(await AsyncStorage.getItem(activeKey)).toContain('CORRIDA');
});

test('cronometro sem sessao nao cria sessao a partir de params.tipo', async () => {
  mockParams = { tipo: 'CORRIDA' };
  const view = await renderApp(<Cronometro />);
  await Promise.resolve();
  await Promise.resolve();
  expect(view.queryByText('00:00:00')).toBeNull();
  expect(await AsyncStorage.getItem(activeKey)).toBeNull();
});

test('pausa automaticamente aos 12 h e finish grava no maximo 43200', async () => {
  jest.setSystemTime(new Date('2026-12-01T08:00:00.000Z'));
  const view = await startFromCronometro('CORRIDA');
  await act(async () => jest.advanceTimersByTime(12 * 60 * 60 * 1000));
  await waitFor(() => expect(view.getByText('Pausado')).toBeTruthy());
  await fireEvent.press(view.getByLabelText('Finalizar'));
  expect((await getFinishedSession())?.duracaoSegundos).toBe(43200);
});

test('estado compartilhado reflete pausa no banner montado junto', async () => {
  const activeView = await startFromCronometro('CORRIDA');
  await activeView.unmount();
  const view = await renderApp(
    <>
      <Cronometro />
      <ActiveSessionBanner />
    </>,
  );
  await fireEvent.press(view.getByLabelText('Pausar'));
  expect(view.getByText(/pausada/)).toBeTruthy();
});

test('nova filtra Estudo e iniciar navega para o cronometro', async () => {
  mockParams = { modulo: 'ESTUDO' };
  const view = await renderApp(<NovaSessao />);
  await waitFor(() => expect(view.getAllByText('Estudo').length).toBeGreaterThan(0));
  expect(view.queryByText('Corrida')).toBeNull();
  await fireEvent.press(view.getByLabelText('Iniciar'));
  expect(mockRouter.replace).toHaveBeenCalledWith(expect.stringContaining('/sessao/cronometro'));
  expect(mockRouter.replace).toHaveBeenCalledWith(expect.stringContaining('tipo=ESTUDO'));
});

test('nova com sessao ativa redireciona direto', async () => {
  const first = await startFromNova('ACADEMIA');
  await first.unmount();
  mockRouter.replace.mockClear();
  await renderApp(<NovaSessao />);
  await waitFor(() =>
    expect(mockRouter.replace).toHaveBeenCalledWith(expect.stringContaining('/sessao/cronometro')),
  );
});

test('cronometro avanca, pausa, retoma e mostra captions', async () => {
  const view = await startFromCronometro('CORRIDA');
  await act(async () => jest.advanceTimersByTime(2000));
  expect(view.getByText('00:00:02')).toBeTruthy();
  expect(view.getByText(/sem pausas/)).toBeTruthy();
  await fireEvent.press(view.getByLabelText('Pausar'));
  await waitFor(() => expect(view.getByText(/pausado há/)).toBeTruthy());
  await fireEvent.press(view.getByLabelText('Retomar'));
  expect(view.getByLabelText('Pausar')).toBeTruthy();
});

test('cronometro mostra alerta das 11 h 30', async () => {
  const view = await startFromCronometro('CORRIDA');
  await act(async () => jest.advanceTimersByTime(11.5 * 60 * 60 * 1000));
  expect(view.getByText(/Faltam 30 minutos/)).toBeTruthy();
});

test('cronometro pede confirmacao ao descartar e limpa', async () => {
  const view = await startFromCronometro('CORRIDA');
  await fireEvent.press(view.getByLabelText('Descartar'));
  expect(view.getByText(/tempo registrado/i)).toBeTruthy();
  const buttons = view.getAllByLabelText('Descartar');
  await fireEvent.press(buttons[buttons.length - 1]);
  await waitFor(async () => expect(await AsyncStorage.getItem(activeKey)).toBeNull());
  expect(mockRouter.dismissAll).toHaveBeenCalled();
});

test('salvar envia payload completo e distancia apenas para corrida', async () => {
  let view = await prepareFinished('CORRIDA');
  expect(view.getByText('Tempo ativo 01:00:00')).toBeTruthy();
  await fireEvent.changeText(view.getByLabelText(/Dist/), '5,5');
  await fireEvent.press(view.getByLabelText('Salvar'));
  await waitFor(() => expect(globalThis.fetch).toHaveBeenCalled());
  const corridaCall = (globalThis.fetch as jest.Mock).mock.calls.at(-1);
  expect(JSON.parse(corridaCall[1].body)).toMatchObject({
    duracaoSegundos: 3600,
    distanciaKm: 5.5,
  });
  await clearActiveSession();
  globalThis.fetch = jest.fn(async () => response(201)) as jest.Mock;
  view = await prepareFinished('ACADEMIA');
  expect(view.queryByLabelText(/Dist/)).toBeNull();
  await fireEvent.press(view.getByLabelText('Salvar'));
  const academiaCall = (globalThis.fetch as jest.Mock).mock.calls.at(-1);
  expect(JSON.parse(academiaCall[1].body).distanciaKm).toBeNull();
});

test('salvar bloqueia distancia invalida sem chamar fetch', async () => {
  const view = await prepareFinished('CORRIDA');
  await fireEvent.changeText(view.getByLabelText(/Dist/), '301');
  await fireEvent.press(view.getByLabelText('Salvar'));
  expect(view.getByText(/300 km/)).toBeTruthy();
  expect(globalThis.fetch).not.toHaveBeenCalled();
});

test('salvar aceita 201 e 200, limpa sessao e invalida queries', async () => {
  const invalidate = jest.spyOn(appQueryClient, 'invalidateQueries');
  let view = await prepareFinished('ACADEMIA');
  globalThis.fetch = jest.fn(async () => response(201)) as jest.Mock;
  await fireEvent.press(view.getByLabelText('Salvar'));
  await waitFor(async () => expect(await AsyncStorage.getItem(finishedKey)).toBeNull());
  expect(invalidate).toHaveBeenCalled();
  await clearActiveSession();
  globalThis.fetch = jest.fn(async () => response(200)) as jest.Mock;
  view = await prepareFinished('ACADEMIA');
  await fireEvent.press(view.getByLabelText('Salvar'));
  await waitFor(() => expect(mockRouter.dismissAll).toHaveBeenCalled());
});

test('salvar com 400 mantem a tela e mostra detail', async () => {
  const view = await prepareFinished('ACADEMIA');
  globalThis.fetch = jest.fn(async () =>
    response(400, { detail: 'DuraÃ§Ã£o invÃ¡lida' }),
  ) as jest.Mock;
  await fireEvent.press(view.getByLabelText('Salvar'));
  await waitFor(() => expect(view.getByRole('alert')).toBeTruthy());
  expect(view.getByText('DuraÃ§Ã£o invÃ¡lida')).toBeTruthy();
  expect(await AsyncStorage.getItem(finishedKey)).not.toBeNull();
});

test('salvar com erro de rede enfileira, limpa e mostra Toast', async () => {
  const view = await prepareFinished('ACADEMIA');
  globalThis.fetch = jest.fn(async () =>
    Promise.reject(new TypeError('Network request failed')),
  ) as jest.Mock;
  await fireEvent.press(view.getByLabelText('Salvar'));
  await waitFor(async () => expect((await getQueue()).length).toBe(1));
  expect(await AsyncStorage.getItem(finishedKey)).toBeNull();
  expect(view.getByText(/Salva no aparelho/)).toBeTruthy();
});

test('fila sincroniza no AppState active, trata 2xx, 400, rede e ids duplicados', async () => {
  const session: SessaoRequest & { id: string } = {
    id: 'session-1',
    compromissoId: null,
    tipo: 'CORRIDA',
    modulo: 'FITNESS',
    titulo: null,
    inicio: '2026-12-01T08:00:00.000Z',
    fim: '2026-12-01T09:00:00.000Z',
    duracaoSegundos: 3600,
    distanciaKm: 5,
    observacao: null,
  };
  await enqueueSession(session);
  await enqueueSession(session);
  expect(await getQueue()).toHaveLength(1);
  const listener = jest.fn();
  const appStateSpy = jest.spyOn(AppState, 'addEventListener').mockImplementation((_, callback) => {
    listener.mockImplementation(callback);
    return { remove: jest.fn() } as never;
  });
  globalThis.fetch = jest.fn(async () => response(201)) as jest.Mock;
  const stop = startSyncQueue();
  await act(async () => listener('active'));
  await syncPending();
  expect(await getQueue()).toHaveLength(0);
  stop();
  await enqueueSession(session);
  globalThis.fetch = jest.fn(async () => response(400, { detail: 'invalida' })) as jest.Mock;
  const onError = jest.fn();
  await syncPending(onError);
  expect(await getQueue()).toHaveLength(0);
  expect(onError).toHaveBeenCalled();
  await enqueueSession(session);
  globalThis.fetch = jest.fn(async () => Promise.reject(new TypeError('offline'))) as jest.Mock;
  await syncPending();
  expect(await getQueue()).toHaveLength(1);
  appStateSpy.mockRestore();
});

test('banner aparece, navega e some depois de salvar', async () => {
  const cronometro = await startFromCronometro('CORRIDA');
  await fireEvent.press(cronometro.getByLabelText('Finalizar'));
  await cronometro.unmount();
  globalThis.fetch = jest.fn(async () => response(201)) as jest.Mock;
  const view = await renderApp(
    <>
      <ActiveSessionBanner />
      <SalvarSessao />
    </>,
  );
  await fireEvent.press(view.getByLabelText('Abrir cronômetro'));
  expect(mockRouter.push).toHaveBeenCalled();
  await fireEvent.press(view.getByLabelText('Salvar'));
  await waitFor(() => expect(view.queryByLabelText('Abrir cronômetro')).toBeNull());
});
