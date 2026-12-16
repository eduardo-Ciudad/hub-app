import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { chartPoints, chartSegments } from '../src/features/fitness/evolution';
import { MonthSwitcher } from '../src/components/MonthSwitcher';
import { ThemeProvider } from '../src/theme/ThemeProvider';
import { addMonths, currentMonth } from '../src/lib/dates';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ToastProvider } from '../src/components/Toast';
import FitnessScreen from '../app/(tabs)/fitness';
import ExerciseEvolutionScreen from '../app/exercicio/[id]/evolucao';

const mockRouter = { push: jest.fn(), back: jest.fn(), replace: jest.fn() };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => ({ id: 'e1' }),
}));
const response = (body: unknown, status = 200) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;
const resumo = (overrides: Record<string, unknown> = {}) => ({
  mes: currentMonth(),
  treinos: 1,
  duracaoTotalSegundos: 3600,
  series: 3,
  volumeKg: 120,
  comparacao: { treinos: 1, volumeKg: -2 },
  diasComTreino: [`${currentMonth()}-05`],
  porGrupo: [{ grupoMuscular: 'PEITO', series: 2, volumeKg: 120 }],
  exercicios: [
    {
      id: 'e1',
      nome: 'Supino',
      grupoMuscular: 'PEITO',
      imagem: null,
      vezes: 1,
      cargaMaximaKg: 60,
      forcaEstimadaKg: 70,
      variacaoForcaKg: 2,
      recorde: true,
    },
  ],
  recordes: [{ id: 'e1', nome: 'Supino', forcaEstimadaKg: 70, anteriorKg: 65 }],
  ...overrides,
});
const fichaList = [
  {
    id: 'f1',
    letra: 'A',
    titulo: 'Força',
    descricao: null,
    quantidadeExercicios: 1,
    gruposMusculares: ['PEITO'],
  },
];
const renderScreen = async (ui: React.ReactNode) => {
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

test('chartPoints coloca os círculos sobre o path e ignora null', () => {
  const values = [10, null, 20, 15];
  const points = chartPoints(values, 100, 50);
  const paths = chartSegments(values, 100, 50);
  expect(points).toHaveLength(3);
  expect(points.map((point) => point.y)).toEqual([50, 0, 25]);
  expect(paths.join(' ')).toContain(`M ${points[0].x} ${points[0].y}`);
  expect(paths.join(' ')).toContain(`M ${points[1].x} ${points[1].y}`);
  expect(paths.join(' ')).toContain(`L ${points[2].x} ${points[2].y}`);
});

test('o seletor de mês começa no mês atual e não avança', async () => {
  const view = await render(
    <ThemeProvider>
      <MonthSwitcher month={currentMonth()} onChange={jest.fn()} />
    </ThemeProvider>,
  );
  const next = view.getByRole('button', { name: 'Próximo mês, indisponível' });
  expect(next.props.accessibilityState.disabled).toBe(true);
});

test('aba Fitness carrega resumo com mês atual, troca mês e exibe evolução', async () => {
  const fetchMock = jest.fn((url: string) =>
    Promise.resolve(url.includes('/resumo?mes=') ? response(resumo()) : response([])),
  );
  globalThis.fetch = fetchMock as never;
  const view = await renderScreen(<FitnessScreen />);
  await fireEvent.press(view.getByRole('tab', { name: 'Evolução' }));
  await waitFor(() => expect(view.getByText('Volume')).toBeTruthy());
  expect(
    fetchMock.mock.calls.some(([url]) =>
      String(url).includes(`/treinos/resumo?mes=${currentMonth()}`),
    ),
  ).toBe(true);
  expect(view.getByLabelText('Volume: 120 kg')).toBeTruthy();
  expect(view.getByText('↓ 2')).toBeTruthy();
  expect(view.getByText('↑ 2 kg')).toBeTruthy();
  expect(view.getByText('Recordes do mês')).toBeTruthy();
  expect(view.getByText('Peito')).toBeTruthy();
  expect(view.getByLabelText(`${currentMonth()}-05, dia com treino`)).toBeTruthy();
});

test('resumo refaz a consulta ao voltar um mês e bloqueia avanço no mês atual', async () => {
  const fetchMock = jest.fn((url: string) =>
    Promise.resolve(response(url.includes('/resumo?') ? resumo() : [])),
  );
  globalThis.fetch = fetchMock as never;
  const view = await renderScreen(<FitnessScreen />);
  await fireEvent.press(view.getByRole('tab', { name: 'Evolução' }));
  await waitFor(() => expect(view.getByRole('button', { name: 'Mês anterior' })).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Mês anterior' }));
  await waitFor(() =>
    expect(
      fetchMock.mock.calls.some(([url]) =>
        String(url).includes(`mes=${addMonths(currentMonth(), -1)}`),
      ),
    ).toBe(true),
  );
  await waitFor(() => expect(view.getByText('Volume')).toBeTruthy());
  await waitFor(() => expect(view.getByRole('button', { name: 'Próximo mês' })).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Próximo mês' }));
  await waitFor(() =>
    expect(view.getByRole('button', { name: /Próximo mês, indisponível/ })).toBeTruthy(),
  );
  expect(
    view.getByRole('button', { name: 'Próximo mês, indisponível' }).props.accessibilityState
      .disabled,
  ).toBe(true);
});

test('variação zero não mostra seta', async () => {
  globalThis.fetch = jest.fn((url: string) =>
    Promise.resolve(
      response(
        url.includes('/resumo?')
          ? resumo({ comparacao: { treinos: 0, volumeKg: 0 }, exercicios: [] })
          : [],
      ),
    ),
  ) as never;
  const view = await renderScreen(<FitnessScreen />);
  await fireEvent.press(view.getByRole('tab', { name: 'Evolução' }));
  await waitFor(() => expect(view.getByLabelText('Volume: 120 kg')).toBeTruthy());
  expect(view.queryByText('↑ 0')).toBeNull();
  expect(view.queryByText('↓ 0')).toBeNull();
});

test('resumo vazio mostra estado vazio e abre escolha de treino', async () => {
  const fetchMock = jest.fn((url: string) =>
    Promise.resolve(
      response(url.includes('/resumo?') ? resumo({ treinos: 0, porGrupo: [], recordes: [] }) : []),
    ),
  );
  globalThis.fetch = fetchMock as never;
  const view = await renderScreen(<FitnessScreen />);
  await fireEvent.press(view.getByRole('tab', { name: 'Evolução' }));
  await waitFor(() => expect(view.getByText('Nenhum treino neste mês')).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Iniciar treino' }));
  expect(view.getByText('Treino livre')).toBeTruthy();
});

test('iniciar ficha pela Evolução com /ultimo falhando mostra Toast e não navega', async () => {
  const fetchMock = jest.fn((url: string) => {
    if (url.includes('/resumo?'))
      return Promise.resolve(response(resumo({ treinos: 0, porGrupo: [], recordes: [] })));
    if (url.endsWith('/treinos')) return Promise.resolve(response(fichaList));
    return Promise.reject(new TypeError('offline'));
  });
  globalThis.fetch = fetchMock as never;
  mockRouter.push.mockClear();
  const view = await renderScreen(<FitnessScreen />);
  await fireEvent.press(view.getByRole('tab', { name: 'Evolução' }));
  await waitFor(() => expect(view.getByText('Nenhum treino neste mês')).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Iniciar treino' }));
  await waitFor(() => expect(view.getByRole('button', { name: /A .* Força/ })).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: /A .* Força/ }));
  await waitFor(() =>
    expect(view.getByText(/Não (deu para atualizar|foi possível conectar)/)).toBeTruthy(),
  );
  expect(mockRouter.push).not.toHaveBeenCalled();
});

test('volume por grupo traduz rótulos e dimensiona o maior grupo em 100%', async () => {
  const fetchMock = jest.fn((url: string) =>
    Promise.resolve(
      response(
        url.includes('/resumo?')
          ? resumo({
              porGrupo: [
                { grupoMuscular: 'PEITO', series: 2, volumeKg: 120 },
                { grupoMuscular: 'COSTAS', series: 1, volumeKg: 60 },
              ],
            })
          : [],
      ),
    ),
  );
  globalThis.fetch = fetchMock as never;
  const view = await renderScreen(<FitnessScreen />);
  await fireEvent.press(view.getByRole('tab', { name: 'Evolução' }));
  await waitFor(() => expect(view.getByLabelText('Peito: 100%')).toBeTruthy());
  expect(view.getByLabelText('COSTAS: 50%')).toBeTruthy();
});

test('evolução do exercício refaz query para 3 e 12 meses e desenha pontos não nulos', async () => {
  const fetchMock = jest.fn().mockResolvedValue(
    response({
      id: 'e1',
      nome: 'Supino',
      grupoMuscular: 'PEITO',
      meses: [
        { mes: '2026-01', vezes: 1, cargaMaximaKg: 10, forcaEstimadaKg: 12, volumeKg: 20 },
        { mes: '2026-02', vezes: 0, cargaMaximaKg: null, forcaEstimadaKg: null, volumeKg: 0 },
        { mes: '2026-03', vezes: 2, cargaMaximaKg: 20, forcaEstimadaKg: 24, volumeKg: 40 },
      ],
    }),
  );
  globalThis.fetch = fetchMock as never;
  const view = await renderScreen(<ExerciseEvolutionScreen />);
  await waitFor(() => expect(view.getByText('Supino')).toBeTruthy());
  expect(fetchMock.mock.calls[0][0]).toContain('meses=6');
  await fireEvent.press(view.getByRole('tab', { name: '3 meses' }));
  await waitFor(() =>
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('meses=3'))).toBe(true),
  );
  await fireEvent.press(view.getByRole('tab', { name: '12 meses' }));
  await waitFor(() =>
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('meses=12'))).toBe(true),
  );
  await waitFor(() => expect(view.getByText('Supino')).toBeTruthy());
  expect(view.getByLabelText(/Força estimada/)).toBeTruthy();
});
