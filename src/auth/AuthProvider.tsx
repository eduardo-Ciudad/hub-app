import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ApiError, request, requestVoid, setOnSessionExpired } from '../api/client';
import type { TokensResponse, UserProfile } from '../api/types';
import { clearAll, getCachedUser, getRefreshToken, setCachedUser, setTokens } from './tokenStorage';

type AuthStatus = 'loading' | 'signedOut' | 'signedIn';
type AuthContextValue = {
  status: AuthStatus;
  user: UserProfile | null;
  signIn: (email: string, senha: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    setOnSessionExpired(async () => {
      await clearAll();
      queryClient.clear();
      setUser(null);
      setStatus('signedOut');
    });
    return () => setOnSessionExpired(undefined);
  }, [queryClient]);

  useEffect(() => {
    let active = true;
    async function boot() {
      const refreshToken = await getRefreshToken();
      if (!refreshToken) {
        if (active) setStatus('signedOut');
        return;
      }

      const cachedUser = await getCachedUser();
      try {
        const profile = await request<UserProfile>('GET', '/usuarios/me');
        if (active && profile) {
          await setCachedUser(profile);
          setUser(profile);
          setStatus('signedIn');
        }
      } catch (error) {
        if (!active) return;
        if (
          cachedUser &&
          error instanceof ApiError &&
          (error.kind === 'network' ||
            error.kind === 'timeout' ||
            (error.kind === 'http' && (error.status ?? 0) >= 500))
        ) {
          setUser(cachedUser);
          setStatus('signedIn');
        } else {
          setUser(null);
          setStatus('signedOut');
        }
      }
    }
    void boot();
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      async signIn(email: string, senha: string) {
        const tokens = await request<TokensResponse>('POST', '/auth/login', {
          auth: false,
          body: { email, senha },
        });
        if (!tokens) throw new ApiError('http', 'Resposta inválida do servidor.', 500);
        await setTokens(tokens);
        const profile = await request<UserProfile>('GET', '/usuarios/me');
        if (!profile) throw new ApiError('http', 'Perfil não encontrado.', 500);
        await setCachedUser(profile);
        setUser(profile);
        setStatus('signedIn');
      },
      async signOut() {
        const refreshToken = await getRefreshToken();
        if (refreshToken) {
          try {
            await requestVoid('POST', '/auth/logout', {
              auth: false,
              body: { refreshToken },
            });
          } catch {
            // A sessão local deve ser encerrada mesmo quando o servidor está indisponível.
          }
        }
        await clearAll();
        queryClient.clear();
        setUser(null);
        setStatus('signedOut');
      },
    }),
    [queryClient, status, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth precisa estar dentro de AuthProvider');
  return context;
}
