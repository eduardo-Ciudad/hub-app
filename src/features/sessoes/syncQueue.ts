import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { ApiError, request } from '../../api/client';
import { queryClient } from '../../api/queryClient';
import { queryKeys } from '../../api/queryKeys';
import type { SessaoRequest } from '../../api/types';
import { startWorkoutSyncQueue, syncWorkoutPending } from '../fitness/treinoSyncQueue';

const QUEUE_KEY = '@hub/session-sync-queue';
let syncInFlight: Promise<number> | null = null;

export type QueuedSession = SessaoRequest & { id: string };

export async function getQueue() {
  const raw = await AsyncStorage.getItem(QUEUE_KEY);
  return raw ? (JSON.parse(raw) as QueuedSession[]) : [];
}

export async function getPendingCount() {
  return (await getQueue()).length;
}

export async function enqueueSession(session: QueuedSession) {
  const queue = await getQueue();
  if (queue.some((item) => item.id === session.id)) return;
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify([...queue, session]));
}

function invalidateSessionQueries() {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.feed }),
    queryClient.invalidateQueries({ queryKey: ['sessoes'] }),
    queryClient.invalidateQueries({ queryKey: ['sessoes', 'resumo'] }),
  ]);
}

export async function syncPending(onError?: (detail: string) => void) {
  if (syncInFlight) return syncInFlight;

  syncInFlight = (async () => {
    const current = await getQueue();
    const remaining: QueuedSession[] = [];
    let changed = false;

    for (const session of current) {
      try {
        await request('POST', '/sessoes', { body: session });
        changed = true;
      } catch (error) {
        if (error instanceof ApiError && error.status === 400) {
          changed = true;
          onError?.(error.message);
        } else {
          remaining.push(session);
        }
      }
    }

    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
    if (changed) await invalidateSessionQueries();
    return remaining.length;
  })().finally(() => {
    syncInFlight = null;
  });

  return syncInFlight;
}

export function startSyncQueue(onError?: (detail: string) => void) {
  void syncPending(onError);
  void syncWorkoutPending(onError);
  const subscription = AppState.addEventListener('change', (state) => {
    if (state === 'active') void syncPending(onError);
  });
  const stopWorkout = startWorkoutSyncQueue(onError);
  return () => {
    subscription?.remove?.();
    stopWorkout();
  };
}
