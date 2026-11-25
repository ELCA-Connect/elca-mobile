import { StyleSheet, Text, type TextProps } from 'react-native';

import { Fonts, ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?:
    | 'default'
    | 'metric'
    | 'heading'
    | 'subheading'
    | 'cardTitle'
    | 'overline'
    | 'body'
    | 'label'
    | 'button'
    | 'caption'
    | 'micro';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();

  return <Text style={[{ color: theme[themeColor ?? 'text'] }, textStyles[type], style]} {...rest} />;
}

export const textStyles = StyleSheet.create({
  default: {
    fontFamily: Fonts.medium,
    fontSize: 16,
    lineHeight: 24,
  },
  // Large figures: adherence rate, dose count.
  metric: {
    fontFamily: Fonts.bold,
    fontSize: 40,
    lineHeight: 48,
  },
  heading: {
    fontFamily: Fonts.bold,
    fontSize: 28,
    lineHeight: 34,
  },
  subheading: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    lineHeight: 26,
  },
  cardTitle: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    lineHeight: 24,
  },
  // Label above a group of rows.
  overline: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  body: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 26,
  },
  label: {
    fontFamily: Fonts.medium,
    fontSize: 16,
    lineHeight: 22,
  },
  button: {
    fontFamily: Fonts.medium,
    fontSize: 17,
    lineHeight: 22,
    textAlign: 'center',
  },
  caption: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  // Tags and tab labels.
  micro: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    lineHeight: 16,
  },
});
