/**
 * Clinic Warmth v2 tokens. Light values come from the Stitch design system;
 * Stitch has no dark theme, so dark values are derived from its inverse-* tokens.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#001B3C',
    background: '#F4FAF9',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#E0F2EF',
    textSecondary: '#3D4947',
    surface: '#FFFFFF',
    primary: '#00685D',
    onPrimary: '#FFFFFF',
    outline: '#6D7A77',
    border: 'rgba(42,157,143,0.12)',
    error: '#BA1A1A',
    placeholder: '#6C757D',
    authHeader: '#00685D',
    onAuthHeader: '#FFFFFF',
  },
  dark: {
    text: '#ECF1FF',
    background: '#0B213F',
    backgroundElement: '#183153',
    backgroundSelected: '#22406B',
    textSecondary: '#BCC9C6',
    surface: '#183153',
    primary: '#6FD8C8',
    onPrimary: '#00201C',
    outline: '#879391',
    border: 'rgba(111,216,200,0.16)',
    error: '#FFB4AB',
    placeholder: '#8F9B99',
    authHeader: '#005048',
    onAuthHeader: '#FFFFFF',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

/**
 * Lexend only. The Stitch design system names Outfit, but Outfit has no Vietnamese glyphs.
 * Pick the weight with the family, never with `fontWeight`.
 */
export const Fonts = {
  regular: 'Lexend_400Regular',
  medium: 'Lexend_500Medium',
  bold: 'Lexend_700Bold',
} as const;

export const Radius = {
  input: 8,
  button: 12,
  card: 16,
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  // Sits between two and three: the gap inside a group of buttons or a row.
  twoHalf: 12,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
