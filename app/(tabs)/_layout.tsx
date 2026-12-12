import { Tabs, usePathname, useRouter } from 'expo-router';
import { AccessibilityInfo, View } from 'react-native';
import { useEffect, useState } from 'react';
import { TabBar } from '../../src/components';
import { ActiveSessionBanner } from '../../src/features/sessoes/ActiveSessionBanner';

export default function TabLayout() {
  const router = useRouter();
  const pathname = usePathname();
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
        <Tabs.Screen name="financeiro" />
        <Tabs.Screen name="rotina" />
      </Tabs>
      <ActiveSessionBanner />
      <TabBar
        activeRoute={pathname === '/' ? '/' : pathname}
        onNavigate={(route) => router.replace(route as never)}
      />
    </View>
  );
}
