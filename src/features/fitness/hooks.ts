import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { request, requestVoid } from '../../api/client';
import type {
  Equipamento,
  Exercicio,
  ExercicioRequest,
  ExerciciosPage,
  Ficha,
  FichaRequest,
  FichaResumo,
  GrupoMuscular,
  TreinoRealizado,
  TreinoResumo,
  ExercicioEvolucao,
  UltimoTreino,
} from '../../api/types';
import { queryKeys } from '../../api/queryKeys';

export type ExercicioFilters = { busca?: string; grupo?: GrupoMuscular; equipamento?: Equipamento };

const queryString = (filters: ExercicioFilters, page: number) => {
  const params = new URLSearchParams({ pagina: String(page), tamanho: '30' });
  if (filters.busca) params.set('busca', filters.busca);
  if (filters.grupo) params.set('grupo', filters.grupo);
  if (filters.equipamento) params.set('equipamento', filters.equipamento);
  return `?${params.toString()}`;
};

export function useExercicios(filters: ExercicioFilters = {}) {
  return useInfiniteQuery({
    queryKey: queryKeys.exercicios(filters),
    queryFn: ({ pageParam }) =>
      request<ExerciciosPage>('GET', `/exercicios${queryString(filters, pageParam)}`),
    initialPageParam: 0,
    getNextPageParam: (last) =>
      last.pagina * last.tamanho + last.itens.length < last.total ? last.pagina + 1 : undefined,
  });
}

export function useExercicio(id?: string) {
  return useQuery({
    queryKey: queryKeys.exercicio(id ?? ''),
    queryFn: () => request<Exercicio>('GET', `/exercicios/${id}`),
    enabled: Boolean(id),
  });
}
export function useFichas(enabled = true) {
  return useQuery({
    queryKey: queryKeys.fichas,
    queryFn: () => request<FichaResumo[]>('GET', '/treinos'),
    enabled,
  });
}
export function useFicha(id?: string) {
  return useQuery({
    queryKey: queryKeys.ficha(id ?? ''),
    queryFn: () => request<Ficha>('GET', `/treinos/${id}`),
    enabled: Boolean(id),
  });
}

export function useUltimoTreino(id?: string) {
  return useQuery({
    queryKey: queryKeys.ultimoTreino(id ?? ''),
    queryFn: () => request<UltimoTreino>('GET', `/treinos/${id}/ultimo`),
    enabled: Boolean(id),
  });
}

export function useTreinoRealizado(id?: string) {
  return useQuery({
    queryKey: queryKeys.treinoRealizado(id ?? ''),
    queryFn: () => request<TreinoRealizado>('GET', `/treinos/sessoes/${id}`),
    enabled: Boolean(id),
  });
}

export function useResumoTreinos(mes: string) {
  return useQuery({
    queryKey: queryKeys.resumoTreinos(mes),
    queryFn: () => request<TreinoResumo>('GET', `/treinos/resumo?mes=${mes}`),
  });
}

export function useEvolucaoExercicio(id: string | undefined, meses: number) {
  return useQuery({
    queryKey: queryKeys.evolucaoExercicio(id ?? '', meses),
    queryFn: () =>
      request<ExercicioEvolucao>('GET', `/treinos/exercicios/${id}/evolucao?meses=${meses}`),
    enabled: Boolean(id),
  });
}

function invalidateFichas(client: ReturnType<typeof useQueryClient>, id?: string) {
  return Promise.all([
    client.invalidateQueries({ queryKey: queryKeys.fichas }),
    ...(id ? [client.invalidateQueries({ queryKey: queryKeys.ficha(id) })] : []),
  ]);
}
export function useCreateFicha() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: FichaRequest) => request<Ficha>('POST', '/treinos', { body }),
    onSuccess: () => invalidateFichas(client),
  });
}
export function useUpdateFicha() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: FichaRequest }) =>
      request<Ficha>('PUT', `/treinos/${id}`, { body }),
    onSuccess: (_data, vars) => invalidateFichas(client, vars.id),
  });
}
export function useDeleteFicha() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => requestVoid('DELETE', `/treinos/${id}`),
    onSuccess: (_data, id) => invalidateFichas(client, id),
  });
}
export function useCreateExercicio() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: ExercicioRequest) => request<Exercicio>('POST', '/exercicios', { body }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['fitness', 'exercicios'] }),
  });
}
export function useUpdateExercicio() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: ExercicioRequest }) =>
      request<Exercicio>('PUT', `/exercicios/${id}`, { body }),
    onSuccess: (_data, vars) =>
      Promise.all([
        client.invalidateQueries({ queryKey: ['fitness', 'exercicios'] }),
        client.invalidateQueries({ queryKey: queryKeys.exercicio(vars.id) }),
      ]),
  });
}
export function useDeleteExercicio() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => requestVoid('DELETE', `/exercicios/${id}`),
    onSuccess: () => client.invalidateQueries({ queryKey: ['fitness', 'exercicios'] }),
  });
}

export const useCreateTreino = useCreateFicha;
export const useUpdateTreino = useUpdateFicha;
export const useDeleteTreino = useDeleteFicha;
