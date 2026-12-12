import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { request, requestVoid } from '../../api/client';
import { queryKeys } from '../../api/queryKeys';
import type { Modulo, ResumoSessoes, SessaoRequest, SessaoResponse } from '../../api/types';

export function invalidateSessoes(queryClient: ReturnType<typeof useQueryClient>) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.feed }),
    queryClient.invalidateQueries({ queryKey: ['sessoes'] }),
    queryClient.invalidateQueries({ queryKey: ['sessoes', 'resumo'] }),
  ]);
}

export function useSessoes(mes: string, modulo?: Modulo) {
  const query = new URLSearchParams({ mes });
  if (modulo) query.set('modulo', modulo);
  return useQuery({
    queryKey: queryKeys.sessoes(mes, modulo ?? ''),
    queryFn: () => request<SessaoResponse[]>(`GET`, `/sessoes?${query.toString()}`),
  });
}

export function useResumoSessoes(mes: string, modulo?: Modulo) {
  const query = new URLSearchParams({ mes });
  if (modulo) query.set('modulo', modulo);
  return useQuery({
    queryKey: queryKeys.resumoSessoes(mes, modulo ?? ''),
    queryFn: () => request<ResumoSessoes>(`GET`, `/sessoes/resumo?${query.toString()}`),
  });
}

export function useUpdateSessao() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: string;
      body: Partial<Pick<SessaoRequest, 'titulo' | 'observacao' | 'distanciaKm'>>;
    }) => request<SessaoResponse>('PATCH', `/sessoes/${id}`, { body }),
    onSuccess: () => invalidateSessoes(queryClient),
  });
}

export function useDeleteSessao() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => requestVoid('DELETE', `/sessoes/${id}`),
    onSuccess: () => invalidateSessoes(queryClient),
  });
}
