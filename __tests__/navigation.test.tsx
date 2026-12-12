import {
  cleanup as cleanupRouter,
  fireEvent,
  renderRouter,
  waitFor,
} from 'expo-router/testing-library';
import { clearAll, setTokens } from '../src/auth/tokenStorage';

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

test('sem sessão, a rota inicial é Login', async () => {
  const view = await renderRouter(appContext);
  expect(view.getByText('Sua rotina num lugar só.')).toBeTruthy();
});

test('com sessão, a rota inicial é Hoje', async () => {
  await setTokens(tokens);
  globalThis.fetch = jest.fn().mockResolvedValue(response(user));
  const view = await renderRouter(appContext);

  await waitFor(() => expect(view.getByText('Bom dia, Eduardo')).toBeTruthy());
});

test('as quatro abas existem e Financeiro pode ser selecionada', async () => {
  await setTokens(tokens);
  globalThis.fetch = jest.fn().mockResolvedValue(response(user));
  const view = await renderRouter(appContext);

  await waitFor(() => expect(view.getAllByRole('tab')).toHaveLength(4));
  await fireEvent.press(view.getByRole('tab', { name: 'Financeiro' }));

  expect(view.getAllByText('Financeiro')).toHaveLength(2);
  expect(view.getByRole('tab', { name: 'Financeiro' }).props.accessibilityState.selected).toBe(
    true,
  );
});
