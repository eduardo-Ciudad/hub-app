import * as SecureStore from 'expo-secure-store';
import type { TokensResponse, UserProfile } from '../api/types';

const ACCESS_TOKEN_KEY = 'hub.accessToken';
const REFRESH_TOKEN_KEY = 'hub.refreshToken';
const USER_KEY = 'hub.user';

export async function getAccessToken() {
  return SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
}

export async function getRefreshToken() {
  return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
}

export async function getTokens(): Promise<Pick<
  TokensResponse,
  'accessToken' | 'refreshToken'
> | null> {
  const [accessToken, refreshToken] = await Promise.all([getAccessToken(), getRefreshToken()]);
  return accessToken && refreshToken ? { accessToken, refreshToken } : null;
}

export async function setTokens(tokens: TokensResponse) {
  await Promise.all([
    SecureStore.setItemAsync(ACCESS_TOKEN_KEY, tokens.accessToken),
    SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken),
  ]);
}

export async function getCachedUser(): Promise<UserProfile | null> {
  const value = await SecureStore.getItemAsync(USER_KEY);
  if (!value) return null;
  try {
    return JSON.parse(value) as UserProfile;
  } catch {
    return null;
  }
}

export async function setCachedUser(user: UserProfile) {
  await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
}

export async function clearTokens() {
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
  ]);
}

export async function clearAll() {
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
    SecureStore.deleteItemAsync(USER_KEY),
  ]);
}
