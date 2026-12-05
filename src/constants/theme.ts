/**
 * Clinic Warmth v2 tokens. Light values come from the Stitch design system;
 * Stitch has no dark theme, so dark values are derived from its inverse-* tokens.
 */

import { Platform } from 'react-native';

const Palette = {
  tabGray: '#F1F3F4',
  // Icon-only tabs: the open tab differs by lightness, not hue alone (6.0:1 against 3.1:1 on the
  // bar), and the dot reaches 3:1. The design's #00897A / #6B7378 / #14B8A0 sat at 3.9 / 4.3 / 2.3.
  tealActive: '#00685D',
  grayIcon: '#858C91',
  tealIndicator: '#0F9A86',
  darkTabIcon: '#8193AD',
  yellowSpark: '#F2DC5D',
  darkSurface: '#183153',
  darkPrimary: '#6FD8C8',
  darkSecondaryText: '#BCC9C6',
  tabShadow: 'rgba(0,104,93,0.14)',
  tabEdgeShadow: 'rgba(0,27,60,0.06)',
  indicatorGlow: 'rgba(20,184,160,0.45)',
  darkShadow: 'rgba(0,0,0,0.32)',
} as const;

export const Colors = {
  light: {
    text: '#001B3C',
    background: '#F4FAF9',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#E0F2EF',
    textSecondary: '#3D4947',
    surface: '#FFFFFF',
    primary: '#00685D',
    healthHeart: '#7045A0',
    onPrimary: '#FFFFFF',
    outline: '#6D7A77',
    border: 'rgba(42,157,143,0.12)',
    error: '#BA1A1A',
    placeholder: '#6C757D',
    authHeader: '#00685D',
    onAuthHeader: '#FFFFFF',
    tabSurface: Palette.tabGray,
    tabActive: Palette.tealActive,
    tabInactive: Palette.grayIcon,
    tabIndicator: Palette.tealIndicator,
    mascotSpark: Palette.yellowSpark,
    tabShadow: Palette.tabShadow,
    tabEdgeShadow: Palette.tabEdgeShadow,
    tabIndicatorGlow: Palette.indicatorGlow,
    // Status colours (docs/design/README.md, "Token"). `success` and `warning` fill dots, bars,
    // report cells and borders, so they reach 3:1 on a card (WCAG 1.4.11); the Stitch values
    // #52B788 / #F4A261 only reached 2.5:1 / 2.1:1. Text uses the on*Soft or *Strong token.
    secondary: '#2B6485',
    secondarySoft: '#E6EFF5',
    onSecondarySoft: '#1E4A63',
    success: '#2F9464',
    successSoft: '#E7F5EE',
    onSuccessSoft: '#1E6B47',
    warning: '#C96A22',
    warningStrong: '#A3561B',
    warningSoft: '#FDEFE3',
    onWarningSoft: '#8A4A0F',
    // Only falls, SOS and abnormal vitals. White on it reaches 4.2:1, so text there is bold 19+.
    emergency: '#E63946',
    onEmergency: '#FFFFFF',
    emergencySoft: '#FDE8EA',
    onEmergencySoft: '#B3202D',
    neutralSoft: '#EEF1F0',
    // "Đang chờ" in the report: a dose not yet recorded, which is not a missed one.
    pending: '#667D89',
    pendingSoft: '#E9EFF2',
    onPendingSoft: '#3F5562',
    shadow: 'rgba(29,53,87,0.06)',
    // Dims the screen behind a sheet or dialog.
    scrim: 'rgba(0,27,60,0.4)',
  },
  dark: {
    text: '#ECF1FF',
    background: '#0B213F',
    backgroundElement: Palette.darkSurface,
    backgroundSelected: '#22406B',
    textSecondary: Palette.darkSecondaryText,
    surface: Palette.darkSurface,
    primary: Palette.darkPrimary,
    healthHeart: '#D0AFF5',
    onPrimary: '#00201C',
    outline: '#879391',
    border: 'rgba(111,216,200,0.16)',
    error: '#FFB4AB',
    placeholder: '#8F9B99',
    authHeader: '#005048',
    onAuthHeader: '#FFFFFF',
    tabSurface: Palette.darkSurface,
    tabActive: Palette.darkPrimary,
    tabInactive: Palette.darkTabIcon,
    tabIndicator: Palette.darkPrimary,
    mascotSpark: Palette.yellowSpark,
    tabShadow: Palette.darkShadow,
    tabEdgeShadow: Palette.darkShadow,
    tabIndicatorGlow: Palette.indicatorGlow,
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
    pending: '#A3B8C4',
    pendingSoft: '#24394F',
    onPendingSoft: '#CFDDE6',
    shadow: Palette.darkShadow,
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
  touchTarget: 48,
} as const;

export const Header = { height: 64 } as const;
export const RoleCard = { iconSize: 40, avatarSize: 44 } as const;
export const MedicationLayout = { avatarSize: 36 } as const;
export const DeviceLayout = { tileSize: 44, iconSize: 22, touchTarget: 44 } as const;
export const DeviceAlertLayout = { badge: 72, icon: 36 } as const;
/** The Reports tab (docs/superpowers/plans/2026-11-23-reports-adherence.md). Durations are ms. */
export const ReportLayout = {
  touchTarget: 44,
  donut: 128, donutStroke: 14, donutValue: 32, donutValueLine: 38,
  statMinHeight: 72, statMark: 10, statMarkRadius: 3, statValue: 24, statValueLine: 30,
  dayMark: 32, dayMarkIcon: 18, legendMark: 18, legendIcon: 12, todayDot: 4, pressedScale: 0.98, pressedOpacity: 0.85,
  chartHeight: 132, barGap: 3, barRadius: 3, emptyBar: 4, target: 80, targetDash: 4, dimmed: 0.42, ring: 2,
  skeletonWeek: 96, skeletonMonth: 200, sheetMaxHeight: '82%' as const, dismissDistance: 110, dismissVelocity: 0.6,
  countDuration: 420, donutDuration: 700, pressDuration: 120, paneDuration: 180, heightDuration: 300,
  dayStagger: 35, dayDuration: 220, dayRise: 5, barStagger: 8, barDuration: 400, selectDuration: 160,
  sheetOpen: 340, sheetClose: 240,
} as const;

/** The sliding thumb of SegmentedControl. Durations are ms. */
export const Segmented = { duration: 220, labelDuration: 180 } as const;
export const AiLayout = {
  avatar: 36, wave: 132, heart: 72, care: 120, preview: 64,
  attachmentWidth: 180, attachmentHeight: 220, touchTarget: 44,
  bubbleRadius: 18, bubbleWidth: '88%' as const, composerRadius: 22,
  composerMaxHeight: 160, sheetMaxHeight: '90%' as const, pollInterval: 3000,
} as const;
export const HealthLayout = {
  ring: 100, ringStroke: 3, icon: 22, trackOpacity: 0.15,
  historyWidth: 358, touchTarget: 44, chartWidth: 292, chartHeight: 124,
  chartTop: 16, chartLeft: 32, chartRight: 10, chartLabel: 10, chartStroke: 2, chartMarker: 3,
} as const;

export const HealthMotion = {
  traceMs: 430, staggerMs: 45, revealDelayMs: 180, revealMs: 260,
} as const;

export const HomeLayout = {
  cardPadding: 20,
  progressHeight: 12,
  progressRadius: 6,
  maxSpacedSegments: 20,
  doseTile: 52,
  doseIcon: 28,
  notificationTile: 36,
  notificationIcon: 18,
  unreadDot: 8,
  linkTarget: 44,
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

/** The Elly button above the tab bar and its quick-ask popup (docs/design/README.md). Durations are ms. */
export const Elly = {
  button: 56, buttonBorder: 2, buttonImage: 52, buttonRight: 2, buttonAboveBar: 18,
  bob: 3, bobDuration: 3200, bobDelay: 1000, bobCount: 3,
  hintDelay: 800, hintDuration: 300,
  sheetHeight: '83%' as const, sheetRadius: 24, sheetDuration: 320, scrimDuration: 250,
  sheetEasing: [0.2, 0.9, 0.3, 1] as const,
  handleWidth: 40, handleHeight: 4, avatar: 40,
} as const;

/** Floating tabs, measured against the 390 px artboards. Durations are milliseconds. */
export const TabBar = {
  height: 64,
  marginX: 16,
  marginBottom: 10,
  radius: 24,
  notchWidth: 68,
  notchDepth: 11,
  dotRadius: 6,
  dotOffsetY: -4,
  iconSize: 26,
  iconGlowWidth: 4,
  strokeWidth: 1.8,
  activeStrokeWidth: 2.3,
  arcHeight: 16,
  duration: 500,
  iconDuration: 400,
  iconDelay: 150,
  iconInitialScale: 0.8,
  iconOvershootScale: 1.12,
  iconRiseDuration: 240,
  iconRestDuration: 160,
  notchLip: 2,
  notchOuterControl: 20,
  notchInnerControl: 19,
  easing: [0.3, 1.25, 0.5, 1] as const,
} as const;

/** One-off icon motions after a tap (Icon's `play`). Durations are milliseconds, angles degrees. */
export const IconMotion = {
  popDuration: 300,
  popFrom: 0.8,
  popPeak: 1.12,
  wiggleDuration: 500,
  wiggleAngle: 14,
  blinkDuration: 240,
  blinkScale: 0.1,
  nudgeDuration: 240,
  nudgeDistance: 3,
} as const;

/** Welcome illustration and its timeline after the splash hides. */
export const WelcomeArt = {
  minHeight: 230,
  waveHeight: 218,
  mascotWidth: 180,
  mascotHeight: 124,
  mascotLeft: 12,
  mascotBottom: 86,
  delay: 300,
  duration: 1200,
  sparkDelay: 1400,
  twinkleDelay: 2400,
  twinkleDuration: 3000,
  riseOffset: 28,
  overshootOffset: -6,
  settleOffset: 2,
  riseDuration: 660,
  settleDuration: 240,
  restDuration: 300,
  sparkDuration: 400,
  sparkStrokeWidth: 10,
  sparkOvershootDuration: 280,
  sparkRestDuration: 120,
  sparkInitialScale: 0.5,
  sparkOvershootScale: 1.15,
  twinkleHold: 2100,
  twinkleFade: 300,
  twinkleOpacity: 0.25,
} as const;

export const tabShadow = (color: string, edgeColor: string) =>
  `0 10px 24px ${color}, 0 1px 2px ${edgeColor}`;

export const tabIndicatorShadow = (color: string) => `0 3px 6px ${color}`;

export const tabIconShadow = (color: string) => `0 0 6px ${color}`;

/** The wide, low card shadow of the design. `boxShadow` takes a CSS string on every platform. */
export const cardShadow = (color: string) => `0 8px 24px ${color}`;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
