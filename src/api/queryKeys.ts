export const queryKeys = {
  feed: ['feed'] as const,
  compromissos: ['compromissos'] as const,
  refeicoes: ['refeicoes'] as const,
  saldo: ['financeiro', 'saldo'] as const,
  resumoFinanceiro: (mes: string) => ['financeiro', 'resumo', mes] as const,
  transacoes: (mes: string) => ['financeiro', 'transacoes', mes] as const,
  sessoes: (mes: string, modulo: string) => ['sessoes', 'lista', mes, modulo] as const,
  resumoSessoes: (mes: string, modulo: string) => ['sessoes', 'resumo', mes, modulo] as const,
};

export const {
  feed: feedKey,
  compromissos: compromissosKey,
  refeicoes: refeicoesKey,
} = queryKeys;
