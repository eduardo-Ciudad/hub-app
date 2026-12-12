import { request, setOnSessionExpired } from '../src/api/client';
import { clearAll, getAccessToken } from '../src/auth/tokenStorage';

const response = (body: unknown, status: number) =>
  ({ ok: false, status, json: jest.fn(async () => body) }) as unknown as Response;

test('401 sem refresh token limpa a sessão e avisa o auth', async () => {
  await clearAll();
  const expired = jest.fn();
  setOnSessionExpired(expired);
  globalThis.fetch = jest.fn().mockResolvedValue(response({ detail: 'Sessão expirada' }, 401));
  await expect(request('GET', '/feed')).rejects.toMatchObject({ kind: 'http', status: 401 });
  expect(expired).toHaveBeenCalledTimes(1);
  await expect(getAccessToken()).resolves.toBeNull();
  setOnSessionExpired(undefined);
});
