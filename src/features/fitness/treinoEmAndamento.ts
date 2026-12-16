import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import type {
  TreinoEmAndamento,
  TreinoEmAndamentoExercicio,
  TreinoSerie,
  UUID,
} from '../../api/types';
import { getActivityLock, setActivityLock } from '../activityLock';
import { readActiveSession } from '../sessoes/activeSession';
import { cappedActiveSeconds, MAX_ACTIVE_SECONDS } from '../sessoes/timing';

export { calculateActiveSeconds, MAX_ACTIVE_SECONDS } from '../sessoes/timing';
export const WORKOUT_KEY = '@hub/treino-em-andamento';

type Snapshot = { treino: TreinoEmAndamento | null; activeSeconds: number; hydrated: boolean };
const listeners = new Set<() => void>();
let snapshot: Snapshot = { treino: null, activeSeconds: 0, hydrated: false };
let hydration: Promise<void> | null = null;
let generation = 0;
let ticker: ReturnType<typeof setInterval> | null = null;

function notify() {
  listeners.forEach((listener) => listener());
}
function stopTicker() {
  if (ticker) clearInterval(ticker);
  ticker = null;
}
function setSnapshot(next: Partial<Snapshot>) {
  snapshot = { ...snapshot, ...next };
  notify();
}
function startTicker() {
  if (snapshot.treino?.status === 'running' && !ticker) ticker = setInterval(tick, 1000);
  else if (snapshot.treino?.status !== 'running') stopTicker();
}
function tick() {
  const treino = snapshot.treino;
  if (!treino || treino.status !== 'running') return stopTicker();
  const now = Date.now();
  const seconds = cappedActiveSeconds(treino, now);
  if (seconds >= MAX_ACTIVE_SECONDS) {
    const paused = {
      ...treino,
      status: 'paused' as const,
      pausas: [...treino.pausas, { inicio: new Date(now).toISOString() }],
    };
    void persist(paused).then(() => {
      setSnapshot({ treino: paused, activeSeconds: MAX_ACTIVE_SECONDS });
      startTicker();
    });
  } else setSnapshot({ activeSeconds: seconds });
}
async function persist(treino: TreinoEmAndamento) {
  await AsyncStorage.setItem(WORKOUT_KEY, JSON.stringify(treino));
}
async function hydrate() {
  const current = generation;
  const raw = await AsyncStorage.getItem(WORKOUT_KEY);
  if (current !== generation) return;
  const treino = raw ? (JSON.parse(raw) as TreinoEmAndamento) : null;
  if (treino) setActivityLock('workout');
  snapshot = { treino, activeSeconds: treino ? cappedActiveSeconds(treino) : 0, hydrated: true };
  notify();
  startTicker();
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
export async function readWorkout() {
  const raw = await AsyncStorage.getItem(WORKOUT_KEY);
  return raw ? (JSON.parse(raw) as TreinoEmAndamento) : null;
}

export async function startWorkout(input: {
  fichaId?: UUID;
  titulo: string;
  exercicios: TreinoEmAndamentoExercicio[];
}) {
  await ensureHydrated();
  if (getActivityLock() === 'session' || (await readActiveSession())) return null;
  if (snapshot.treino) return snapshot.treino;
  const treino: TreinoEmAndamento = {
    id: Crypto.randomUUID(),
    inicio: new Date().toISOString(),
    pausas: [],
    status: 'running',
    ...input,
  };
  await persist(treino);
  setActivityLock('workout');
  setSnapshot({ treino, activeSeconds: 0 });
  startTicker();
  return treino;
}
export async function pauseWorkout() {
  await ensureHydrated();
  const treino = snapshot.treino;
  if (!treino || treino.status !== 'running') return treino;
  const now = new Date().toISOString();
  const paused = {
    ...treino,
    status: 'paused' as const,
    pausas: [...treino.pausas, { inicio: now }],
  };
  await persist(paused);
  setSnapshot({ treino: paused, activeSeconds: cappedActiveSeconds(paused) });
  startTicker();
  return paused;
}
export async function resumeWorkout() {
  await ensureHydrated();
  const treino = snapshot.treino;
  if (!treino || treino.status !== 'paused') return treino;
  const resumed = {
    ...treino,
    status: 'running' as const,
    pausas: treino.pausas.map((pause, index) =>
      index === treino.pausas.length - 1 && !pause.fim
        ? { ...pause, fim: new Date().toISOString() }
        : pause,
    ),
  };
  await persist(resumed);
  setSnapshot({ treino: resumed, activeSeconds: cappedActiveSeconds(resumed) });
  startTicker();
  return resumed;
}
export async function updateWorkout(updater: (current: TreinoEmAndamento) => TreinoEmAndamento) {
  await ensureHydrated();
  if (!snapshot.treino) return null;
  const treino = updater(snapshot.treino);
  await persist(treino);
  setSnapshot({ treino, activeSeconds: cappedActiveSeconds(treino) });
  return treino;
}
export async function clearWorkout() {
  generation += 1;
  stopTicker();
  hydration = AsyncStorage.removeItem(WORKOUT_KEY).then(() => undefined);
  await hydration;
  if (getActivityLock() === 'workout') setActivityLock(null);
  setSnapshot({ treino: null, activeSeconds: 0, hydrated: true });
}
export function buildWorkoutExercises(
  items: {
    id: UUID;
    nome: string;
    grupoMuscular: TreinoEmAndamentoExercicio['grupoMuscular'];
    imagem: string | null;
    ultimaVez?: string | null;
    series?: { repeticoes: number; cargaKg: number | null }[];
  }[],
): TreinoEmAndamentoExercicio[] {
  return items.map((item) => ({
    ...item,
    series: item.series?.length
      ? item.series.map((serie) => ({
          repeticoes: serie.repeticoes,
          cargaKg: serie.cargaKg,
          feita: false,
        }))
      : [emptySerie(), emptySerie(), emptySerie()],
  }));
}
export function emptySerie(): TreinoSerie {
  return { repeticoes: '', cargaKg: '', feita: false };
}
export function useWorkout() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  useEffect(() => {
    void ensureHydrated();
  }, []);
  return {
    ...state,
    start: useCallback((input: Parameters<typeof startWorkout>[0]) => startWorkout(input), []),
    pause: useCallback(() => pauseWorkout(), []),
    resume: useCallback(() => resumeWorkout(), []),
    update: useCallback(
      (updater: Parameters<typeof updateWorkout>[0]) => updateWorkout(updater),
      [],
    ),
    discard: useCallback(() => clearWorkout(), []),
  };
}
