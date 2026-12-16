import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  clearWorkout,
  getSnapshot,
  pauseWorkout,
  resumeWorkout,
  startWorkout,
} from '../src/features/fitness/treinoEmAndamento';
import { clearActiveSession, startActiveSession } from '../src/features/sessoes/activeSession';
import { getActivityLock, setActivityLock } from '../src/features/activityLock';
import { cappedActiveSeconds } from '../src/features/sessoes/timing';

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date('2026-12-16T10:00:00.000Z') });
  await AsyncStorage.clear();
  await clearWorkout();
  await clearActiveSession();
  setActivityLock(null);
});
afterEach(async () => {
  await clearWorkout();
  await clearActiveSession();
  jest.useRealTimers();
});

test('persiste e reidrata o treino', async () => {
  const workout = await startWorkout({ titulo: 'A', exercicios: [] });
  expect(JSON.parse((await AsyncStorage.getItem('@hub/treino-em-andamento'))!).id).toBe(
    workout?.id,
  );
  await clearWorkout();
  const restored = JSON.parse((await AsyncStorage.getItem('@hub/treino-em-andamento')) ?? 'null');
  expect(restored).toBeNull();
});

test('reidrata treino serializado com pausa, exercícios e tempo ativo', async () => {
  const serialized = {
    id: 'restored',
    titulo: 'Reidratação',
    inicio: '2026-12-16T10:00:00.000Z',
    status: 'paused',
    pausas: [{ inicio: '2026-12-16T10:10:00.000Z', fim: '2026-12-16T10:20:00.000Z' }],
    exercicios: [
      {
        id: 'e1',
        nome: 'Supino',
        grupoMuscular: 'PEITO',
        imagem: null,
        series: [{ repeticoes: '10', cargaKg: '20', feita: true }],
      },
    ],
  };
  await AsyncStorage.setItem('@hub/treino-em-andamento', JSON.stringify(serialized));
  jest.setSystemTime(new Date('2026-12-16T11:00:00.000Z'));
  await jest.isolateModulesAsync(async () => {
    const fresh =
      require('../src/features/fitness/treinoEmAndamento') as typeof import('../src/features/fitness/treinoEmAndamento');
    const restored = await fresh.startWorkout({ titulo: 'ignorado', exercicios: [] });
    expect(restored?.id).toBe('restored');
    expect(fresh.getSnapshot().treino?.exercicios[0].id).toBe('e1');
    expect(fresh.getSnapshot().treino?.pausas).toEqual(serialized.pausas);
    expect(fresh.getSnapshot().activeSeconds).toBe(3000);
  });
});

test('conta tempo ativo com pausa e retomada e limita em 12 horas', async () => {
  await startWorkout({ titulo: 'A', exercicios: [] });
  jest.setSystemTime(new Date('2026-12-16T10:59:59.000Z'));
  jest.advanceTimersByTime(1000);
  expect(getSnapshot().activeSeconds).toBe(3600);
  await pauseWorkout();
  jest.setSystemTime(new Date('2026-12-16T12:00:00.000Z'));
  await resumeWorkout();
  jest.setSystemTime(new Date('2026-12-16T12:29:59.000Z'));
  jest.advanceTimersByTime(1000);
  expect(getSnapshot().activeSeconds).toBe(5400);
});

test('o cálculo ativo aplica o limite de 12 horas', () => {
  const inicio = new Date('2026-12-16T00:00:00.000Z').toISOString();
  expect(
    cappedActiveSeconds({ inicio, pausas: [] }, new Date('2026-12-16T13:00:00.000Z').getTime()),
  ).toBe(12 * 60 * 60);
});

test('bloqueia treino quando há sessão e sessão quando há treino', async () => {
  expect(await startActiveSession({ tipo: 'ACADEMIA' })).not.toBeNull();
  expect(await startWorkout({ titulo: 'A', exercicios: [] })).toBeNull();
  await clearActiveSession();
  await clearWorkout();
  expect(await startWorkout({ titulo: 'A', exercicios: [] })).not.toBeNull();
  expect(getActivityLock()).toBe('workout');
  expect(await startActiveSession({ tipo: 'ACADEMIA' })).toBeNull();
});
