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
    // Status colours (docs/design/README.md, "Token"). `success` and `warning` are too light for
    // text on a surface: they fill dots and bars, and text uses the on*Soft or *Strong token.
    secondary: '#2B6485',
    secondarySoft: '#E6EFF5',
    onSecondarySoft: '#1E4A63',
    success: '#52B788',
    successSoft: '#E7F5EE',
    onSuccessSoft: '#1E6B47',
    warning: '#F4A261',
    warningStrong: '#A3561B',
    warningSoft: '#FDEFE3',
    onWarningSoft: '#8A4A0F',
    // Only falls, SOS and abnormal vitals. White on it reaches 4.2:1, so text there is bold 19+.
    emergency: '#E63946',
    onEmergency: '#FFFFFF',
    emergencySoft: '#FDE8EA',
    onEmergencySoft: '#B3202D',
    neutralSoft: '#EEF1F0',
    shadow: 'rgba(29,53,87,0.06)',
    // Dims the screen behind a sheet or dialog.
    scrim: 'rgba(0,27,60,0.4)',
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
    secondary: '#93CCF2',
    secondarySoft: '#1D3A55',
    onSecondarySoft: '#C9E6FF',
    success: '#6BCB9B',
    successSoft: '#173E3B',
    onSuccessSoft: '#A6E8C6',
    warning: '#F4A261',
    warningStrong: '#F7B67F',
    warningSoft: '#43301F',
    onWarningSoft: '#FFD3B0',
    emergency: '#FF6B74',
    onEmergency: '#3A0009',
    emergencySoft: '#4A1E2A',
    onEmergencySoft: '#FFB3B8',
    neutralSoft: '#22364F',
    shadow: 'rgba(0,0,0,0.32)',
    scrim: 'rgba(0,0,0,0.6)',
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

/** The round count on the header bell. */
export const Badge = {
  size: 18,
  border: 2,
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

/** The wide, low card shadow of the design. `boxShadow` takes a CSS string on every platform. */
export const cardShadow = (color: string) => `0 8px 24px ${color}`;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
