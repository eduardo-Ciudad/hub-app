import React from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  BookOpen,
  Check,
  ChevronLeft,
  CircleAlert,
  Ellipsis,
  Eye,
  EyeOff,
  LucideProps,
  Plus,
  Repeat,
  Sun,
  Timer,
  Wallet,
  X,
  Dumbbell,
  Utensils,
  Trash2,
  ChevronRight,
  Clock,
  Play,
  Pause,
  Square,
  ChevronDown,
  Calendar,
  LogOut,
  CloudOff,
} from 'lucide-react-native';
import { useTheme } from '../theme/useTheme';
export const iconNames = [
  'dumbbell',
  'book-open',
  'bell',
  'ellipsis',
  'arrow-down-left',
  'arrow-up-right',
  'sun',
  'timer',
  'wallet',
  'repeat',
  'check',
  'plus',
  'eye',
  'eye-off',
  'chevron-left',
  'circle-alert',
  'x',
  'utensils',
  'trash-2',
  'chevron-right',
  'clock',
  'play',
  'pause',
  'square',
  'chevron-down',
  'calendar',
  'log-out',
  'cloud-off',
] as const;
export type IconName = (typeof iconNames)[number];
const icons = {
  dumbbell: Dumbbell,
  'book-open': BookOpen,
  bell: Bell,
  ellipsis: Ellipsis,
  'arrow-down-left': ArrowDownLeft,
  'arrow-up-right': ArrowUpRight,
  sun: Sun,
  timer: Timer,
  wallet: Wallet,
  repeat: Repeat,
  check: Check,
  plus: Plus,
  eye: Eye,
  'eye-off': EyeOff,
  'chevron-left': ChevronLeft,
  'circle-alert': CircleAlert,
  x: X,
  utensils: Utensils,
  'trash-2': Trash2,
  'chevron-right': ChevronRight,
  clock: Clock,
  play: Play,
  pause: Pause,
  square: Square,
  'chevron-down': ChevronDown,
  calendar: Calendar,
  'log-out': LogOut,
  'cloud-off': CloudOff,
} satisfies Record<IconName, React.ComponentType<LucideProps>>;
export function Icon({
  name,
  size = 20,
  color,
  strokeWidth = 1.75,
  testID,
  ...props
}: { name: IconName; size?: number; color?: string; strokeWidth?: number; testID?: string } & Omit<
  LucideProps,
  'size' | 'color' | 'strokeWidth'
>) {
  const { colors } = useTheme();
  const Component = icons[name];
  return (
    <Component
      testID={testID}
      size={size}
      color={color ?? colors.text.primary}
      strokeWidth={strokeWidth}
      {...props}
    />
  );
}
