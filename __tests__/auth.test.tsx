import React from 'react';
import { Pressable as RNPressable, Text as RNText } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { AuthProvider, useAuth } from '../src/auth/AuthProvider';
import {
  clearAll,
  getAccessToken,
  getCachedUser,
  setCachedUser,
  setTokens,
} from '../src/auth/tokenStorage';

const user = { id: 'user-1', nome: 'Eduardo Silva', email: 'eduardo@example.com' };
const tokens = { accessToken: 'access', refreshToken: 'refresh', tokenType: 'Bearer' };
const response = (body: unknown, status = 200) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: jest.fn(async () => body),
  }) as unknown as Response;

function Probe() {
  const { status, user: profile, signIn, signOut } = useAuth();
  return (
    <>
      <Text testID="status">{status}</Text>
      <Text testID="name">{profile?.nome ?? ''}</Text>
      <Button testID="sign-in" onPress={() => void signIn('eduardo@example.com', 'senha')} />
      <Button testID="sign-out" onPress={() => void signOut()} />
    </>
  );
}

function Button({ onPress, testID }: { onPress: () => void; testID: string }) {
  return <RNPressable accessibilityRole="button" onPress={onPress} testID={testID} />;
}

function Text({ children, testID }: { children: React.ReactNode; testID: string }) {
  return <RNText testID={testID}>{children}</RNText>;
}

async function renderAuth() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Probe />
      </AuthProvider>
    </QueryClientProvider>,
  );
}

beforeEach(async () => {
  await clearAll();
  jest.clearAllMocks();
  globalThis.fetch = jest.fn();
});

test('boot sem token fica signedOut', async () => {
  const view = await renderAuth();
  await waitFor(() => expect(view.getByTestId('status').props.children).toBe('signedOut'));
});

test('boot com token e /me ok fica signedIn', async () => {
  await setTokens(tokens);
  globalThis.fetch = jest.fn().mockResolvedValue(response(user));
  const view = await renderAuth();

  await waitFor(() => expect(view.getByTestId('status').props.children).toBe('signedIn'));
  expect(view.getByTestId('name').props.children).toBe('Eduardo Silva');
});

test('boot com erro de rede usa perfil em cache', async () => {
  await setTokens(tokens);
  await setCachedUser(user);
  globalThis.fetch = jest.fn().mockRejectedValue(new TypeError('offline'));
  const view = await renderAuth();

  await waitFor(() => expect(view.getByTestId('status').props.children).toBe('signedIn'));
  expect(view.getByTestId('name').props.children).toBe('Eduardo Silva');
});

test('signIn salva tokens e perfil', async () => {
  globalThis.fetch = jest
    .fn()
    .mockResolvedValueOnce(response(tokens))
    .mockResolvedValueOnce(response(user));
  const view = await renderAuth();

  await waitFor(() => expect(view.getByTestId('status').props.children).toBe('signedOut'));
  await fireEvent.press(view.getByTestId('sign-in'));
  await waitFor(() => expect(view.getByTestId('status').props.children).toBe('signedIn'));
  await expect(getAccessToken()).resolves.toBe('access');
  await expect(getCachedUser()).resolves.toEqual(user);
});

test('signOut limpa mesmo quando logout falha', async () => {
  await setTokens(tokens);
  globalThis.fetch = jest
    .fn()
    .mockResolvedValueOnce(response(user))
    .mockRejectedValueOnce(new TypeError('offline'));
  const view = await renderAuth();

  await waitFor(() => expect(view.getByTestId('status').props.children).toBe('signedIn'));
  await fireEvent.press(view.getByTestId('sign-out'));
  await waitFor(() => expect(view.getByTestId('status').props.children).toBe('signedOut'));
  await expect(getAccessToken()).resolves.toBeNull();
});

test('boot 5xx com perfil em cache permanece signedIn', async () => {
  await setTokens(tokens);
  await setCachedUser(user);
  globalThis.fetch = jest.fn().mockResolvedValue(response({ detail: 'indisponível' }, 503));
  const view = await renderAuth();
  await waitFor(() => expect(view.getByTestId('status').props.children).toBe('signedIn'));
  expect(view.getByTestId('name').props.children).toBe('Eduardo Silva');
});

test('boot 5xx sem perfil em cache fica signedOut', async () => {
  await setTokens(tokens);
  globalThis.fetch = jest.fn().mockResolvedValue(response({ detail: 'indisponível' }, 503));
  const view = await renderAuth();
  await waitFor(() => expect(view.getByTestId('status').props.children).toBe('signedOut'));
});
