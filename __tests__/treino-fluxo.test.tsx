import { buildWorkoutPayload } from '../src/features/fitness/treinoUtils';
import { buildWorkoutExercises } from '../src/features/fitness/treinoEmAndamento';

import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ThemeProvider } from '../src/theme/ThemeProvider';
import { ToastProvider } from '../src/components/Toast';
import HojeScreen from '../src/features/hoje/HojeScreen';
import TreinoAndamento from '../app/treino/andamento';
import TreinoResumo from '../app/treino/resumo';
import {
  clearWorkout,
  getSnapshot,
  startWorkout,
  updateWorkout,
} from '../src/features/fitness/treinoEmAndamento';
import { getWorkoutQueue, WORKOUT_QUEUE_KEY } from '../src/features/fitness/treinoSyncQueue';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearActiveSession, startActiveSession } from '../src/features/sessoes/activeSession';

const mockRouter = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => ({}),
}));
jest.mock('../src/auth/AuthProvider', () => ({
  useAuth: () => ({ user: { id: 'u1', nome: 'Eduardo', email: 'e@x.test' }, signOut: jest.fn() }),
}));

const api = (body: unknown, status = 200) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;
const feed = {
  saudacao: 'Boa tarde',
  nome: 'Eduardo',
  data: '2026-12-16',
  diaDaSemana: 'WEDNESDAY',
  progresso: { concluidos: 0, total: 0 },
  compromissos: [],
  refeicoes: [],
  atividadeDoDia: { sessoes: 0, minutosFitness: 0, minutosEstudo: 0 },
  financeiro: { saldo: 0, entradasDoMes: 0, saidasDoMes: 0 },
};
const ficha = {
  id: 'f1',
  letra: 'A',
  titulo: 'Força',
  descricao: null,
  quantidadeExercicios: 1,
  gruposMusculares: ['PEITO'],
};
const exercise = {
  id: 'e1',
  nome: 'Supino',
  grupoMuscular: 'PEITO' as const,
  equipamento: 'BARRA' as const,
  imagem: null,
  imagens: [],
  ativo: true,
};
const wrap = (ui: React.ReactNode) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(
    <GestureHandlerRootView>
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 320, height: 640 },
          insets: { top: 0, right: 0, bottom: 0, left: 0 },
        }}
      >
        <ThemeProvider>
          <QueryClientProvider client={client}>
            <ToastProvider>{ui}</ToastProvider>
          </QueryClientProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>,
  );
};
const workoutInput = (
  exercicios = [
    {
      id: 'e1',
      nome: 'Supino',
      grupoMuscular: 'PEITO' as const,
      imagem: null,
      series: [{ repeticoes: '10', cargaKg: '20,5', feita: false }],
    },
  ],
) => ({ titulo: 'Treino', exercicios });

beforeEach(async () => {
  jest.clearAllMocks();
  await clearWorkout();
  await clearActiveSession();
  await AsyncStorage.removeItem(WORKOUT_QUEUE_KEY);
});
afterEach(async () => {
  await clearWorkout();
  await clearActiveSession();
});

test('constrói resumo somente com séries feitas e converte vírgula', () => {
  const treino = {
    id: 't1',
    titulo: 'A',
    inicio: '2026-12-16T10:00:00Z',
    status: 'running' as const,
    pausas: [],
    exercicios: [
      {
        id: 'e1',
        nome: 'Supino',
        grupoMuscular: 'PEITO' as const,
        imagem: null,
        series: [
          { repeticoes: '10', cargaKg: '20,5', feita: true },
          { repeticoes: '8', cargaKg: '20', feita: false },
        ],
      },
    ],
  };
  const result = buildWorkoutPayload(treino, '2026-12-16T11:00:00Z', '');
  expect(result.body?.exercicios).toEqual([
    { exercicioId: 'e1', series: [{ repeticoes: 10, cargaKg: 20.5 }] },
  ]);
  expect(result.body?.duracaoSegundos).toBe(3600);
});

test('pré-preenche exercícios da ficha e inicia treino livre vazio', () => {
  expect(
    buildWorkoutExercises([{ id: 'e1', nome: 'Supino', grupoMuscular: 'PEITO', imagem: null }])[0]
      .series,
  ).toHaveLength(3);
});

test('Home abre escolha com treino livre e fichas do GET /treinos', async () => {
  const fetchMock = jest.fn((url: string) =>
    Promise.resolve(url.endsWith('/feed') ? api(feed) : api([ficha])),
  );
  globalThis.fetch = fetchMock as never;
  const view = await wrap(<HojeScreen />);
  await waitFor(() => expect(view.getByRole('button', { name: 'Iniciar treino' })).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Iniciar treino' }));
  await waitFor(() => expect(view.getByRole('button', { name: 'Treino livre' })).toBeTruthy());
  expect(view.getByText(/A .* Força/)).toBeTruthy();
  expect(fetchMock).toHaveBeenCalledWith(
    'http://test.local/treinos',
    expect.objectContaining({ method: 'GET' }),
  );
});

test('Home busca último treino, pré-preenche store e navega', async () => {
  const ultimo = {
    exercicios: [
      {
        id: 'e1',
        nome: 'Supino',
        grupoMuscular: 'PEITO',
        imagem: null,
        series: [{ repeticoes: 8, cargaKg: 30 }],
      },
    ],
  };
  const fetchMock = jest.fn((url: string) =>
    Promise.resolve(
      url.endsWith('/feed') ? api(feed) : url.endsWith('/treinos') ? api([ficha]) : api(ultimo),
    ),
  );
  globalThis.fetch = fetchMock as never;
  const view = await wrap(<HojeScreen />);
  await waitFor(() => expect(view.getByRole('button', { name: 'Iniciar treino' })).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Iniciar treino' }));
  await waitFor(() => expect(view.getByRole('button', { name: /A .* Força/ })).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: /A .* Força/ }));
  await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith('/treino/andamento'));
  const last = fetchMock.mock.calls.find((call) => String(call[0]).endsWith('/treinos/f1/ultimo'));
  expect((last as unknown as [string, RequestInit])[1].method).toBe('GET');
  expect(getSnapshot().treino?.exercicios[0].series[0]).toEqual({
    repeticoes: 8,
    cargaKg: 30,
    feita: false,
  });
});

test('Home inicia treino livre vazio e continua treino em andamento', async () => {
  globalThis.fetch = jest.fn((url: string) =>
    Promise.resolve(url.endsWith('/feed') ? api(feed) : api([])),
  ) as never;
  const view = await wrap(<HojeScreen />);
  await waitFor(() => expect(view.getByRole('button', { name: 'Iniciar treino' })).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Iniciar treino' }));
  await fireEvent.press(view.getByRole('button', { name: 'Treino livre' }));
  await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith('/treino/andamento'));
  expect(getSnapshot().treino?.exercicios).toEqual([]);
  mockRouter.push.mockClear();
  const continued = await wrap(<HojeScreen />);
  await waitFor(() =>
    expect(continued.getByRole('button', { name: 'Continuar treino' })).toBeTruthy(),
  );
  await fireEvent.press(continued.getByRole('button', { name: 'Continuar treino' }));
  expect(mockRouter.push).toHaveBeenCalledWith('/treino/andamento');
});

test('falha no último treino mostra Toast e não navega', async () => {
  const fetchMock = jest.fn((url: string) =>
    Promise.resolve(
      url.endsWith('/feed')
        ? api(feed)
        : url.endsWith('/treinos')
          ? api([ficha])
          : api({ detail: 'Falha no último' }, 500),
    ),
  );
  globalThis.fetch = fetchMock as never;
  const view = await wrap(<HojeScreen />);
  await waitFor(() => expect(view.getByRole('button', { name: 'Iniciar treino' })).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Iniciar treino' }));
  await waitFor(() => expect(view.getByRole('button', { name: /A .* Força/ })).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: /A .* Força/ }));
  await waitFor(() => expect(view.getByText('Falha no último')).toBeTruthy());
  expect(mockRouter.push).not.toHaveBeenCalled();
});

test('andamento marca série, adiciona/remova série e bloqueia finalizar vazio', async () => {
  await startWorkout(workoutInput());
  const view = await wrap(<TreinoAndamento />);
  await waitFor(() => expect(view.getByRole('checkbox', { name: /Marcar s/ })).toBeTruthy());
  await fireEvent.press(view.getByRole('checkbox', { name: /Marcar s/ }));
  expect(view.getByRole('checkbox', { name: /Marcar s/ }).props.accessibilityState.checked).toBe(
    true,
  );
  await fireEvent.press(view.getByRole('button', { name: /Adicionar s/ }));
  expect(view.getAllByRole('checkbox', { name: /Marcar s/ })).toHaveLength(2);
  await fireEvent.press(view.getAllByRole('button', { name: /Remover série/ })[1]);
  expect(view.getAllByRole('checkbox', { name: /Marcar s/ })).toHaveLength(1);
  await clearWorkout();
  await startWorkout(workoutInput());
  const empty = await wrap(<TreinoAndamento />);
  await fireEvent.press(empty.getByRole('button', { name: 'Finalizar' }));
  expect(empty.getByText('Marque pelo menos uma série feita antes de finalizar.')).toBeTruthy();
});

test('andamento adiciona exercício pelo seletor sem duplicar e remove exercício', async () => {
  await startWorkout(workoutInput());
  globalThis.fetch = jest
    .fn()
    .mockResolvedValue(api({ itens: [exercise], pagina: 0, tamanho: 20, total: 1 })) as never;
  const view = await wrap(<TreinoAndamento />);
  await waitFor(() => expect(view.getByText('Supino')).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Adicionar exercício' }));
  await waitFor(() => expect(view.getByRole('checkbox', { name: 'Supino' })).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: '1 selecionados' }));
  expect(view.getAllByText('Supino')).toHaveLength(1);
  await fireEvent.press(view.getByRole('button', { name: 'Remover Supino' }));
  expect(view.queryByText('Supino')).toBeNull();
});

test('resumo envia somente séries feitas e trata a fila offline', async () => {
  await startWorkout(workoutInput());
  await updateWorkout((current) => ({
    ...current,
    exercicios: current.exercicios.map((e) => ({
      ...e,
      series: [
        { ...e.series[0], feita: true },
        { repeticoes: '8', cargaKg: '10', feita: false },
      ],
    })),
  }));
  const fetchMock = jest.fn().mockResolvedValue(api({ id: 's1' }, 201));
  globalThis.fetch = fetchMock as never;
  const view = await wrap(<TreinoResumo />);
  await waitFor(() => expect(view.getByRole('button', { name: 'Salvar treino' })).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Salvar treino' }));
  await waitFor(() =>
    expect(mockRouter.replace).toHaveBeenCalledWith(expect.stringMatching(/^\/treino\//)),
  );
  expect(fetchMock.mock.calls[0][0]).toBe('http://test.local/treinos/sessoes');
  expect(fetchMock.mock.calls[0][1].method).toBe('POST');
  expect(JSON.parse(fetchMock.mock.calls[0][1].body).exercicios[0].series).toEqual([
    { repeticoes: 10, cargaKg: 20.5 },
  ]);
  expect(getSnapshot().treino).toBeNull();
});

test('resumo offline enfileira, informa e limpa o treino da store', async () => {
  await startWorkout(workoutInput());
  await updateWorkout((current) => ({
    ...current,
    exercicios: current.exercicios.map((exercise) => ({
      ...exercise,
      series: [{ ...exercise.series[0], feita: true }],
    })),
  }));
  globalThis.fetch = jest.fn().mockRejectedValue(new TypeError('offline')) as never;
  const view = await wrap(<TreinoResumo />);
  await fireEvent.press(view.getByRole('button', { name: 'Salvar treino' }));
  await waitFor(() => expect(view.getByText(/salvo no aparelho/)).toBeTruthy());
  expect(await getWorkoutQueue()).toHaveLength(1);
  expect(getSnapshot().treino).toBeNull();
  expect(mockRouter.dismissAll).toHaveBeenCalled();
});

test('sessão de cronômetro bloqueia ficha e treino livre sem navegar', async () => {
  await startActiveSession({ tipo: 'ACADEMIA' });
  globalThis.fetch = jest.fn((url: string) =>
    Promise.resolve(url.endsWith('/feed') ? api(feed) : api([ficha])),
  ) as never;
  const view = await wrap(<HojeScreen />);
  await waitFor(() => expect(view.getByRole('button', { name: 'Iniciar treino' })).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Iniciar treino' }));
  await waitFor(() => expect(view.getByRole('button', { name: /A .* Força/ })).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: /A .* Força/ }));
  await waitFor(() =>
    expect(view.getByText('Finalize o cronômetro atual antes de iniciar um treino.')).toBeTruthy(),
  );
  await fireEvent.press(view.getByRole('button', { name: 'Treino livre' }));
  expect(view.getByText('Finalize o cronômetro atual antes de iniciar um treino.')).toBeTruthy();
  expect(mockRouter.push).not.toHaveBeenCalled();
});
