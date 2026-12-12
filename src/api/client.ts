import { API_URL } from '../config/env';
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from '../auth/tokenStorage';
import type { ProblemDetail, TokensResponse } from './types';

const REQUEST_TIMEOUT_MS = 15_000;
type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
type RequestOptions = { body?: unknown; auth?: boolean };
type SessionExpiredHandler = () => void | Promise<void>;

export type ApiErrorKind = 'network' | 'timeout' | 'http';

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;
  readonly campos?: Record<string, string>;

  constructor(
    kind: ApiErrorKind,
    detail: string,
    status?: number,
    campos?: Record<string, string>,
  ) {
    super(detail);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
    this.campos = campos;
  }
}

let onSessionExpired: SessionExpiredHandler | undefined;
let refreshInFlight: Promise<void> | null = null;

export function setOnSessionExpired(handler?: SessionExpiredHandler) {
  onSessionExpired = handler;
}

async function parseProblem(response: Response): Promise<ProblemDetail | null> {
  try {
    const value = (await response.json()) as Partial<ProblemDetail>;
    if (typeof value.detail === 'string') {
      return {
        status: value.status ?? response.status,
        detail: value.detail,
        title: value.title,
        campos: value.campos,
      };
    }
  } catch {
    return null;
  }
  return null;
}

async function fetchWithTimeout(
  method: HttpMethod,
  path: string,
  options: RequestOptions,
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.auth) {
    const accessToken = await getAccessToken();
    if (accessToken) headers.Authorization = 'Bearer ' + accessToken;
  }

  try {
    return await fetch(API_URL + path, {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError('timeout', 'A requisição excedeu o tempo limite.');
    }
    throw new ApiError('network', 'Não foi possível conectar ao servidor.');
  } finally {
    clearTimeout(timeout);
  }
}

async function throwHttpError(response: Response): Promise<never> {
  const problem = await parseProblem(response);
  throw new ApiError(
    'http',
    problem?.detail ?? 'Erro HTTP ' + response.status + '.',
    response.status,
    problem?.campos,
  );
}

async function refreshAccessToken() {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const refreshToken = await getRefreshToken();
      if (!refreshToken) {
        await clearTokens();
        await onSessionExpired?.();
        throw new ApiError('http', 'Sessão expirada.', 401);
      }

      const response = await fetchWithTimeout('POST', '/auth/refresh', {
        auth: false,
        body: { refreshToken },
      });
      if (!response.ok) {
        if (response.status === 401) {
          await clearTokens();
          await onSessionExpired?.();
        }
        await throwHttpError(response);
      }
      const tokens = (await response.json()) as TokensResponse;
      await setTokens(tokens);
    })().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

async function requestOnce<T>(
  method: HttpMethod,
  path: string,
  options: RequestOptions,
  canRefresh: boolean,
): Promise<T | undefined> {
  const response = await fetchWithTimeout(method, path, options);
  if (response.status === 401 && options.auth && canRefresh && !path.startsWith('/auth/')) {
    await refreshAccessToken();
    return requestOnce<T>(method, path, options, false);
  }
  if (!response.ok) await throwHttpError(response);
  if (response.status === 204) return undefined;
  return (await response.json()) as T;
}

export async function request<T>(
  method: HttpMethod,
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const value = await requestOnce<T>(
    method,
    path,
    { ...options, auth: options.auth ?? true },
    true,
  );
  if (value === undefined) throw new ApiError('http', 'Resposta vazia do servidor.');
  return value;
}

export async function requestVoid(
  method: HttpMethod,
  path: string,
  options: RequestOptions = {},
): Promise<void> {
  await requestOnce(method, path, { ...options, auth: options.auth ?? true }, true);
}
