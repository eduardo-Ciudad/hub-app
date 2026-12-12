import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Button, IconButton, ItemCard, Screen, ScreenTitle } from '../../src/components';
import { sessaoCronometro } from '../../src/navigation/routes';
import { useActiveSession } from '../../src/features/sessoes/activeSession';
import { sessionTypes } from '../../src/features/sessoes/utils';
import type { Modulo, TipoSessao } from '../../src/api/types';

export default function NovaSessao() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    modulo?: Modulo;
    compromissoId?: string;
    titulo?: string;
  }>();
  const active = useActiveSession();
  const allowed = useMemo(
    () => sessionTypes.filter((item) => !params.modulo || item.modulo === params.modulo),
    [params.modulo],
  );
  const [tipo, setTipo] = useState<TipoSessao | undefined>(allowed[0]?.tipo);
  const selectedTipo = allowed.some((item) => item.tipo === tipo) ? tipo : allowed[0]?.tipo;

  useEffect(() => {
    if (!active.hydrated || !active.session) return;
    router.replace(
      sessaoCronometro({
        tipo: active.session.tipo,
        compromissoId: active.session.compromissoId,
        titulo: active.session.titulo,
      }),
    );
  }, [active.hydrated, active.session, router]);

  if (!active.hydrated || active.session) return null;

  return (
    <Screen
      footer={
        <Button
          label="Iniciar"
          icon="play"
          disabled={!selectedTipo}
          onPress={async () => {
            if (!selectedTipo) return;
            await active.start({
              tipo: selectedTipo,
              compromissoId: params.compromissoId,
              titulo: params.titulo,
            });
            router.replace(
              sessaoCronometro({
                tipo: selectedTipo,
                compromissoId: params.compromissoId,
                titulo: params.titulo,
              }),
            );
          }}
        />
      }
    >
      <View style={{ gap: 8 }}>
        <IconButton name="x" accessibilityLabel="Fechar" onPress={() => router.back()} />
        <ScreenTitle title="Nova sessão" subtitle="O que você vai fazer agora?" />
        <View accessibilityRole="radiogroup" style={{ gap: 12, marginTop: 24 }}>
          {allowed.map((item) => (
            <ItemCard
              key={item.tipo}
              category={item.modulo}
              title={item.title}
              meta={item.meta}
              action="radio"
              selected={tipo === item.tipo}
              onPress={() => setTipo(item.tipo)}
            />
          ))}
        </View>
      </View>
    </Screen>
  );
}
