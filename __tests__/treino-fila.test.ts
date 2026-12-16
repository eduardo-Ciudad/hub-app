import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  enqueueWorkout,
  getWorkoutQueue,
  syncWorkoutPending,
  WORKOUT_QUEUE_KEY,
} from '../src/features/fitness/treinoSyncQueue';
import { queryClient } from '../src/api/queryClient';

const body = (id = 's1') => ({
  id,
  titulo: 'A',
  inicio: '2026-12-16T10:00:00Z',
  fim: '2026-12-16T11:00:00Z',
  duracaoSegundos: 3600,
  exercicios: [],
});

beforeEach(async () => {
  await AsyncStorage.removeItem(WORKOUT_QUEUE_KEY);
  jest.restoreAllMocks();
});
afterEach(async () => {
  await AsyncStorage.removeItem(WORKOUT_QUEUE_KEY);
  queryClient.clear();
  jest.useRealTimers();
});

test('guarda fora da rede e reenvia depois', async () => {
  await enqueueWorkout(body());
  globalThis.fetch = jest
    .fn()
    .mockResolvedValue({ ok: true, status: 201, json: async () => ({}) }) as never;
  expect(await syncWorkoutPending()).toBe(0);
  expect(await getWorkoutQueue()).toEqual([]);
});

test.each([200, 201])('trata %i como sucesso', async (status) => {
  await enqueueWorkout(body());
  globalThis.fetch = jest
    .fn()
    .mockResolvedValue({ ok: true, status, json: async () => ({}) }) as never;
  await syncWorkoutPending();
  expect(await getWorkoutQueue()).toHaveLength(0);
});

test.each([400, 409])('descarta %i e informa detail', async (status) => {
  await enqueueWorkout(body());
  globalThis.fetch = jest
    .fn()
    .mockResolvedValue({ ok: false, status, json: async () => ({ detail: 'duplicado' }) }) as never;
  const onError = jest.fn();
  await syncWorkoutPending(onError);
  expect(onError).toHaveBeenCalledWith('duplicado');
  expect(await getWorkoutQueue()).toHaveLength(0);
});

test('mantém erro 500 e não duplica o mesmo id', async () => {
  await enqueueWorkout(body());
  await enqueueWorkout(body());
  expect(await getWorkoutQueue()).toHaveLength(1);
  globalThis.fetch = jest.fn().mockResolvedValue({
    ok: false,
    status: 500,
    json: async () => ({ detail: 'indisponível' }),
  }) as never;
  expect(await syncWorkoutPending()).toBe(1);
  expect(await getWorkoutQueue()).toHaveLength(1);
});

test('mantém item em TypeError e depois envia 201', async () => {
  await enqueueWorkout(body('offline'));
  globalThis.fetch = jest.fn().mockRejectedValueOnce(new TypeError('offline')) as never;
  expect(await syncWorkoutPending()).toBe(1);
  expect(await getWorkoutQueue()).toHaveLength(1);
  (globalThis.fetch as jest.Mock).mockResolvedValue({
    ok: true,
    status: 201,
    json: async () => ({}),
  });
  expect(await syncWorkoutPending()).toBe(0);
  expect(await getWorkoutQueue()).toEqual([]);
});

test('invalida feed, sessões e fitness após sincronizar', async () => {
  await enqueueWorkout(body('invalidate'));
  globalThis.fetch = jest
    .fn()
    .mockResolvedValue({ ok: true, status: 201, json: async () => ({}) }) as never;
  const spy = jest.spyOn(queryClient, 'invalidateQueries');
  await syncWorkoutPending();
  expect(spy.mock.calls.map(([arg]) => arg?.queryKey)).toEqual([
    ['feed'],
    ['sessoes'],
    ['fitness'],
  ]);
});
