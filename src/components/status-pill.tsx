import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type PillTone = 'primary' | 'secondary' | 'success' | 'warning' | 'emergency' | 'neutral' | 'pending';

const TONES: Record<PillTone, { background: ThemeColor; text: ThemeColor }> = {
  primary: { background: 'backgroundSelected', text: 'primary' },
  secondary: { background: 'secondarySoft', text: 'onSecondarySoft' },
  success: { background: 'successSoft', text: 'onSuccessSoft' },
  warning: { background: 'warningSoft', text: 'onWarningSoft' },
  // Falls, SOS and abnormal vitals only. A missed dose or an allergy is `warning`.
  emergency: { background: 'emergencySoft', text: 'onEmergencySoft' },
  neutral: { background: 'neutralSoft', text: 'textSecondary' },
  pending: { background: 'pendingSoft', text: 'onPendingSoft' },
};

type StatusPillProps = {
  label: string;
  tone?: PillTone;
};

/** A short status next to a title: "Bị lỡ", "Sắp tới", "Đã hủy". Never shrinks or wraps. */
export function StatusPill({ label, tone = 'primary' }: StatusPillProps) {
  const theme = useTheme();
  const colors = TONES[tone];

  return (
    <View style={[styles.pill, { backgroundColor: theme[colors.background] }]}>
      <ThemedText type="micro" themeColor={colors.text} numberOfLines={1}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexShrink: 0,
    alignSelf: 'center',
    paddingHorizontal: Spacing.twoHalf,
    paddingVertical: Spacing.half,
    borderRadius: 999,
  },
});
