import { buildWorkoutExercises } from '../src/features/fitness/treinoEmAndamento';
import { buildWorkoutPayload, parseWorkoutDecimal } from '../src/features/fitness/treinoUtils';
import type { TreinoEmAndamento } from '../src/api/types';

describe('treino fitness', () => {
  it('pré-preenche séries e cria três séries para exercício nunca feito', () => {
    const result = buildWorkoutExercises([
      {
        id: 'a',
        nome: 'Supino',
        grupoMuscular: 'PEITO',
        imagem: null,
        ultimaVez: null,
        series: [],
      },
      {
        id: 'b',
        nome: 'Remada',
        grupoMuscular: 'DORSAIS',
        imagem: null,
        ultimaVez: null,
        series: [{ repeticoes: 10, cargaKg: 40 }],
      },
    ]);
    expect(result[0].series).toHaveLength(3);
    expect(result[1].series[0]).toMatchObject({ repeticoes: 10, cargaKg: 40, feita: false });
  });

  it('monta o POST apenas com séries feitas e aceita vírgula decimal', () => {
    const treino: TreinoEmAndamento = {
      id: 'session',
      fichaId: 'ficha',
      titulo: 'A',
      inicio: '2026-12-12T10:00:00.000Z',
      pausas: [],
      status: 'running',
      exercicios: [
        {
          id: 'ex',
          nome: 'Supino',
          grupoMuscular: 'PEITO',
          imagem: null,
          series: [
            { repeticoes: '10', cargaKg: '42,5', feita: true },
            { repeticoes: '9', cargaKg: '42', feita: false },
          ],
        },
      ],
    };
    const result = buildWorkoutPayload(treino, '2026-12-12T10:10:00.000Z');
    expect(result.body?.exercicios).toEqual([
      { exercicioId: 'ex', series: [{ repeticoes: 10, cargaKg: 42.5 }] },
    ]);
    expect(parseWorkoutDecimal('42,5')).toBe(42.5);
  });

  it('rejeita três casas decimais e exercícios sem série feita', () => {
    const treino: TreinoEmAndamento = {
      id: 'session',
      titulo: 'Livre',
      inicio: '2026-12-12T10:00:00.000Z',
      pausas: [],
      status: 'running',
      exercicios: [
        {
          id: 'ex',
          nome: 'Supino',
          grupoMuscular: 'PEITO',
          imagem: null,
          series: [{ repeticoes: '10', cargaKg: '42,555', feita: true }],
        },
      ],
    };
    expect(buildWorkoutPayload(treino).error).toMatch(/no máximo 2 casas/);
    treino.exercicios[0].series[0].cargaKg = '42';
    treino.exercicios[0].series[0].feita = false;
    expect(buildWorkoutPayload(treino).error).toMatch(/uma série/);
  });
});
