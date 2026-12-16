import type { TreinoEmAndamento, TreinoSessaoRequest } from '../../api/types';
import { cappedActiveSeconds } from '../sessoes/timing';

export function parseWorkoutDecimal(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === '') return null;
  const text = String(value).trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(text)) return null;
  const decimals = text.split('.')[1]?.length ?? 0;
  if (decimals > 2) return null;
  const parsed = Number(text);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 1000 ? parsed : null;
}

export function buildWorkoutPayload(
  treino: TreinoEmAndamento,
  fim = new Date().toISOString(),
  observacao?: string,
): { body?: TreinoSessaoRequest; error?: string } {
  if (!treino.exercicios.length) return { error: 'Adicione pelo menos um exercício.' };
  if (treino.exercicios.length > 30) return { error: 'O treino pode ter no máximo 30 exercícios.' };
  if (new Set(treino.exercicios.map((item) => item.id)).size !== treino.exercicios.length)
    return { error: 'Não é possível repetir exercícios no treino.' };
  const exercicios: TreinoSessaoRequest['exercicios'] = [];
  for (const exercicio of treino.exercicios) {
    if (exercicio.series.length > 20)
      return { error: 'Cada exercício pode ter no máximo 20 séries.' };
    const series: { repeticoes: number; cargaKg?: number }[] = [];
    for (const serie of exercicio.series) {
      if (!serie.feita) continue;
      const repeticoes = Number(String(serie.repeticoes).trim());
      if (!Number.isInteger(repeticoes) || repeticoes < 1 || repeticoes > 100)
        return { error: 'As repetições devem ser números inteiros entre 1 e 100.' };
      const carga = parseWorkoutDecimal(serie.cargaKg);
      if (serie.cargaKg !== '' && serie.cargaKg !== null && carga === null)
        return { error: 'A carga deve estar entre 0 e 1000 kg, com no máximo 2 casas decimais.' };
      series.push(carga === null ? { repeticoes } : { repeticoes, cargaKg: carga });
    }
    if (series.length) exercicios.push({ exercicioId: exercicio.id, series });
  }
  if (!exercicios.length) return { error: 'Marque pelo menos uma série feita antes de finalizar.' };
  return {
    body: {
      id: treino.id,
      ...(treino.fichaId ? { fichaId: treino.fichaId } : {}),
      inicio: treino.inicio,
      fim,
      duracaoSegundos: cappedActiveSeconds(treino, new Date(fim).getTime()),
      ...(observacao?.trim() ? { observacao: observacao.trim() } : {}),
      exercicios,
    },
  };
}
