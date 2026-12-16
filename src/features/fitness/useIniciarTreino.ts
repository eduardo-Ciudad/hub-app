import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ApiError, request } from '../../api/client';
import type { FichaResumo, UltimoTreino } from '../../api/types';
import { queryKeys } from '../../api/queryKeys';
import { useToast } from '../../components';
import { useActiveSession } from '../sessoes/activeSession';
import { buildWorkoutExercises, useWorkout } from './treinoEmAndamento';

function errorMessage(error: unknown) {
  return error instanceof ApiError && error.message
    ? error.message
    : 'Não deu para atualizar. Verifique sua conexão e tente novamente.';
}

export function useIniciarTreino(onClose: () => void) {
  const client = useQueryClient();
  const router = useRouter();
  const toast = useToast();
  const workout = useWorkout();
  const activeSession = useActiveSession();

  const blocked = useCallback(() => {
    if (!activeSession.session) return false;
    toast.show({
      message: 'Finalize o cronômetro atual antes de iniciar um treino.',
      tone: 'info',
    });
    return true;
  }, [activeSession.session, toast]);

  const startFree = useCallback(async () => {
    if (blocked()) return;
    const started = await workout.start({ titulo: 'Treino livre', exercicios: [] });
    if (started) {
      onClose();
      router.push('/treino/andamento' as never);
    }
  }, [blocked, onClose, router, workout]);

  const startFicha = useCallback(
    async (ficha: FichaResumo) => {
      if (blocked()) return;
      try {
        const ultimo = await client.fetchQuery({
          queryKey: queryKeys.ultimoTreino(ficha.id),
          queryFn: () => request<UltimoTreino>('GET', `/treinos/${ficha.id}/ultimo`),
        });
        const started = await workout.start({
          fichaId: ficha.id,
          titulo: ficha.titulo,
          exercicios: buildWorkoutExercises(ultimo.exercicios),
        });
        if (started) {
          onClose();
          router.push('/treino/andamento' as never);
        }
      } catch (error) {
        toast.show({ tone: 'error', message: errorMessage(error) });
      }
    },
    [blocked, client, onClose, router, toast, workout],
  );

  return { activeSession: activeSession.session, startFree, startFicha };
}
