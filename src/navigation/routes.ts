import type { TipoSessao } from '../api/types';
type SessionModule = 'FITNESS' | 'ESTUDO';
const query = (params: Record<string, string | undefined>): '' | `?${string}` => {
  const entries = Object.entries(params).filter(
    (entry): entry is [string, string] => entry[1] !== undefined,
  );
  return entries.length
    ? `?${entries.map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`).join('&')}`
    : '';
};
export function sessaoNova(
  params: { modulo?: SessionModule; compromissoId?: string; titulo?: string } = {},
) {
  return `/sessao/nova${query(params)}` as const;
}
export function sessaoCronometro(params: {
  tipo: TipoSessao;
  compromissoId?: string;
  titulo?: string;
}) {
  return `/sessao/cronometro${query(params)}` as const;
}
export function sessaoSalvar() {
  return '/sessao/salvar' as const;
}
export function lancamentoNovo(
  params: { tipo?: 'ENTRADA' | 'SAIDA'; id?: string; mes?: string } = {},
) {
  return `/lancamento/novo${query(params)}` as const;
}
