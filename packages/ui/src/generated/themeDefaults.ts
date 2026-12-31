/* Generated from packages/tokens/tokens.json by scripts/theme-defaults.ts. Do not edit by hand. */

/** The default accent (the light theme's accent token). */
export const DEFAULT_ACCENT = '#2457d6';

/** Light and dark values of the grounds setAccent checks contrast on, used when tokens.css is not loaded. */
export const GROUNDS = {
  bg: {
    light: '#f1f3f7',
    dark: '#0b0c10',
  },
  surface: {
    light: '#fafbfd',
    dark: '#13141a',
  },
  'surface-sub': {
    light: '#ebeef3',
    dark: '#1c1e25',
  },
  'surface-chrome': {
    light: '#f6f8fb',
    dark: '#0f1015',
  },
  ink: {
    light: '#14161b',
    dark: '#f0f1f5',
  },
} as const;

/** The presets of tokens.json: their color scheme and accent. */
export const PRESETS = {
  teaching: {
    scheme: 'light',
    accent: '#027874',
  },
} as const;

export type ThemePreset = keyof typeof PRESETS;
