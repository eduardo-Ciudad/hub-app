import {
  cleanup as cleanupRouter,
  fireEvent,
  renderRouter,
  waitFor,
} from 'expo-router/testing-library';
import { clearAll } from '../src/auth/tokenStorage';
import { minimalFeed } from './fixtures';

jest.setTimeout(20000); // O primeiro renderRouter carrega a árvore completa do app.

const appContext = { appDir: 'app', overrides: {} };
const tokens = { accessToken: 'access', refreshToken: 'refresh', tokenType: 'Bearer' };
const user = { id: 'user-1', nome: 'Eduardo Silva', email: 'eduardo@example.com' };
const response = (body: unknown, status = 200) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: jest.fn(async () => body),
  }) as unknown as Response;

afterEach(cleanupRouter);

beforeEach(async () => {
  await clearAll();
  globalThis.fetch = jest.fn();
});

test('campos vazios mostram as duas mensagens sem chamar fetch', async () => {
  const view = await renderRouter(appContext);
  await fireEvent.press(view.getByRole('button', { name: 'Entrar' }));

  expect(view.getByText('Informe o e-mail')).toBeTruthy();
  expect(view.getByText('Informe a senha')).toBeTruthy();
  expect(globalThis.fetch).not.toHaveBeenCalled();
});

test('401 mostra credenciais inválidas', async () => {
  globalThis.fetch = jest
    .fn()
    .mockResolvedValue(response({ status: 401, detail: 'Credenciais inválidas' }, 401));
  const view = await renderRouter(appContext);
  await fireEvent.changeText(view.getByLabelText('E-mail'), 'eduardo@example.com');
  await fireEvent.changeText(view.getByLabelText('Senha'), 'errada');
  await fireEvent.press(view.getByRole('button', { name: 'Entrar' }));

  await waitFor(() => expect(view.getByText('E-mail ou senha inválidos')).toBeTruthy());
});

test('sucesso leva ao Hoje com o nome do usuário', async () => {
  globalThis.fetch = jest
    .fn()
    .mockResolvedValueOnce(response(tokens))
    .mockResolvedValueOnce(response(user))
    .mockResolvedValueOnce(response(minimalFeed()));
  const view = await renderRouter(appContext);
  await fireEvent.changeText(view.getByLabelText('E-mail'), 'eduardo@example.com');
  await fireEvent.changeText(view.getByLabelText('Senha'), 'correta');
  await fireEvent.press(view.getByRole('button', { name: 'Entrar' }));

  await waitFor(() => expect(view.getByText('Bom dia, Eduardo')).toBeTruthy());
});
