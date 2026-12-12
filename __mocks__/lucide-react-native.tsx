import React from 'react';
import { View } from 'react-native';

const icon = (name: string) =>
  function MockIcon(props: Record<string, unknown>) {
    return <View accessibilityLabel={name} {...props} />;
  };

export const ArrowDownLeft = icon('ArrowDownLeft');
export const ArrowUpRight = icon('ArrowUpRight');
export const Bell = icon('Bell');
export const BookOpen = icon('BookOpen');
export const Check = icon('Check');
export const ChevronLeft = icon('ChevronLeft');
export const CircleAlert = icon('CircleAlert');
export const Ellipsis = icon('Ellipsis');
export const Eye = icon('Eye');
export const EyeOff = icon('EyeOff');
export const Plus = icon('Plus');
export const Repeat = icon('Repeat');
export const Sun = icon('Sun');
export const Timer = icon('Timer');
export const Wallet = icon('Wallet');
export const X = icon('X');
export const Dumbbell = icon('Dumbbell');
export const Utensils = icon('Utensils');
export const Trash2 = icon('Trash2');
export const ChevronRight = icon('ChevronRight');
export const Clock = icon('Clock');
export const Play = icon('Play');
export const Pause = icon('Pause');
export const Square = icon('Square');
export const ChevronDown = icon('ChevronDown');
export const Calendar = icon('Calendar');
export const LogOut = icon('LogOut');
export const CloudOff = icon('CloudOff');
