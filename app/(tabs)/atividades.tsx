import { StyleSheet } from 'react-native';
import { Card, Screen, ScreenTitle, Text } from '../../src/components';
import { spacing } from '../../src/theme/tokens';

export default function ActivitiesScreen() {
  return (
    <Screen>
      <ScreenTitle title="Atividades" />
      <Card style={styles.card}>
        <Text variant="body" tone="secondary">
          Nenhuma atividade registrada.
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({ card: { marginTop: spacing[6] } });
