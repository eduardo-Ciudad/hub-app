import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { request, requestVoid } from '../../api/client';
import type {
  CompromissoRequest,
  CompromissoResponse,
  RefeicaoRequest,
  RefeicaoResponse,
} from '../../api/types';
import { useToast } from '../../components/Toast';
import { compromissosKey, feedKey, refeicoesKey } from '../../api/queryKeys';

const sortByTime = <T extends { horario: string | null }>(items: T[], name: (item: T) => string) =>
  [...items].sort(
    (a, b) =>
      (a.horario ? 0 : 1) - (b.horario ? 0 : 1) ||
      (a.horario ?? '').localeCompare(b.horario ?? '') ||
      name(a).localeCompare(name(b), 'pt-BR'),
  );
export function useCompromissos() {
  const query = useQuery({
    queryKey: compromissosKey,
    queryFn: () => request<CompromissoResponse[]>('GET', '/compromissos'),
  });
  return { ...query, data: sortByTime(query.data ?? [], (item) => item.titulo) };
}
export function useRefeicoes() {
  const query = useQuery({
    queryKey: refeicoesKey,
    queryFn: () => request<RefeicaoResponse[]>('GET', '/refeicoes'),
  });
  return { ...query, data: sortByTime(query.data ?? [], (item) => item.nome) };
}
function invalidate(queryClient: ReturnType<typeof useQueryClient>, key: readonly string[]) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: key }),
    queryClient.invalidateQueries({ queryKey: feedKey }),
  ]);
}
export function useCreateCompromisso() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CompromissoRequest) =>
      request<CompromissoResponse>('POST', '/compromissos', { body }),
    onSuccess: () => invalidate(qc, compromissosKey),
  });
}
export function useUpdateCompromisso() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: CompromissoRequest }) =>
      request<CompromissoResponse>('PUT', `/compromissos/${id}`, { body }),
    onSuccess: () => invalidate(qc, compromissosKey),
  });
}
export function useToggleCompromisso() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: ({ id, ativo }: { id: string; ativo: boolean }) =>
      requestVoid('PATCH', `/compromissos/${id}/ativo`, { body: { ativo } }),
    onMutate: async ({ id, ativo }) => {
      const previous = qc.getQueryData<CompromissoResponse[]>(compromissosKey);
      qc.setQueryData(compromissosKey, (items: CompromissoResponse[] | undefined) =>
        items?.map((item) => (item.id === id ? { ...item, ativo } : item)),
      );
      await qc.cancelQueries({ queryKey: compromissosKey });
      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) qc.setQueryData(compromissosKey, context.previous);
      toast.show({
        message: error instanceof Error ? error.message : 'Não foi possível atualizar.',
        tone: 'error',
      });
    },
    onSettled: () => invalidate(qc, compromissosKey),
  });
}
export function useDeleteCompromisso() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => requestVoid('DELETE', `/compromissos/${id}`),
    onSuccess: () => invalidate(qc, compromissosKey),
  });
}
export function useCreateRefeicao() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: RefeicaoRequest) =>
      request<RefeicaoResponse>('POST', '/refeicoes', { body }),
    onSuccess: () => invalidate(qc, refeicoesKey),
  });
}
export function useUpdateRefeicao() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: RefeicaoRequest }) =>
      request<RefeicaoResponse>('PUT', `/refeicoes/${id}`, { body }),
    onSuccess: () => invalidate(qc, refeicoesKey),
  });
}
export function useToggleRefeicao() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: ({ id, ativa }: { id: string; ativa: boolean }) =>
      requestVoid('PATCH', `/refeicoes/${id}/ativa`, { body: { ativa } }),
    onMutate: async ({ id, ativa }) => {
      await qc.cancelQueries({ queryKey: refeicoesKey });
      const previous = qc.getQueryData<RefeicaoResponse[]>(refeicoesKey);
      qc.setQueryData(refeicoesKey, (items: RefeicaoResponse[] | undefined) =>
        items?.map((item) => (item.id === id ? { ...item, ativa } : item)),
      );
      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) qc.setQueryData(refeicoesKey, context.previous);
      toast.show({
        message: error instanceof Error ? error.message : 'Não foi possível atualizar.',
        tone: 'error',
      });
    },
    onSettled: () => invalidate(qc, refeicoesKey),
  });
}
export function useDeleteRefeicao() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => requestVoid('DELETE', `/refeicoes/${id}`),
    onSuccess: () => invalidate(qc, refeicoesKey),
  });
}
