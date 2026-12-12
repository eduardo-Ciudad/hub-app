import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { ApiError } from '../../src/api/client';
import {
  Button,
  Card,
  Icon,
  Screen,
  Text,
  TextField,
  VisibilityButton,
} from '../../src/components';
import { useAuth } from '../../src/auth/AuthProvider';
import { radius, spacing } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';

type FieldErrors = { email?: string; senha?: string };

export default function LoginScreen() {
  const { signIn } = useAuth();
  const { colors } = useTheme();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [generalError, setGeneralError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit() {
    const nextErrors: FieldErrors = {
      email: email.trim() ? undefined : 'Informe o e-mail',
      senha: senha ? undefined : 'Informe a senha',
    };
    setFieldErrors(nextErrors);
    setGeneralError(undefined);
    if (nextErrors.email || nextErrors.senha) return;

    setSubmitting(true);
    try {
      await signIn(email.trim(), senha);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setGeneralError('E-mail ou senha inválidos');
      } else if (
        error instanceof ApiError &&
        (error.kind === 'network' || error.kind === 'timeout')
      ) {
        setGeneralError('Sem conexão com o servidor. Confira se o backend está no ar.');
      } else if (error instanceof ApiError && error.status === 400 && error.campos) {
        setFieldErrors({
          email: error.campos.email,
          senha: error.campos.senha,
        });
      } else {
        setGeneralError(error instanceof ApiError ? error.message : 'Não foi possível entrar.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboard}
      >
        <View style={styles.form}>
          <View style={styles.intro}>
            <Text variant="display">Hub</Text>
            <Text variant="body" tone="secondary">
              Sua rotina num lugar só.
            </Text>
          </View>
          <Card style={styles.card}>
            <TextField
              label="E-mail"
              placeholder="nome@email.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              editable={!submitting}
              error={fieldErrors.email}
            />
            <TextField
              label="Senha"
              value={senha}
              onChangeText={setSenha}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              textContentType="password"
              returnKeyType="go"
              editable={!submitting}
              error={fieldErrors.senha}
              rightSlot={
                <VisibilityButton
                  visible={showPassword}
                  onPress={() => setShowPassword((visible) => !visible)}
                />
              }
              onSubmitEditing={() => void submit()}
            />
            {generalError && (
              <View accessible accessibilityRole="alert" style={styles.generalError}>
                <Icon name="circle-alert" size={16} color={colors.category.reminder} />
                <Text variant="label" style={{ color: colors.category.reminder }}>
                  {generalError}
                </Text>
              </View>
            )}
            <Button
              label={submitting ? 'Entrando…' : 'Entrar'}
              onPress={() => void submit()}
              disabled={submitting}
              loading={submitting}
            />
          </Card>
          <Text variant="caption" tone="secondary" style={styles.footnote}>
            Depois do primeiro acesso, o Hub não pede senha por 30 dias.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  keyboard: { flex: 1 },
  form: { flex: 1, justifyContent: 'flex-end' },
  intro: { paddingHorizontal: spacing[1], marginBottom: spacing[8], gap: spacing[2] },
  card: {
    paddingTop: spacing[5],
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[4],
    gap: spacing[4],
    borderRadius: radius.card,
  },
  generalError: { flexDirection: 'row', alignItems: 'center', gap: spacing[1] },
  footnote: { textAlign: 'center', marginTop: spacing[4], marginBottom: spacing[4] },
});
