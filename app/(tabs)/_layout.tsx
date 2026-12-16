import { Tabs, usePathname, useRouter } from 'expo-router';
import { AccessibilityInfo, View } from 'react-native';
import { useEffect, useState } from 'react';
import { TabBar, useToast } from '../../src/components';
import { ActiveSessionBanner } from '../../src/features/sessoes/ActiveSessionBanner';
import { startSyncQueue } from '../../src/features/sessoes/syncQueue';
import { TreinoBanner } from '../../src/features/fitness/TreinoBanner';

export default function TabLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduceMotion(enabled);
    });

    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    return startSyncQueue((detail) => toast.show({ message: detail, tone: 'error' }));
  }, [toast]);

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: { display: 'none' },
          sceneStyle: { backgroundColor: 'transparent' },
          animation: reduceMotion ? 'none' : 'fade',
        }}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="atividades" />
        <Tabs.Screen name="fitness" />
        <Tabs.Screen name="financeiro" />
        <Tabs.Screen name="rotina" />
      </Tabs>
      <ActiveSessionBanner />
      <TreinoBanner />
      <TabBar
        activeRoute={pathname === '/' ? '/' : pathname}
        onNavigate={(route) => router.replace(route as never)}
      />
    </View>
  );
}
