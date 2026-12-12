import { cleanup } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

process.env.EXPO_PUBLIC_API_URL = 'http://test.local';

jest.mock('expo-secure-store', () => {
  const values = new Map<string, string>();
  return {
    getItemAsync: jest.fn(async (key: string) => values.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      values.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      values.delete(key);
    }),
  };
});

jest.mock('expo-font', () => ({
  useFonts: () => [true],
}));

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
let mockCryptoCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(
    () => `00000000-0000-4000-8000-${String(++mockCryptoCounter).padStart(12, '0')}`,
  ),
}));
jest.mock('expo-keep-awake', () => ({ useKeepAwake: jest.fn() }));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  notificationAsync: jest.fn(),
  selectionAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

require('react-native-gesture-handler/jestSetup');
jest.mock('react-native-worklets', () => require('react-native-worklets/lib/module/mock'));
jest.mock('react-native-reanimated/src/css/native/proxy', () => ({
  setCSSEventHandler: jest.fn(),
  setViewStyle: jest.fn(),
  markNodeAsRemovable: jest.fn(),
  unmarkNodeAsRemovable: jest.fn(),
  registerCSSKeyframes: jest.fn(),
  unregisterCSSKeyframes: jest.fn(),
  applyCSSAnimations: jest.fn(),
  unregisterCSSAnimations: jest.fn(),
  runCSSTransition: jest.fn(),
  unregisterCSSTransition: jest.fn(),
  registerPseudoStyles: jest.fn(),
  unregisterPseudoStyles: jest.fn(),
}));
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));
require('react-native-reanimated').setUpTests();

jest.mock('@react-native-community/datetimepicker', () => {
  const mockReact = require('react');
  const mockNative = require('react-native');
  return ({
    onValueChange,
    onDismiss,
  }: {
    onValueChange: (event: unknown, date: Date) => void;
    onDismiss?: () => void;
  }) =>
    mockReact.createElement(mockNative.Pressable, {
      testID: 'time-picker',
      onPress: () => onValueChange({}, new Date(2020, 0, 1, 9, 5)),
      onLongPress: onDismiss,
    });
});

jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
jest
  .spyOn(AccessibilityInfo, 'addEventListener')
  .mockImplementation(() => ({ remove: jest.fn() }) as never);

jest.mock('react-native-safe-area-context', () => {
  const actual = jest.requireActual('react-native-safe-area-context');
  return {
    ...actual,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

afterEach(cleanup);
