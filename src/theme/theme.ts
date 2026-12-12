import { colors, type AppColors, type ThemeName } from './tokens';
export type Theme = { name: ThemeName; colors: AppColors };
export const getTheme = (name: ThemeName): Theme => ({ name, colors: colors[name] as AppColors });
