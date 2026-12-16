import { buildWorkoutPayload } from '../src/features/fitness/treinoUtils';
import { buildWorkoutExercises } from '../src/features/fitness/treinoEmAndamento';

test('constrói resumo somente com séries feitas e converte vírgula', () => {
  const treino = {
    id: 't1',
    titulo: 'A',
    inicio: '2026-12-16T10:00:00Z',
    status: 'running' as const,
    pausas: [],
    exercicios: [
      {
        id: 'e1',
        nome: 'Supino',
        grupoMuscular: 'PEITO' as const,
        imagem: null,
        series: [
          { repeticoes: '10', cargaKg: '20,5', feita: true },
          { repeticoes: '8', cargaKg: '20', feita: false },
        ],
      },
    ],
  };
  const result = buildWorkoutPayload(treino, '2026-12-16T11:00:00Z', '');
  expect(result.body?.exercicios).toEqual([
    { exercicioId: 'e1', series: [{ repeticoes: 10, cargaKg: 20.5 }] },
  ]);
  expect(result.body?.duracaoSegundos).toBe(3600);
});

test('pré-preenche exercícios da ficha e inicia treino livre vazio', () => {
  expect(
    buildWorkoutExercises([{ id: 'e1', nome: 'Supino', grupoMuscular: 'PEITO', imagem: null }])[0]
      .series,
  ).toHaveLength(3);
});
