import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { request, requestVoid } from '../../api/client';
import { queryKeys } from '../../api/queryKeys';
import type {
  ResumoFinanceiro,
  SaldoResponse,
  TransacaoRequest,
  TransacaoResponse,
} from '../../api/types';

export function useFinanceiro(month: string) {
  const saldo = useQuery({
    queryKey: queryKeys.saldo,
    queryFn: () => request<SaldoResponse>('GET', '/financeiro/saldo'),
  });
  const resumo = useQuery({
    queryKey: queryKeys.resumoFinanceiro(month),
    queryFn: () => request<ResumoFinanceiro>('GET', `/financeiro/resumo?mes=${month}`),
  });
  const transacoes = useQuery({
    queryKey: queryKeys.transacoes(month),
    queryFn: () => request<TransacaoResponse[]>('GET', `/financeiro/transacoes?mes=${month}`),
  });
  return { saldo, resumo, transacoes };
}

async function invalidateFinanceiro(qc: ReturnType<typeof useQueryClient>, month: string) {
  await Promise.all([
    qc.invalidateQueries({ queryKey: queryKeys.saldo }),
    qc.invalidateQueries({ queryKey: queryKeys.resumoFinanceiro(month) }),
    qc.invalidateQueries({ queryKey: queryKeys.transacoes(month) }),
    qc.invalidateQueries({ queryKey: queryKeys.feed }),
  ]);
}

export function useCreateTransacao(month: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: TransacaoRequest) =>
      request<TransacaoResponse>('POST', '/financeiro/transacoes', { body }),
    onSuccess: () => invalidateFinanceiro(qc, month),
  });
}
export function useUpdateTransacao(month: string, originalMonth = month) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: TransacaoRequest }) =>
      request<TransacaoResponse>('PUT', `/financeiro/transacoes/${id}`, { body }),
    onSuccess: () =>
      Promise.all([
        invalidateFinanceiro(qc, month),
        originalMonth === month ? Promise.resolve() : invalidateFinanceiro(qc, originalMonth),
      ]),
  });
}
export function useDeleteTransacao(month: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => requestVoid('DELETE', `/financeiro/transacoes/${id}`),
    onSuccess: () => invalidateFinanceiro(qc, month),
  });
}
