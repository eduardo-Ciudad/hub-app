import { ApiError, request, requestVoid, setOnSessionExpired } from '../src/api/client';
import { clearAll, getAccessToken, getRefreshToken, setTokens } from '../src/auth/tokenStorage';

const response = (body: unknown, status = 200) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: jest.fn(async () => body),
  }) as unknown as Response;

const fetchMock = () => globalThis.fetch as jest.Mock;

beforeEach(async () => {
  await clearAll();
  jest.clearAllMocks();
  setOnSessionExpired(undefined);
  globalThis.fetch = jest.fn();
});

afterEach(() => {
  jest.useRealTimers();
});

test('client envia Bearer e converte ProblemDetail', async () => {
  await setTokens({ accessToken: 'access-old', refreshToken: 'refresh-old', tokenType: 'Bearer' });
  fetchMock().mockResolvedValue(
    response({ status: 400, detail: 'Dados inválidos', campos: { email: 'Inválido' } }, 400),
  );

  await expect(request('GET', '/usuarios/me')).rejects.toMatchObject({
    kind: 'http',
    status: 400,
    message: 'Dados inválidos',
    campos: { email: 'Inválido' },
  });
  expect(fetchMock().mock.calls[0][1].headers.Authorization).toBe('Bearer access-old');
});

test('client converte erro de rede', async () => {
  fetchMock().mockRejectedValue(new TypeError('Network request failed'));
  await expect(request('GET', '/feed')).rejects.toMatchObject({
    kind: 'network',
  });
});

test('client converte timeout', async () => {
  jest.useFakeTimers();
  fetchMock().mockImplementation((_url: string, init: RequestInit) => {
    return new Promise((_resolve, reject) => {
      init.signal?.addEventListener('abort', () => {
        const error = new Error('aborted');
        error.name = 'AbortError';
        reject(error);
      });
    });
  });

  const promise = request('GET', '/feed');
  const result = expect(promise).rejects.toMatchObject({ kind: 'timeout' });
  await jest.advanceTimersByTimeAsync(15_000);
  await result;
});

test('client aceita resposta vazia com requestVoid', async () => {
  fetchMock().mockResolvedValue(response(undefined, 204));
  await expect(requestVoid('DELETE', '/compromissos/1')).resolves.toBeUndefined();
});

test('401 renova o token e repete a chamada', async () => {
  await setTokens({ accessToken: 'old', refreshToken: 'refresh', tokenType: 'Bearer' });
  fetchMock()
    .mockResolvedValueOnce(response({ status: 401, detail: 'expirado' }, 401))
    .mockResolvedValueOnce(
      response({ accessToken: 'new', refreshToken: 'refresh-new', tokenType: 'Bearer' }),
    )
    .mockResolvedValueOnce(response({ id: '1' }));

  await expect(request<{ id: string }>('GET', '/usuarios/me')).resolves.toEqual({ id: '1' });
  expect(fetchMock()).toHaveBeenCalledTimes(3);
  expect(fetchMock().mock.calls[2][1].headers.Authorization).toBe('Bearer new');
  await expect(getAccessToken()).resolves.toBe('new');
  await expect(getRefreshToken()).resolves.toBe('refresh-new');
});

test('duas chamadas 401 compartilham uma renovação', async () => {
  await setTokens({ accessToken: 'old', refreshToken: 'refresh', tokenType: 'Bearer' });
  let resourceCalls = 0;
  fetchMock().mockImplementation((url: string) => {
    if (url.endsWith('/auth/refresh')) {
      return Promise.resolve(
        response({ accessToken: 'new', refreshToken: 'new-refresh', tokenType: 'Bearer' }),
      );
    }
    resourceCalls += 1;
    return Promise.resolve(
      resourceCalls <= 2 ? response({ detail: 'expirado' }, 401) : response({ ok: true }),
    );
  });

  await expect(
    Promise.all([request('GET', '/feed'), request('GET', '/usuarios/me')]),
  ).resolves.toEqual([{ ok: true }, { ok: true }]);
  expect(fetchMock().mock.calls.filter(([url]) => url.endsWith('/auth/refresh'))).toHaveLength(1);
});

test('refresh 401 limpa tokens e avisa sessão expirada', async () => {
  await setTokens({ accessToken: 'old', refreshToken: 'refresh', tokenType: 'Bearer' });
  const onExpired = jest.fn();
  setOnSessionExpired(onExpired);
  fetchMock()
    .mockResolvedValueOnce(response({ detail: 'expirado' }, 401))
    .mockResolvedValueOnce(response({ detail: 'refresh inválido' }, 401));

  await expect(request('GET', '/feed')).rejects.toMatchObject({ kind: 'http', status: 401 });
  expect(onExpired).toHaveBeenCalledTimes(1);
  await expect(getAccessToken()).resolves.toBeNull();
  await expect(getRefreshToken()).resolves.toBeNull();
});

test('erro de rede no refresh não desloga', async () => {
  await setTokens({ accessToken: 'old', refreshToken: 'refresh', tokenType: 'Bearer' });
  fetchMock()
    .mockResolvedValueOnce(response({ detail: 'expirado' }, 401))
    .mockRejectedValueOnce(new TypeError('offline'));

  await expect(request('GET', '/feed')).rejects.toMatchObject({ kind: 'network' });
  await expect(getRefreshToken()).resolves.toBe('refresh');
});

test('login 401 não dispara refresh automático', async () => {
  await setTokens({ accessToken: 'old', refreshToken: 'refresh', tokenType: 'Bearer' });
  fetchMock().mockResolvedValue(response({ detail: 'credenciais inválidas' }, 401));

  await expect(request('POST', '/auth/login', { auth: false, body: {} })).rejects.toMatchObject({
    status: 401,
  });
  expect(fetchMock()).toHaveBeenCalledTimes(1);
});
