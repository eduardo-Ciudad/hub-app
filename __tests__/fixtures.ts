import type { FeedResponse } from '../src/api/types';
import { todayLocalDate } from '../src/lib/dates';

export function minimalFeed(): FeedResponse {
  return {
    saudacao: 'Bom dia',
    nome: 'Eduardo',
    data: todayLocalDate(),
    diaDaSemana: 'MONDAY',
    progresso: { concluidos: 0, total: 0 },
    compromissos: [],
    refeicoes: [],
    atividadeDoDia: { sessoes: 0, minutosFitness: 0, minutosEstudo: 0 },
    financeiro: { saldo: 0, entradasDoMes: 0, saidasDoMes: 0 },
  };
}
