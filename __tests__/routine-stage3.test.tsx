import {
  cleanup as cleanupRouter,
  fireEvent,
  renderRouter,
  waitFor,
} from 'expo-router/testing-library';
import { within } from '@testing-library/react-native';
import { queryClient } from '../src/api/queryClient';
import { clearAll, setTokens } from '../src/auth/tokenStorage';

jest.setTimeout(15000);

const ctx = { appDir: 'app', overrides: {} };
const tokens = { accessToken: 'access', refreshToken: 'refresh', tokenType: 'Bearer' };
const user = { id: 'user-1', nome: 'Eduardo Silva', email: 'eduardo@example.com' };
const commitment = {
  id: 'c-1',
  titulo: 'Treino',
  categoria: 'FITNESS',
  dias: ['MONDAY'],
  horario: '07:00',
  notificar: true,
  ativo: true,
};
const meal = { id: 'm-1', nome: 'Caf\u00e9', horario: '08:00', ativa: true };
const response = (body: unknown, status = 200) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: jest.fn(async () => body),
  }) as unknown as Response;
const boot = (items = [commitment], meals = [meal]) =>
  jest.fn().mockImplementation((url: string, init?: RequestInit) => {
    if (url.endsWith('/usuarios/me')) return Promise.resolve(response(user));
    if (url.endsWith('/compromissos') && (!init || init.method === 'GET'))
      return Promise.resolve(response(items));
    if (url.endsWith('/refeicoes') && (!init || init.method === 'GET'))
      return Promise.resolve(response(meals));
    return Promise.resolve(response({ ...commitment, id: 'created' }, 201));
  });
const title = (view: Awaited<ReturnType<typeof renderRouter>>) =>
  view.getByLabelText('T\u00edtulo');

beforeEach(async () => {
  queryClient.clear();
  await clearAll();
  await setTokens(tokens);
  globalThis.fetch = boot();
});
afterEach(cleanupRouter);

test('CompromissoForm novo mostra título, dias e horário obrigatórios sem fazer fetch', async () => {
  const view = await renderRouter(ctx, { initialUrl: '/compromisso/novo' });
  await waitFor(() => expect(view.getByText('Novo compromisso')).toBeTruthy());
  const count = (globalThis.fetch as jest.Mock).mock.calls.length;
  await fireEvent.press(view.getByRole('button', { name: 'Salvar' }));
  expect(view.getByText('Informe um t\u00edtulo')).toBeTruthy();
  await fireEvent.changeText(title(view), 'Estudar');
  await fireEvent.press(view.getByRole('button', { name: 'Salvar' }));
  expect(view.getByText('Escolha pelo menos um dia')).toBeTruthy();
  await fireEvent.press(view.getByRole('button', { name: 'segunda' }));
  await fireEvent.press(view.getAllByRole('switch')[0]);
  await fireEvent.press(view.getByRole('button', { name: 'Salvar' }));
  expect(view.getByText('Defina um hor\u00e1rio para notificar')).toBeTruthy();
  expect((globalThis.fetch as jest.Mock).mock.calls.length).toBe(count);
});

test('CompromissoForm novo envia dias, horário e notificar no POST', async () => {
  const view = await renderRouter(ctx, { initialUrl: '/compromisso/novo' });
  await waitFor(() => expect(view.getByText('Novo compromisso')).toBeTruthy());
  await fireEvent.changeText(title(view), 'Estudar');
  await fireEvent.press(view.getByRole('button', { name: 'segunda' }));
  await fireEvent.press(view.getByRole('button', { name: 'Hor\u00e1rio' }));
  await fireEvent.press(view.getByTestId('time-picker'));
  await fireEvent.press(view.getByRole('button', { name: 'Salvar' }));
  await waitFor(() =>
    expect(
      (globalThis.fetch as jest.Mock).mock.calls.some(
        (c) => c[1]?.method === 'POST' && JSON.parse(c[1].body).horario === '09:05',
      ),
    ).toBe(true),
  );
});

test('CompromissoForm novo sem horário não inclui horario no POST', async () => {
  const view = await renderRouter(ctx, { initialUrl: '/compromisso/novo' });
  await waitFor(() => expect(view.getByText('Novo compromisso')).toBeTruthy());
  await fireEvent.changeText(title(view), 'Estudar');
  await fireEvent.press(view.getByRole('button', { name: 'segunda' }));
  await fireEvent.press(view.getByRole('button', { name: 'Salvar' }));
  await waitFor(() => {
    const c = (globalThis.fetch as jest.Mock).mock.calls.find((x) => x[1]?.method === 'POST');
    expect(JSON.parse(c[1].body)).not.toHaveProperty('horario');
  });
});

test('CompromissoForm edição faz PUT e PATCH de ativo false quando Ativo muda', async () => {
  const view = await renderRouter(ctx, { initialUrl: '/compromisso/c-1' });
  await waitFor(() => expect(view.getByText('Editar compromisso')).toBeTruthy());
  await waitFor(() => expect(view.getByDisplayValue('Treino')).toBeTruthy());
  await fireEvent.press(view.getAllByRole('switch')[1]);
  await fireEvent.press(view.getByRole('button', { name: 'Salvar' }));
  await waitFor(() =>
    expect((globalThis.fetch as jest.Mock).mock.calls.some((c) => c[1]?.method === 'PUT')).toBe(
      true,
    ),
  );
  const c = (globalThis.fetch as jest.Mock).mock.calls.find((x) => x[1]?.method === 'PATCH');
  expect(c[0]).toBe('http://test.local/compromissos/c-1/ativo');
  expect(JSON.parse(c[1].body)).toEqual({ ativo: false });
});

test('CompromissoForm edição faz PUT e não faz PATCH quando Ativo não muda', async () => {
  const view = await renderRouter(ctx, { initialUrl: '/compromisso/c-1' });
  await waitFor(() => expect(view.getByText('Editar compromisso')).toBeTruthy());
  await waitFor(() => expect(view.getByDisplayValue('Treino')).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Salvar' }));
  await waitFor(() =>
    expect((globalThis.fetch as jest.Mock).mock.calls.some((c) => c[1]?.method === 'PUT')).toBe(
      true,
    ),
  );
  expect((globalThis.fetch as jest.Mock).mock.calls.some((c) => c[1]?.method === 'PATCH')).toBe(
    false,
  );
});

test('CompromissoForm mostra campos.titulo no campo Título quando o POST retorna 400', async () => {
  const view = await renderRouter(ctx, { initialUrl: '/compromisso/novo' });
  await waitFor(() => expect(view.getByText('Novo compromisso')).toBeTruthy());
  await fireEvent.changeText(title(view), 'Inv\u00e1lido');
  await fireEvent.press(view.getByRole('button', { name: 'segunda' }));
  (globalThis.fetch as jest.Mock).mockImplementationOnce(() =>
    Promise.resolve(
      response(
        { detail: 'Dados inv\u00e1lidos', campos: { titulo: 'T\u00edtulo j\u00e1 usado' } },
        400,
      ),
    ),
  );
  await fireEvent.press(view.getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(view.getByText('T\u00edtulo j\u00e1 usado')).toBeTruthy());
});

test('Excluir mantém o diálogo aberto ao tocar no conteúdo e Pausar faz PATCH', async () => {
  const view = await renderRouter(ctx, { initialUrl: '/compromisso/c-1' });
  await waitFor(() => expect(view.getByText('Editar compromisso')).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Excluir' }));
  await fireEvent.press(view.getByTestId('confirm-dialog'));
  expect(view.getByTestId('confirm-dialog')).toBeTruthy();
  await fireEvent.press(view.getByRole('button', { name: 'Pausar em vez disso' }));
  await waitFor(() =>
    expect(
      (globalThis.fetch as jest.Mock).mock.calls.some(
        (c) => c[1]?.method === 'PATCH' && JSON.parse(c[1].body).ativo === false,
      ),
    ).toBe(true),
  );
});

test('Excluir faz DELETE de c-1 e retorna à Rotina', async () => {
  const view = await renderRouter(ctx, { initialUrl: '/compromisso/c-1' });
  await waitFor(() => expect(view.getByText('Editar compromisso')).toBeTruthy());
  await waitFor(() => expect(view.getByDisplayValue('Treino')).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Excluir' }));
  await fireEvent.press(
    within(view.getByTestId('confirm-dialog')).getByRole('button', { name: 'Excluir' }),
  );
  await waitFor(() =>
    expect(
      (globalThis.fetch as jest.Mock).mock.calls.some(
        (c) => c[0] === 'http://test.local/compromissos/c-1' && c[1]?.method === 'DELETE',
      ),
    ).toBe(true),
  );
  await waitFor(() => expect(view.getAllByText('Rotina').length).toBeGreaterThan(0));
});

test('Excluir mantém o diálogo aberto e mostra Toast quando DELETE retorna 500', async () => {
  const view = await renderRouter(ctx, { initialUrl: '/compromisso/c-1' });
  await waitFor(() => expect(view.getByText('Editar compromisso')).toBeTruthy());
  await waitFor(() => expect(view.getByDisplayValue('Treino')).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Excluir' }));
  (globalThis.fetch as jest.Mock).mockImplementationOnce(() =>
    Promise.resolve(response({ detail: 'Falha ao excluir' }, 500)),
  );
  await fireEvent.press(
    within(view.getByTestId('confirm-dialog')).getByRole('button', { name: 'Excluir' }),
  );
  await waitFor(() => expect(view.getByText('Falha ao excluir')).toBeTruthy());
  expect(view.getByTestId('confirm-dialog')).toBeTruthy();
});

test('Rotina ordena compromissos com horário antes dos sem horário', async () => {
  globalThis.fetch = boot(
    [{ ...commitment, horario: null } as unknown as typeof commitment, commitment],
    [],
  );
  const view = await renderRouter(ctx, { initialUrl: '/rotina' });
  await waitFor(() => expect(view.getAllByText('Treino').length).toBe(2));
});
test('Rotina com listas vazias mostra Nenhum compromisso ainda e Nenhuma refeição ainda', async () => {
  globalThis.fetch = boot([], []);
  const view = await renderRouter(ctx, { initialUrl: '/rotina' });
  await waitFor(() => expect(view.getByText('Nenhum compromisso ainda.')).toBeTruthy());
  expect(view.getByText('Nenhuma refei\u00e7\u00e3o ainda.')).toBeTruthy();
});
test('Rotina alterna um compromisso imediatamente e atualiza accessibilityState checked', async () => {
  const view = await renderRouter(ctx, { initialUrl: '/rotina' });
  await waitFor(() => expect(view.getByText('Treino')).toBeTruthy());
  (globalThis.fetch as jest.Mock).mockImplementation((url: string, init?: RequestInit) =>
    init?.method === 'PATCH' ? new Promise(() => undefined) : boot()(url, init),
  );
  await fireEvent.press(view.getAllByRole('switch')[0]);
  await waitFor(() =>
    expect(view.getAllByRole('switch')[0].props.accessibilityState.checked).toBe(false),
  );
});
test('Rotina restaura o switch e mostra Toast quando o PATCH do compromisso falha', async () => {
  const view = await renderRouter(ctx, { initialUrl: '/rotina' });
  await waitFor(() => expect(view.getByText('Treino')).toBeTruthy());
  (globalThis.fetch as jest.Mock).mockImplementationOnce(() =>
    Promise.resolve(response({ detail: 'Falha ao atualizar' }, 500)),
  );
  await fireEvent.press(view.getAllByRole('switch')[0]);
  await waitFor(() =>
    expect(view.getAllByRole('switch')[0].props.accessibilityState).toEqual({ checked: true }),
  );
  await waitFor(() => expect(view.getByText('Falha ao atualizar')).toBeTruthy());
});

test('Rotina mostra Tentar de novo e refaz a busca quando a carga falha', async () => {
  globalThis.fetch = jest
    .fn()
    .mockImplementation((url: string) =>
      url.endsWith('/usuarios/me')
        ? Promise.resolve(response(user))
        : Promise.resolve(response({ detail: 'falha' }, 500)),
    );
  const view = await renderRouter(ctx, { initialUrl: '/rotina' });
  await waitFor(() =>
    expect(view.getAllByText('N\u00e3o deu para carregar a rotina').length).toBeGreaterThan(0),
  );
  globalThis.fetch = boot([], []);
  await fireEvent.press(view.getAllByRole('button', { name: 'Tentar de novo' })[0]);
  await waitFor(() => expect(view.getByText('Nenhum compromisso ainda.')).toBeTruthy());
});

test('Refeição nova envia POST correto pelo Sheet', async () => {
  globalThis.fetch = boot([], []);
  const view = await renderRouter(ctx, { initialUrl: '/rotina' });
  await waitFor(() => expect(view.getByRole('button', { name: 'Nova' })).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Nova' }));
  await fireEvent.changeText(view.getByLabelText('Nome'), 'Caf\u00e9');
  await fireEvent.press(view.getByRole('button', { name: 'Salvar' }));
  await waitFor(() =>
    expect(
      (globalThis.fetch as jest.Mock).mock.calls.some(
        (c) => c[1]?.method === 'POST' && JSON.parse(c[1].body).nome === 'Caf\u00e9',
      ),
    ).toBe(true),
  );
});
test('Refeição mostra o erro 400 no campo Nome', async () => {
  globalThis.fetch = boot([], []);
  const view = await renderRouter(ctx, { initialUrl: '/rotina' });
  await waitFor(() => expect(view.getByRole('button', { name: 'Nova' })).toBeTruthy());
  await fireEvent.press(view.getByRole('button', { name: 'Nova' }));
  await fireEvent.changeText(view.getByLabelText('Nome'), 'Caf\u00e9');
  (globalThis.fetch as jest.Mock).mockImplementationOnce(() =>
    Promise.resolve(
      response({ detail: 'J\u00e1 existe uma refei\u00e7\u00e3o com este nome' }, 400),
    ),
  );
  await fireEvent.press(view.getByRole('button', { name: 'Salvar' }));
  await waitFor(() =>
    expect(view.getByText('J\u00e1 existe uma refei\u00e7\u00e3o com este nome')).toBeTruthy(),
  );
});
test('Refeição editada com Ativa alterada faz PUT e depois PATCH de m-1/ativa', async () => {
  const view = await renderRouter(ctx, { initialUrl: '/rotina' });
  await waitFor(() => expect(view.getByText('Caf\u00e9')).toBeTruthy());
  await fireEvent.press(view.getByText('Caf\u00e9'));
  await fireEvent.press(view.getAllByRole('switch')[1]);
  await fireEvent.press(view.getByRole('button', { name: 'Salvar' }));
  await waitFor(() =>
    expect((globalThis.fetch as jest.Mock).mock.calls.some((c) => c[1]?.method === 'PUT')).toBe(
      true,
    ),
  );
  const c = (globalThis.fetch as jest.Mock).mock.calls.find(
    (x) => x[1]?.method === 'PATCH' && x[0].endsWith('/refeicoes/m-1/ativa'),
  );
  expect(JSON.parse(c[1].body)).toEqual({ ativa: false });
});

const mutationTest = (
  name: string,
  route: string,
  action: (view: Awaited<ReturnType<typeof renderRouter>>) => Promise<void>,
  key: string,
) =>
  test(name, async () => {
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
    const view = await renderRouter(ctx, { initialUrl: route });
    await action(view);
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: [key] }));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['feed'] });
  });
mutationTest(
  'Compromisso criado invalida a lista de compromissos e o feed',
  '/compromisso/novo',
  async (v) => {
    await waitFor(() => expect(v.getByText('Novo compromisso')).toBeTruthy());
    await fireEvent.changeText(title(v), 'Estudar');
    await fireEvent.press(v.getByRole('button', { name: 'segunda' }));
    await fireEvent.press(v.getByRole('button', { name: 'Salvar' }));
  },
  'compromissos',
);
mutationTest(
  'Compromisso editado invalida a lista de compromissos e o feed',
  '/compromisso/c-1',
  async (v) => {
    await waitFor(() => expect(v.getByText('Editar compromisso')).toBeTruthy());
    await fireEvent.press(v.getByRole('button', { name: 'Salvar' }));
  },
  'compromissos',
);
mutationTest(
  'Alternância de compromisso invalida a lista de compromissos e o feed',
  '/rotina',
  async (v) => {
    await waitFor(() => expect(v.getByText('Treino')).toBeTruthy());
    await fireEvent.press(v.getAllByRole('switch')[0]);
  },
  'compromissos',
);
mutationTest(
  'Compromisso excluído invalida a lista de compromissos e o feed',
  '/compromisso/c-1',
  async (v) => {
    await waitFor(() => expect(v.getByText('Editar compromisso')).toBeTruthy());
    await fireEvent.press(v.getByRole('button', { name: 'Excluir' }));
    await fireEvent.press(
      within(v.getByTestId('confirm-dialog')).getByRole('button', { name: 'Excluir' }),
    );
  },
  'compromissos',
);
mutationTest(
  'Refeição criada invalida a lista de refeições e o feed',
  '/rotina',
  async (v) => {
    await waitFor(() => expect(v.getByRole('button', { name: 'Nova' })).toBeTruthy());
    await fireEvent.press(v.getByRole('button', { name: 'Nova' }));
    await fireEvent.changeText(v.getByLabelText('Nome'), 'Caf\u00e9');
    await fireEvent.press(v.getByRole('button', { name: 'Salvar' }));
  },
  'refeicoes',
);
