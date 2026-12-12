import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { TextField, VisibilityButton } from '../src/components/TextField';
import { ThemeProvider } from '../src/theme/ThemeProvider';

async function renderField(props: React.ComponentProps<typeof TextField>) {
  return render(
    <ThemeProvider>
      <TextField {...props} />
    </ThemeProvider>,
  );
}

test('TextField mostra erro e esconde ajuda quando há erro', async () => {
  const view = await renderField({
    label: 'E-mail',
    help: 'Usaremos seu e-mail para entrar.',
    error: 'Informe o e-mail',
  });

  expect(view.getByRole('alert')).toBeTruthy();
  expect(view.getByText('Informe o e-mail')).toBeTruthy();
  expect(view.queryByText('Usaremos seu e-mail para entrar.')).toBeNull();
});

test('TextField mostra ajuda quando não há erro', async () => {
  const view = await renderField({
    label: 'E-mail',
    help: 'Usaremos seu e-mail para entrar.',
  });

  expect(view.getByText('Usaremos seu e-mail para entrar.')).toBeTruthy();
});

test('ícone de senha alterna secureTextEntry', async () => {
  function PasswordField() {
    const [visible, setVisible] = React.useState(false);
    return (
      <TextField
        label="Senha"
        secureTextEntry={!visible}
        rightSlot={
          <VisibilityButton visible={visible} onPress={() => setVisible((value) => !value)} />
        }
      />
    );
  }
  const view = await render(
    <ThemeProvider>
      <PasswordField />
    </ThemeProvider>,
  );
  const button = view.getByRole('button', { name: 'Mostrar senha' });
  expect(view.getByLabelText('Senha').props.secureTextEntry).toBe(true);

  await fireEvent.press(button);
  expect(view.getByLabelText('Senha').props.secureTextEntry).toBe(false);
});
