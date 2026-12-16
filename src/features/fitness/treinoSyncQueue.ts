import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { ApiError, request } from '../../api/client';
import { queryClient } from '../../api/queryClient';
import { queryKeys } from '../../api/queryKeys';
import type { TreinoSessaoRequest } from '../../api/types';

export const WORKOUT_QUEUE_KEY = '@hub/treino-sync-queue';
let inFlight: Promise<number> | null = null;
export async function getWorkoutQueue() {
  const raw = await AsyncStorage.getItem(WORKOUT_QUEUE_KEY);
  return raw ? (JSON.parse(raw) as TreinoSessaoRequest[]) : [];
}
export async function enqueueWorkout(body: TreinoSessaoRequest) {
  const queue = await getWorkoutQueue();
  if (queue.some((item) => item.id === body.id)) return;
  await AsyncStorage.setItem(WORKOUT_QUEUE_KEY, JSON.stringify([...queue, body]));
}
export async function getWorkoutPendingCount() {
  return (await getWorkoutQueue()).length;
}
async function invalidateWorkoutQueries() {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.feed }),
    queryClient.invalidateQueries({ queryKey: ['sessoes'] }),
    queryClient.invalidateQueries({ queryKey: ['fitness'] }),
  ]);
}
export async function syncWorkoutPending(onError?: (detail: string) => void) {
  if (inFlight) return inFlight;
  inFlight = (async () => {
    const current = await getWorkoutQueue();
    const remaining: TreinoSessaoRequest[] = [];
    let changed = false;
    for (const body of current) {
      try {
        await request('POST', '/treinos/sessoes', { body });
        changed = true;
      } catch (error) {
        if (error instanceof ApiError && (error.status === 400 || error.status === 409)) {
          changed = true;
          onError?.(error.message);
        } else remaining.push(body);
      }
    }
    await AsyncStorage.setItem(WORKOUT_QUEUE_KEY, JSON.stringify(remaining));
    if (changed) await invalidateWorkoutQueries();
    return remaining.length;
  })().finally(() => {
    inFlight = null;
  });
  return inFlight;
}
export function startWorkoutSyncQueue(onError?: (detail: string) => void) {
  void syncWorkoutPending(onError);
  const subscription = AppState.addEventListener('change', (state) => {
    if (state === 'active') void syncWorkoutPending(onError);
  });
  return () => subscription.remove();
}
