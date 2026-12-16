export const queryKeys = {
  feed: ['feed'] as const,
  compromissos: ['compromissos'] as const,
  refeicoes: ['refeicoes'] as const,
  saldo: ['financeiro', 'saldo'] as const,
  resumoFinanceiro: (mes: string) => ['financeiro', 'resumo', mes] as const,
  transacoes: (mes: string) => ['financeiro', 'transacoes', mes] as const,
  sessoes: (mes: string, modulo: string) => ['sessoes', 'lista', mes, modulo] as const,
  resumoSessoes: (mes: string, modulo: string) => ['sessoes', 'resumo', mes, modulo] as const,
  exercicios: (filtros: Record<string, string | undefined> = {}) =>
    ['fitness', 'exercicios', filtros] as const,
  exercicio: (id: string) => ['fitness', 'exercicio', id] as const,
  fichas: ['fitness', 'fichas'] as const,
  ficha: (id: string) => ['fitness', 'ficha', id] as const,
  ultimoTreino: (id: string) => ['fitness', 'ultimo-treino', id] as const,
  treinoRealizado: (id: string) => ['fitness', 'treino-realizado', id] as const,
  resumoTreinos: (mes: string) => ['fitness', 'resumo-treinos', mes] as const,
  evolucaoExercicio: (id: string, meses: number) =>
    ['fitness', 'evolucao-exercicio', id, meses] as const,
};

export const { feed: feedKey, compromissos: compromissosKey, refeicoes: refeicoesKey } = queryKeys;
