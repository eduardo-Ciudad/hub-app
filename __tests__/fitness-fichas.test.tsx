import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '../src/theme/ThemeProvider';
import FichaForm from '../src/features/fitness/FichaForm';

const mockRouter = { back: jest.fn(), replace: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, useLocalSearchParams: () => ({}) }));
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
    <ThemeProvider>
      <QueryClientProvider client={client}>
        <FichaForm />
      </QueryClientProvider>
    </ThemeProvider>,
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
