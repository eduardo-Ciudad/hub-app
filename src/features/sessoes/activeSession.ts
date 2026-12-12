import type { TipoSessao, UUID } from '../../api/types';
export type ActiveSession = {
  id: UUID;
  tipo: TipoSessao;
  compromissoId?: UUID;
  titulo?: string;
  inicio: string;
  pausas: { inicio: string; fim?: string }[];
  status: 'running' | 'paused';
};
export function useActiveSession(): { session: ActiveSession | null; pendingSync: number } {
  return { session: null, pendingSync: 0 };
}
