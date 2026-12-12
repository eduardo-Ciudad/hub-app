import { Alert, StyleSheet, View } from 'react-native';
import {
  Card,
  CategoryIcon,
  IconButton,
  ProgressBar,
  Screen,
  ScreenTitle,
  SectionLabel,
  Text,
} from '../../src/components';
import { useAuth } from '../../src/auth/AuthProvider';
import { spacing } from '../../src/theme/tokens';

export default function TodayScreen() {
  const { user, signOut } = useAuth();
  const firstName = user?.nome.trim().split(/\s+/)[0] ?? 'Eduardo';

  function confirmSignOut() {
    Alert.alert('Sair do Hub?', undefined, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => void signOut() },
    ]);
  }

  return (
    <Screen>
      <View style={styles.header}>
        <ScreenTitle title={'Bom dia, ' + firstName} subtitle="Sábado, 12 de dezembro" />
        <IconButton label="Perfil" onPress={confirmSignOut}>
          <Text variant="label">{firstName.charAt(0).toUpperCase()}</Text>
        </IconButton>
      </View>
      <View style={styles.progress}>
        <Text variant="label" tone="secondary">
          Seu dia 2 de 8
        </Text>
        <ProgressBar value={2} max={8} label="Seu dia 2 de 8" />
      </View>
      <SectionLabel>Manhã</SectionLabel>
      <Card>
        <View style={styles.row}>
          <CategoryIcon category="FITNESS" />
          <Text variant="headline">Treino leve</Text>
        </View>
      </Card>
      <SectionLabel>Noite</SectionLabel>
      <Card>
        <View style={styles.row}>
          <CategoryIcon category="ESTUDO" />
          <Text variant="headline">Leitura</Text>
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  progress: { gap: spacing[2], marginTop: spacing[8] },
  row: { alignItems: 'center', flexDirection: 'row', gap: spacing[3] },
});
