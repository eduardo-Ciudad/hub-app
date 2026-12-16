import React from 'react';
import * as ReactNative from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Button } from '../src/components/Button';
import { CategoryIcon, categoryIconMap } from '../src/components/CategoryIcon';
import { Icon } from '../src/components/Icon';
import { MonthSwitcher } from '../src/components/MonthSwitcher';
import { ProgressBar } from '../src/components/ProgressBar';
import { TabBar } from '../src/components/TabBar';
import { Text } from '../src/components/Text';
import { ThemeProvider } from '../src/theme/ThemeProvider';
import { useTheme } from '../src/theme/useTheme';
import { getTheme } from '../src/theme/theme';
import { rgbaFromHex } from '../src/theme/tokens';
import { addMonths, currentMonth, formatMonth } from '../src/lib/dates';

afterEach(() => {
  jest.restoreAllMocks();
});

const renderWithTheme = async (ui: React.ReactElement) =>
  render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 320, height: 640 },
        insets: { top: 0, right: 0, bottom: 0, left: 0 },
      }}
    >
      <ThemeProvider>{ui}</ThemeProvider>
    </SafeAreaProvider>,
  );

test('Text aplica família, tamanho e números tabulares', async () => {
  const { getByTestId } = await renderWithTheme(
    <>
      <Text variant="title" testID="title">
        Título
      </Text>
      <Text variant="balance" testID="balance">
        123
      </Text>
    </>,
  );

  expect(getByTestId('title').props.style).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ fontFamily: 'Newsreader_600SemiBold', fontSize: 22 }),
    ]),
  );
  expect(getByTestId('balance').props.style).toEqual(
    expect.arrayContaining([expect.objectContaining({ fontVariant: ['tabular-nums'] })]),
  );
});

test('Text limita escala apenas em timer e balance', async () => {
  const { getByTestId } = await renderWithTheme(
    <>
      <Text variant="timer" testID="timer">
        00:00
      </Text>
      <Text variant="balance" testID="balance">
        R$ 0
      </Text>
      <Text variant="body" testID="body">
        Texto
      </Text>
      <Text variant="title" testID="title">
        Título
      </Text>
    </>,
  );

  expect(getByTestId('timer').props.maxFontSizeMultiplier).toBe(1.3);
  expect(getByTestId('balance').props.maxFontSizeMultiplier).toBe(1.3);
  expect(getByTestId('body').props.maxFontSizeMultiplier).toBeUndefined();
  expect(getByTestId('title').props.maxFontSizeMultiplier).toBeUndefined();
});

test('Icon usa strokeWidth 1.75 por padrão', async () => {
  const { getByTestId } = await renderWithTheme(<Icon name="sun" testID="sun-icon" />);
  expect(getByTestId('sun-icon').props.strokeWidth).toBe(1.75);
});

test('Icon rejeita nomes fora da lista fechada em TypeScript', () => {
  // @ts-expect-error nomes de ícone fora da lista não são aceitos
  const invalidIcon = <Icon name="invalid-icon" />;
  expect(invalidIcon).toBeTruthy();
});

test.each([
  ['FITNESS', 'Dumbbell', 'fitness'],
  ['ESTUDO', 'BookOpen', 'study'],
  ['LEMBRETE', 'Bell', 'reminder'],
  ['OUTRO', 'Ellipsis', 'other'],
  ['ENTRADA', 'ArrowDownLeft', 'in'],
  ['SAIDA', 'ArrowUpRight', 'out'],
] as const)('CategoryIcon mapeia %s', async (category, iconName, colorKey) => {
  jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('dark');
  const { getByTestId } = await renderWithTheme(<CategoryIcon category={category} />);
  const icon = getByTestId(`category-icon-${category}`);
  const theme = getTheme('dark').colors;
  const color =
    colorKey === 'in' || colorKey === 'out' ? theme.finance[colorKey] : theme.category[colorKey];

  expect(icon.props.accessibilityLabel).toBe(iconName);
  expect(icon.props.color).toBe(color);
  expect(getByTestId(`category-${category}`).props.style).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ backgroundColor: rgbaFromHex(color, 0.16) }),
    ]),
  );
  expect(categoryIconMap[category].icon).toBeDefined();
  jest.restoreAllMocks();
});

test('Button chama onPress e disabled não chama', async () => {
  const onPress = jest.fn();
  const view = await renderWithTheme(<Button label="Salvar" onPress={onPress} />);

  await fireEvent.press(view.getByRole('button'));
  expect(onPress).toHaveBeenCalledTimes(1);

  await view.rerender(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 320, height: 640 },
        insets: { top: 0, right: 0, bottom: 0, left: 0 },
      }}
    >
      <ThemeProvider>
        <Button label="Salvar" onPress={onPress} disabled />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
  await fireEvent.press(view.getByRole('button'));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('Button expõe accessibilityRole button', async () => {
  const { getByRole } = await renderWithTheme(<Button label="Salvar" />);
  expect(getByRole('button')).toBeTruthy();
});

test('ProgressBar expõe valor acessível e percentual preenchido', async () => {
  const { getByRole, getByTestId } = await renderWithTheme(
    <ProgressBar value={4} min={0} max={10} label="Progresso" />,
  );
  expect(getByRole('progressbar').props.accessibilityValue).toEqual({ now: 4, min: 0, max: 10 });
  expect(getByTestId('progress-fill').props.style).toEqual(
    expect.arrayContaining([expect.objectContaining({ width: '40%' })]),
  );
});

test('TabBar renderiza cinco abas, marca a ativa e navega', async () => {
  const onNavigate = jest.fn();
  const { getAllByRole, getByRole } = await renderWithTheme(
    <TabBar activeRoute="/atividades" onNavigate={onNavigate} />,
  );
  const tabItems = getAllByRole('tab');

  expect(tabItems).toHaveLength(5);
  expect(tabItems.map((tab) => tab.props.accessibilityState.selected)).toEqual([
    false,
    true,
    false,
    false,
    false,
  ]);
  await fireEvent.press(getByRole('tab', { name: 'Rotina' }));
  expect(onNavigate).toHaveBeenCalledWith('/rotina');
});

test('TabBar usa o glass.chrome do tema ativo como background', async () => {
  jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('dark');
  const { getAllByRole } = await renderWithTheme(
    <TabBar activeRoute="/atividades" onNavigate={jest.fn()} />,
  );
  const root = getAllByRole('tab')[0].parent;

  expect(ReactNative.StyleSheet.flatten(root?.props.style).backgroundColor).toBe(
    getTheme('dark').colors.glass.chrome,
  );
});

test('MonthSwitcher mostra o mês atual e controla a navegação', async () => {
  const month = currentMonth();
  const onChange = jest.fn();
  const { getByRole, getByText } = await renderWithTheme(
    <MonthSwitcher month={month} onChange={onChange} />,
  );

  expect(getByText(formatMonth(month))).toBeTruthy();
  await fireEvent.press(getByRole('button', { name: 'Mês anterior' }));
  expect(onChange).toHaveBeenCalledWith(addMonths(month, -1));
  expect(
    getByRole('button', { name: 'Próximo mês, indisponível' }).props.accessibilityState,
  ).toEqual(expect.objectContaining({ disabled: true }));
});

function ThemeReader() {
  const { name, setForcedTheme } = useTheme();
  return (
    <>
      <ReactNative.Text testID="theme-name">{name}</ReactNative.Text>
      <ReactNative.Pressable testID="force-light" onPress={() => setForcedTheme('light')} />
      <ReactNative.Pressable testID="reset-theme" onPress={() => setForcedTheme(undefined)} />
    </>
  );
}

test.each([
  ['light', 'light'],
  ['dark', 'dark'],
  [null, 'dark'],
] as const)('ThemeProvider segue o sistema %s', async (system, expected) => {
  jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue(system);
  const { getByTestId } = await render(
    <ThemeProvider>
      <ThemeReader />
    </ThemeProvider>,
  );
  expect(getByTestId('theme-name').props.children).toBe(expected);
  jest.restoreAllMocks();
});

test('ThemeProvider permite forçar e depois voltar ao sistema', async () => {
  jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('dark');
  const { getByTestId } = await render(
    <ThemeProvider>
      <ThemeReader />
    </ThemeProvider>,
  );

  await fireEvent.press(getByTestId('force-light'));
  expect(getByTestId('theme-name').props.children).toBe('light');
  await fireEvent.press(getByTestId('reset-theme'));
  expect(getByTestId('theme-name').props.children).toBe('dark');
  jest.restoreAllMocks();
});
