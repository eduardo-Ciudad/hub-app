import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import type { TipoSessao, UUID } from '../../api/types';
import { getPendingCount } from './syncQueue';

const ACTIVE_KEY = '@hub/active-session';
const FINISHED_KEY = '@hub/finished-session';
export const MAX_ACTIVE_SECONDS = 12 * 60 * 60;

export type ActiveSession = {
  id: UUID;
  tipo: TipoSessao;
  compromissoId?: UUID;
  titulo?: string;
  inicio: string;
  pausas: { inicio: string; fim?: string }[];
  status: 'running' | 'paused';
};

export type FinishedSession = {
  session: ActiveSession;
  fim: string;
  duracaoSegundos: number;
};

type StoreSnapshot = {
  session: ActiveSession | null;
  activeSeconds: number;
  pendingSync: number;
  hydrated: boolean;
};

const listeners = new Set<() => void>();
let snapshot: StoreSnapshot = { session: null, activeSeconds: 0, pendingSync: 0, hydrated: false };
let hydration: Promise<void> | null = null;
let hydrationGeneration = 0;
let ticker: ReturnType<typeof setInterval> | null = null;

function milliseconds(value: string) {
  return new Date(value).getTime();
}

export function calculateActiveSeconds(session: ActiveSession, now = Date.now()) {
  const pausedMilliseconds = session.pausas.reduce((total, pause) => {
    const end = pause.fim ? milliseconds(pause.fim) : now;
    return total + Math.max(0, end - milliseconds(pause.inicio));
  }, 0);
  return Math.max(0, Math.floor((now - milliseconds(session.inicio) - pausedMilliseconds) / 1000));
}

function cappedActiveSeconds(session: ActiveSession, now = Date.now()) {
  return Math.min(MAX_ACTIVE_SECONDS, calculateActiveSeconds(session, now));
}

function notify() {
  listeners.forEach((listener) => listener());
}

function setSnapshot(next: Partial<StoreSnapshot>) {
  snapshot = { ...snapshot, ...next };
  notify();
}

function stopTicker() {
  if (ticker) clearInterval(ticker);
  ticker = null;
}

function updateTicker() {
  if (snapshot.session?.status !== 'running') {
    stopTicker();
    return;
  }
  if (!ticker) ticker = setInterval(() => tick(), 1000);
}

function tick() {
  const session = snapshot.session;
  if (!session || session.status !== 'running') {
    stopTicker();
    return;
  }

  const now = Date.now();
  const activeSeconds = cappedActiveSeconds(session, now);
  if (activeSeconds >= MAX_ACTIVE_SECONDS) {
    const paused: ActiveSession = {
      ...session,
      status: 'paused',
      pausas: [...session.pausas, { inicio: new Date(now).toISOString() }],
    };
    void persist(paused).then(() => {
      setSnapshot({ session: paused, activeSeconds: MAX_ACTIVE_SECONDS });
      updateTicker();
    });
    return;
  }
  setSnapshot({ activeSeconds });
}

async function persist(session: ActiveSession) {
  await AsyncStorage.setItem(ACTIVE_KEY, JSON.stringify(session));
}

async function hydrate() {
  const generation = hydrationGeneration;
  const [raw, pendingSync] = await Promise.all([
    AsyncStorage.getItem(ACTIVE_KEY),
    getPendingCount(),
  ]);
  if (generation !== hydrationGeneration) return;
  const session = raw ? (JSON.parse(raw) as ActiveSession) : null;
  snapshot = {
    session,
    activeSeconds: session ? cappedActiveSeconds(session) : 0,
    pendingSync,
    hydrated: true,
  };
  notify();
  updateTicker();
}

function ensureHydrated() {
  if (!hydration) hydration = hydrate();
  return hydration;
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSnapshot() {
  return snapshot;
}

export async function readActiveSession() {
  const raw = await AsyncStorage.getItem(ACTIVE_KEY);
  return raw ? (JSON.parse(raw) as ActiveSession) : null;
}

export async function getFinishedSession() {
  const raw = await AsyncStorage.getItem(FINISHED_KEY);
  return raw ? (JSON.parse(raw) as FinishedSession) : null;
}

export async function clearActiveSession() {
  hydrationGeneration += 1;
  stopTicker();
  hydration = Promise.all([
    AsyncStorage.removeItem(ACTIVE_KEY),
    AsyncStorage.removeItem(FINISHED_KEY),
  ]).then(() => undefined);
  await hydration;
  setSnapshot({ session: null, activeSeconds: 0, hydrated: true });
}

export async function clear() {
  await clearActiveSession();
}

async function updatePendingCount() {
  setSnapshot({ pendingSync: await getPendingCount() });
}

export async function startActiveSession(input: {
  tipo: TipoSessao;
  compromissoId?: UUID;
  titulo?: string;
}) {
  await ensureHydrated();
  if (snapshot.session) return snapshot.session;
  const session: ActiveSession = {
    id: Crypto.randomUUID(),
    inicio: new Date().toISOString(),
    pausas: [],
    status: 'running',
    ...input,
  };
  await persist(session);
  setSnapshot({ session, activeSeconds: 0 });
  updateTicker();
  return session;
}

export async function pauseActiveSession() {
  await ensureHydrated();
  const session = snapshot.session;
  if (!session || session.status !== 'running') return session;
  const now = Date.now();
  const paused: ActiveSession = {
    ...session,
    status: 'paused',
    pausas: [...session.pausas, { inicio: new Date(now).toISOString() }],
  };
  await persist(paused);
  setSnapshot({ session: paused, activeSeconds: cappedActiveSeconds(session, now) });
  updateTicker();
  return paused;
}

export async function resumeActiveSession() {
  await ensureHydrated();
  const session = snapshot.session;
  if (!session || session.status !== 'paused') return session;
  const resumed: ActiveSession = {
    ...session,
    status: 'running',
    pausas: session.pausas.map((pause, index) =>
      index === session.pausas.length - 1 && !pause.fim
        ? { ...pause, fim: new Date().toISOString() }
        : pause,
    ),
  };
  await persist(resumed);
  setSnapshot({ session: resumed, activeSeconds: cappedActiveSeconds(resumed) });
  updateTicker();
  return resumed;
}

export async function finishActiveSession() {
  await ensureHydrated();
  const session = snapshot.session;
  if (!session) return null;
  const fim = new Date().toISOString();
  const finished: FinishedSession = {
    session,
    fim,
    duracaoSegundos: cappedActiveSeconds(session, milliseconds(fim)),
  };
  await AsyncStorage.setItem(FINISHED_KEY, JSON.stringify(finished));
  return finished;
}

export function useActiveSession() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    void ensureHydrated();
  }, []);

  const start = useCallback(
    (input: { tipo: TipoSessao; compromissoId?: UUID; titulo?: string }) =>
      startActiveSession(input),
    [],
  );

  const pause = useCallback(() => pauseActiveSession(), []);

  const resume = useCallback(() => resumeActiveSession(), []);

  const finish = useCallback(() => finishActiveSession(), []);

  const discard = useCallback(async () => {
    await clearActiveSession();
  }, []);

  const reload = useCallback(async () => {
    await ensureHydrated();
    await updatePendingCount();
  }, []);

  return {
    session: state.session,
    activeSeconds: state.activeSeconds,
    start,
    pause,
    resume,
    finish,
    discard,
    pendingSync: state.pendingSync,
    hydrated: state.hydrated,
    reload,
  };
}
