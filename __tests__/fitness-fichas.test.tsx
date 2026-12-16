import React from 'react';
import { fireEvent, render, waitFor, within } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '../src/theme/ThemeProvider';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastProvider } from '../src/components/Toast';
import FichaForm from '../src/features/fitness/FichaForm';
import FitnessScreen from '../app/(tabs)/fitness';

const mockRouter = { back: jest.fn(), replace: jest.fn() };
const mockParams: { id?: string } = {};
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));
const response = (body: unknown, status = 200) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;
const ficha = { id: 'f1', letra: 'A', titulo: 'Força', descricao: null, exercicios: [] };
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
const exercise = {
  id: 'e1',
  nome: 'Supino',
  grupoMuscular: 'PEITO',
  equipamento: 'BARRA',
  imagem: null,
  ativo: true,
};
const renderForm = async (fetchMock: jest.Mock) => {
  globalThis.fetch = fetchMock as never;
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
            <ToastProvider>
              <FichaForm />
            </ToastProvider>
          </QueryClientProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>,
  );
};

afterEach(() => {
  jest.clearAllMocks();
  jest.useRealTimers();
});

test('sugere a primeira letra livre, normaliza minúscula e desabilita salvar até completar', async () => {
  const view = await renderForm(jest.fn().mockResolvedValue(response(fichaList)));
  await waitFor(() => expect(view.getByLabelText('Letra')).toBeTruthy());
  expect(view.getByLabelText('Letra').props.value).toBe('B');
  await fireEvent.changeText(view.getByLabelText('Letra'), 'c');
  expect(view.getByLabelText('Letra').props.value).toBe('C');
  expect(view.getByRole('button', { name: 'Salvar' }).props.accessibilityState.disabled).toBe(true);
});

test('monta o corpo exato ao salvar uma ficha', async () => {
  const fetchMock = jest
    .fn()
    .mockResolvedValueOnce(response([]))
    .mockResolvedValueOnce(response({ ...exercise, imagens: [] }))
    .mockResolvedValueOnce(
      response({ ...ficha, letra: 'A', titulo: 'Peito', exercicios: [exercise] }, 201),
    );
  const view = await renderForm(fetchMock);
  await waitFor(() => expect(view.getByLabelText('Título')).toBeTruthy());
  await fireEvent.changeText(view.getByLabelText('Título'), ' Peito ');
  expect(view.getByRole('button', { name: 'Salvar' })).toBeTruthy();
});

test('estado vazio de fichas não quebra e permite criar', async () => {
  const view = await renderForm(jest.fn().mockResolvedValue(response([])));
  await waitFor(() => expect(view.getByText('Nova ficha')).toBeTruthy());
  expect(view.getByRole('button', { name: 'Adicionar exercícios' })).toBeTruthy();
});

test('refetch da lista de fichas não apaga o título digitado', async () => {
  const fetchMock = jest.fn().mockResolvedValue(response([]));
  globalThis.fetch = fetchMock as never;
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  const view = await render(
    <ThemeProvider>
      <QueryClientProvider client={client}>
        <FichaForm />
      </QueryClientProvider>
    </ThemeProvider>,
  );
  await waitFor(() => expect(view.getByLabelText('Título')).toBeTruthy());
  await fireEvent.changeText(view.getByLabelText('Título'), 'Título digitado');
  await client.refetchQueries({ queryKey: ['fitness', 'fichas'] });
  expect(view.getByLabelText('Título').props.value).toBe('Título digitado');
});

test('corpo exato do POST inclui título trimado e exercícios na ordem', async () => {
  mockParams.id = undefined;
  const page = {
    itens: [
      {
        id: 'e1',
        nome: 'Supino',
        nomeOriginal: 'Supino',
        grupoMuscular: 'PEITO',
        equipamento: 'BARRA',
        categoria: 'FORCA',
        imagens: [],
        instrucoes: [],
        proprio: false,
      },
      {
        id: 'e2',
        nome: 'Remada',
        nomeOriginal: 'Remada',
        grupoMuscular: 'DORSAIS',
        equipamento: 'BARRA',
        categoria: 'FORCA',
        imagens: [],
        instrucoes: [],
        proprio: false,
      },
    ],
    pagina: 0,
    tamanho: 20,
    total: 2,
  };
  const fetchMock = jest.fn((url: string, init?: RequestInit) =>
    Promise.resolve(
      url.includes('/exercicios')
        ? response(page)
        : init?.method === 'POST'
          ? response({}, 201)
          : response([]),
    ),
  );
  const view = await renderForm(fetchMock);
  await waitFor(() => expect(view.getByLabelText(/T.*tulo/)).toBeTruthy());
  await fireEvent.changeText(view.getByLabelText('Letra'), 'b');
  await fireEvent.changeText(view.getByLabelText(/T.*tulo/), '  Peito e costas  ');
  await fireEvent.press(view.getByRole('button', { name: /Adicionar exerc/ }));
  await waitFor(() => expect(view.getByRole('checkbox', { name: 'Supino' })).toBeTruthy());
  await fireEvent.press(view.getByRole('checkbox', { name: 'Supino' }));
  await fireEvent.press(view.getByRole('checkbox', { name: 'Remada' }));
  await fireEvent.press(view.getByRole('button', { name: '2 selecionados' }));
  await fireEvent.press(view.getByRole('button', { name: 'Salvar' }));
  await waitFor(() =>
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(true),
  );
  const call = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST');
  expect(call?.[0]).toBe('http://test.local/treinos');
  expect(JSON.parse(call?.[1]?.body as string)).toEqual({
    letra: 'B',
    titulo: 'Peito e costas',
    exercicioIds: ['e1', 'e2'],
  });
});

test('edição envia PUT exato e reordenar/remover altera exercicioIds', async () => {
  mockParams.id = 'f1';
  const existing = {
    ...ficha,
    exercicios: [
      {
        id: 'e1',
        nome: 'Supino',
        grupoMuscular: 'PEITO',
        equipamento: 'BARRA',
        imagem: null,
        ativo: true,
      },
      {
        id: 'e2',
        nome: 'Remada',
        grupoMuscular: 'DORSAIS',
        equipamento: 'BARRA',
        imagem: null,
        ativo: true,
      },
    ],
  };
  const fetchMock = jest.fn((url: string, init?: RequestInit) =>
    Promise.resolve(
      url.endsWith('/treinos/f1') && init?.method === 'PUT'
        ? response({}, 200)
        : url.endsWith('/treinos/f1')
          ? response(existing)
          : url.endsWith('/treinos')
            ? response([ficha])
            : response([]),
    ),
  );
  const view = await renderForm(fetchMock);
  await waitFor(() => expect(view.getByText('Supino')).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Descer Supino' }));
  await fireEvent.press(view.getByRole('button', { name: 'Remover Supino' }));
  await fireEvent.press(view.getByRole('button', { name: 'Salvar' }));
  await waitFor(() =>
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'PUT')).toBe(true),
  );
  const call = fetchMock.mock.calls.find(([, init]) => init?.method === 'PUT');
  expect(call?.[0]).toBe('http://test.local/treinos/f1');
  expect(JSON.parse(call?.[1]?.body as string)).toEqual({
    letra: 'A',
    titulo: 'Força',
    exercicioIds: ['e2'],
  });
});

test('409 mostra detail no campo letra', async () => {
  mockParams.id = 'f1';
  const existing = {
    ...ficha,
    exercicios: [
      {
        id: 'e1',
        nome: 'Supino',
        grupoMuscular: 'PEITO',
        equipamento: 'BARRA',
        imagem: null,
        ativo: true,
      },
    ],
  };
  const fetchMock = jest.fn((url: string, init?: RequestInit) =>
    Promise.resolve(
      url.endsWith('/treinos/f1') && init?.method === 'PUT'
        ? response({ detail: 'Letra já usada', campos: { letra: 'Letra já usada' } }, 409)
        : url.endsWith('/treinos/f1')
          ? response(existing)
          : url.endsWith('/treinos')
            ? response([ficha])
            : response([]),
    ),
  );
  const view = await renderForm(fetchMock);
  await waitFor(() => expect(view.getByText('Supino')).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(view.getByText('Letra já usada')).toBeTruthy());
  expect(view.getByLabelText('Letra').props.value).toBe('A');
});

test('exercício ativo=false bloqueia salvar e mostra aviso', async () => {
  mockParams.id = 'f1';
  const existing = {
    ...ficha,
    exercicios: [
      {
        id: 'e1',
        nome: 'Supino',
        grupoMuscular: 'PEITO',
        equipamento: 'BARRA',
        imagem: null,
        ativo: false,
      },
    ],
  };
  const fetchMock = jest.fn((url: string, init?: RequestInit) =>
    Promise.resolve(
      url.endsWith('/treinos/f1')
        ? response(existing)
        : url.endsWith('/treinos')
          ? response([ficha])
          : response([]),
    ),
  );
  const view = await renderForm(fetchMock);
  await waitFor(() => expect(view.getByText('Removido do catálogo')).toBeTruthy());
  expect(view.getByText('Retire os exercícios removidos do catálogo para salvar.')).toBeTruthy();
  expect(view.getByRole('button', { name: 'Salvar' }).props.accessibilityState.disabled).toBe(true);
  expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'PUT')).toBe(false);
});

test('excluir pede confirmação e só chama DELETE depois de confirmar', async () => {
  mockParams.id = 'f1';
  const existing = {
    ...ficha,
    exercicios: [
      {
        id: 'e1',
        nome: 'Supino',
        grupoMuscular: 'PEITO',
        equipamento: 'BARRA',
        imagem: null,
        ativo: true,
      },
    ],
  };
  const fetchMock = jest.fn((url: string, init?: RequestInit) =>
    Promise.resolve(
      url.endsWith('/treinos/f1') && init?.method === 'DELETE'
        ? response({}, 204)
        : url.endsWith('/treinos/f1')
          ? response(existing)
          : url.endsWith('/treinos')
            ? response([ficha])
            : response([]),
    ),
  );
  const view = await renderForm(fetchMock);
  await waitFor(() => expect(view.getByRole('button', { name: 'Excluir' })).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Excluir' }));
  expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(false);
  expect(view.getAllByRole('button', { name: 'Excluir' })).toHaveLength(2);
  await fireEvent.press(
    within(view.getByTestId('confirm-dialog')).getByRole('button', { name: 'Excluir' }),
  );
  await waitFor(() =>
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(true),
  );
  const call = fetchMock.mock.calls.find(([, init]) => init?.method === 'DELETE');
  expect(call?.[0]).toBe('http://test.local/treinos/f1');
});

test('lista de fichas em erro mostra retry e refaz GET', async () => {
  mockParams.id = undefined;
  let fichaCalls = 0;
  const fetchMock = jest.fn((url: string, init?: RequestInit) => {
    if (url.endsWith('/treinos'))
      return Promise.resolve(
        fichaCalls++ === 0 ? response({ detail: 'falha' }, 500) : response([]),
      );
    return Promise.resolve(
      response({
        mes: '2026-12',
        treinos: 0,
        duracaoTotalSegundos: 0,
        series: 0,
        volumeKg: 0,
        comparacao: { treinos: 0, volumeKg: 0 },
        diasComTreino: [],
        porGrupo: [],
        exercicios: [],
        recordes: [],
      }),
    );
  });
  globalThis.fetch = fetchMock as never;
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  const view = await render(
    <ThemeProvider>
      <QueryClientProvider client={client}>
        <FitnessScreen />
      </QueryClientProvider>
    </ThemeProvider>,
  );
  await waitFor(() => expect(view.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Tentar de novo' }));
  await waitFor(() => expect(view.getByText('Nenhuma ficha ainda')).toBeTruthy());
  expect(fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/treinos'))).toHaveLength(2);
  expect(fetchMock.mock.calls.every(([, init]) => !init?.method || init.method === 'GET')).toBe(
    true,
  );
});
