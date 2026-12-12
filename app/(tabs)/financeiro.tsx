import { StyleSheet } from 'react-native';
import { Card, Screen, ScreenTitle, Text } from '../../src/components';
import { spacing } from '../../src/theme/tokens';

export default function FinanceScreen() {
  return (
    <Screen>
      <ScreenTitle title="Financeiro" />
      <Card variant="strong" style={styles.card}>
        <Text variant="body" tone="secondary">
          Nenhum lançamento registrado.
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({ card: { marginTop: spacing[6] } });
