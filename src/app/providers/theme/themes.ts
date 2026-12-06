import { memoryStorage } from '@/services/storage/memoryStorage';
export const THEME_STORAGE_KEY = 'misa_ui_theme';
export const THEMES = [
  { id: 'default', name: 'Mặc định', description: 'Header trắng và sidebar xám nhạt', colors: ['#FFFFFF', '#ECEBEA', '#FFBB24'] },
  { id: 'blue-yellow', name: 'Giao diện 1', description: 'Blue & Yellow · Xanh và vàng', colors: ['#285CE6', '#EFF5FF', '#F2C94C'] },
  { id: 'graphite-champagne', name: 'Giao diện 2', description: 'Graphite & Champagne · Đen và vàng', colors: ['#252A2E', '#F5F3EF', '#E5C581'] },
] as const;
export type ThemeId = typeof THEMES[number]['id'];
export const resolveTheme = (value: string | null): ThemeId => THEMES.find(theme => theme.id === value)?.id || 'default';

export function readTheme(): ThemeId {
  try { return resolveTheme(memoryStorage.getItem(THEME_STORAGE_KEY)); }
  catch { return 'default'; }
}
