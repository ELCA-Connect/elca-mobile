import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { StatusPill, type PillTone } from '@/components/status-pill';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Fonts, HomeLayout, Radius, Spacing, cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { IntakeStatus, MedicationIntake } from '@/services/api';
import { decimal, timeOf } from '@/utils/format';

// TAKEN has no pill: it is drawn as a check and text, as in the design.
const PILLS: Record<Exclude<IntakeStatus, 'TAKEN'>, { label: string; tone: PillTone }> = {
  PENDING: { label: 'Sắp tới', tone: 'primary' },
  MISSED: { label: 'Bị lỡ', tone: 'warning' },
  SKIPPED: { label: 'Bỏ qua', tone: 'neutral' },
  CANCELLED: { label: 'Đã hủy', tone: 'neutral' },
};

type DoseRowProps = {
  intake: MedicationIntake;
  /** Follows the dose, e.g. "Uống lúc 07:12 • Nguyễn Văn Nam" or the medication's instructions. */
  detail?: string;
  /** Leave both out for a viewer: the buttons are then not shown at all. */
  onTaken?: () => void;
  onSkip?: () => void;
  /** Locks the buttons while the answer to one of them is on its way. */
  busy?: boolean;
  /** The Home artboard gives the next dose a larger time and a medication tile. */
  overview?: boolean;
};

/** One planned dose: time | name and amount | status, with "Đã uống" / "Bỏ qua" while open. */
export function DoseRow({ intake, detail, onTaken, onSkip, busy = false, overview = false }: DoseRowProps) {
  const theme = useTheme();
  const { status } = intake;
  // ponytail: a MISSED dose gets no buttons because the backend answers both with 409 (BE-10).
  // Add MISSED back here, with the button reading "Đã uống muộn", once the backend records it.
  const open = status === 'PENDING';
  const time = timeOf(intake.scheduledAt);
  const dose = `${decimal(intake.doseAmount)} ${intake.doseUnit}`;

  const timeColor =
    status === 'MISSED' ? theme.warningStrong : status === 'PENDING' ? theme.primary : theme.textSecondary;

  return (
    <ThemedView
      type="surface"
      style={[
        styles.card,
        overview && styles.overview,
        {
          borderColor: theme.border,
          boxShadow: cardShadow(theme.shadow),
        },
      ]}>
      {overview ? (
        <View style={[styles.row, styles.overviewRow]}>
          <View style={styles.text}>
            <ThemedText type="heading" themeColor="primary">{time}</ThemedText>
            <ThemedText type="cardTitle">{intake.medicationName}</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              {[dose, detail].filter(Boolean).join(' • ')}
            </ThemedText>
          </View>
          <View style={[styles.doseTile, { backgroundColor: theme.backgroundSelected }]}>
            <Icon name="medication" size={HomeLayout.doseIcon} color={theme.primary} />
          </View>
        </View>
      ) : <View style={styles.row}>
        <ThemedText type="label" style={[styles.time, { color: timeColor }]}>
          {time}
        </ThemedText>
        <View style={[styles.rule, { backgroundColor: theme.border }]} />
        <View style={styles.text}>
          <ThemedText type="label" style={styles.name}>
            {intake.medicationName}
          </ThemedText>
          <ThemedText type="micro" themeColor="textSecondary">
            {[dose, detail].filter(Boolean).join(' • ')}
          </ThemedText>
        </View>
        {status === 'TAKEN' ? (
          <View style={styles.taken}>
            <Icon name="check-circle" size={18} color={theme.onSuccessSoft} />
            <ThemedText type="caption" themeColor="onSuccessSoft" style={styles.takenText}>
              Đã uống
            </ThemedText>
          </View>
        ) : (
          <StatusPill {...PILLS[status]} />
        )}
      </View>}

      {status === 'MISSED' && onTaken ? (
        <ThemedText type="caption" themeColor="textSecondary">
          Liều này đã quá giờ nên chưa ghi nhận được trong app.
        </ThemedText>
      ) : null}

      {open && onTaken && onSkip ? (
        <View style={styles.actions}>
          <View style={[styles.action, overview && styles.primaryAction]}>
            <Button
              label="Đã uống"
              accessibilityLabel={`Đã uống ${intake.medicationName} lúc ${time}`}
              onPress={onTaken}
              disabled={busy}
            />
          </View>
          <View style={styles.action}>
            <Button
              variant="outline"
              label="Bỏ qua"
              accessibilityLabel={`Bỏ qua ${intake.medicationName} lúc ${time}`}
              onPress={onSkip}
              disabled={busy}
            />
          </View>
        </View>
      ) : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.button,
    borderWidth: 1,
    padding: Spacing.three,
    gap: Spacing.twoHalf,
  },
  overview: { padding: HomeLayout.cardPadding, borderRadius: Radius.card, gap: Spacing.three },
  overviewRow: { alignItems: 'flex-start' },
  doseTile: { width: HomeLayout.doseTile, height: HomeLayout.doseTile, borderRadius: Radius.button, alignItems: 'center', justifyContent: 'center' },
  primaryAction: { flex: 2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  time: {
    width: 48,
    fontFamily: Fonts.bold,
    textAlign: 'center',
  },
  rule: {
    width: 1,
    alignSelf: 'stretch',
  },
  text: {
    flex: 1,
  },
  name: {
    fontFamily: Fonts.bold,
  },
  taken: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  takenText: {
    fontFamily: Fonts.medium,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  action: {
    flex: 1,
  },
});
