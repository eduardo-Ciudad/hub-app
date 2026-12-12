import type { Modulo, TipoSessao } from '../../api/types';
export const sessionTypes: { tipo: TipoSessao; modulo: Modulo; title: string; meta: string }[] = [
  { tipo: 'CORRIDA', modulo: 'FITNESS', title: 'Corrida', meta: 'Fitness · com distância' },
  { tipo: 'ACADEMIA', modulo: 'FITNESS', title: 'Academia', meta: 'Fitness' },
  { tipo: 'OUTRO_TREINO', modulo: 'FITNESS', title: 'Outro treino', meta: 'Fitness' },
  { tipo: 'ESTUDO', modulo: 'ESTUDO', title: 'Estudo', meta: 'Estudo' },
];
export const sessionTitle = (tipo: TipoSessao) =>
  sessionTypes.find((item) => item.tipo === tipo)?.title ?? tipo;
export const sessionModule = (tipo: TipoSessao) =>
  tipo === 'ESTUDO' ? ('ESTUDO' as const) : ('FITNESS' as const);
export function parseDistance(value: string) {
  const normalized = value.trim().replace(',', '.');
  if (!normalized || !/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const n = Number(normalized);
  return n > 0 && n <= 300 ? n : null;
}
