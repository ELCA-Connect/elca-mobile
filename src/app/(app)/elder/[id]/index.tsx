import { router, Stack, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { ErrorNotice } from '@/components/error-notice';
import { Icon, type IconName } from '@/components/icon';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Fonts, Radius, Spacing, cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  archiveElderProfile,
  canEdit,
  getAppointments,
  getElderMembers,
  getElderProfile,
  getMedications,
  type ElderMember,
  type ElderProfileDetail,
  type ElderRole,
} from '@/services/api';
import { loadElders, selectElder } from '@/services/elders';
import { ApiError, errorMessage } from '@/utils/api-request';
import { bmi, choiceLabel, elderValues } from '@/utils/elder-form';
import { ageFrom, decimal, displayName } from '@/utils/format';
import { leave } from '@/utils/navigation';

const YOUR_ROLE: Record<ElderRole, string> = {
  OWNER: 'Bạn là chủ hồ sơ',
  EDITOR: 'Bạn được chỉnh sửa',
  VIEWER: 'Bạn chỉ được xem',
};

const GROUP_ROLE: Record<ElderRole, string> = {
  OWNER: 'chủ hồ sơ',
  EDITOR: 'chỉnh sửa',
  VIEWER: 'chỉ xem',
};

// Artboard `ElderDetail`. Rows and blocks with nothing in them are left out, so a profile with
// only a name is a short screen rather than a list of dashes.
export default function ElderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { bottom } = useSafeAreaInsets();
  const theme = useTheme();
  const focused = useIsFocused();
  const [data, setData] = useState<{ elder: ElderProfileDetail; members: ElderMember[] }>();
  const [counts, setCounts] = useState<{ medications?: number; appointments?: number }>({});
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [archiveError, setArchiveError] = useState<string>();

  // Read again whenever the screen comes back into view, e.g. after "Sửa". What is on screen
  // stays while the new answer is on its way.
  useEffect(() => {
    if (!focused) return;
    Promise.all([getElderProfile(id), getElderMembers(id)]).then(
      ([elder, members]) => {
        setData({ elder, members: members.filter((member) => member.status === 'ACTIVE') });
        setError(undefined);
      },
      (caught: unknown) => setError(errorMessage(caught)),
    );
    // Only the counts on the shortcuts depend on these, so a failure just leaves the number out.
    getMedications(id, { status: 'ACTIVE', size: 1 }).then(
      (page) => setCounts((known) => ({ ...known, medications: page.totalElements })),
      () => {},
    );
    // `to` is required in practice: with `from` alone the backend picks an end before it and
    // answers 400 MEDICAL_APPOINTMENT_DATE_RANGE_INVALID. Ten years ahead counts every upcoming one.
    const now = new Date();
    const later = new Date(now.getFullYear() + 10, now.getMonth(), now.getDate());
    getAppointments(id, {
      status: 'SCHEDULED',
      from: now.toISOString(),
      to: later.toISOString(),
      size: 1,
    }).then(
      (page) => setCounts((known) => ({ ...known, appointments: page.totalElements })),
      () => {},
    );
  }, [focused, id, attempt]);

  function retry() {
    setError(undefined);
    setAttempt((count) => count + 1);
  }

  async function archive() {
    if (!data) return;
    setArchiving(true);
    setArchiveError(undefined);
    try {
      await archiveElderProfile(id, data.elder.version);
      setConfirming(false);
      // The tab header and every tab drop the profile; a remembered choice falls back to the first.
      await loadElders();
      leave();
    } catch (caught) {
      // 409: someone saved in between. Reading again brings the new version, so a second tap works.
      if (caught instanceof ApiError && caught.status === 409) {
        setAttempt((count) => count + 1);
        setArchiveError('Hồ sơ vừa được người khác cập nhật. Bấm Lưu trữ lần nữa để thử lại.');
      } else {
        setArchiveError(errorMessage(caught));
      }
      setArchiving(false);
    }
  }

  const elder = data?.elder;

  return (
    <ThemedView style={styles.screen}>
      <Stack.Screen
        options={{
          headerRight:
            elder && canEdit(elder.currentUserRole)
              ? () => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Sửa hồ sơ"
                    hitSlop={8}
                    onPress={() => router.push({ pathname: '/elder/[id]/edit', params: { id } })}
                    style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}>
                    <ThemedText type="label" themeColor="primary">
                      Sửa
                    </ThemedText>
                  </Pressable>
                )
              : undefined,
        }}
      />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottom + Spacing.four }]}>
        {!data && error ? <ErrorNotice message={error} onRetry={retry} /> : null}
        {!data && !error ? <Loading /> : null}
        {data && elder ? (
          <>
            <NameCard elder={elder} />
            <Shortcuts elder={elder} counts={counts} />
            <Body elder={elder} />
            <Medical elder={elder} />
            <Living elder={elder} />
            <Contacts elder={elder} />
            <Group members={data.members} />

            {elder.currentUserRole === 'OWNER' ? (
              <View style={[styles.danger, { borderTopColor: theme.border }]}>
                <Button
                  variant="danger"
                  label="Lưu trữ hồ sơ"
                  onPress={() => {
                    setArchiveError(undefined);
                    setConfirming(true);
                  }}
                />
                <ThemedText type="micro" themeColor="textSecondary" style={styles.centered}>
                  Hồ sơ đã lưu trữ không còn hiện trong danh sách người thân.
                </ThemedText>
              </View>
            ) : null}
          </>
        ) : null}
      </ScrollView>

      <ConfirmDialog
        visible={confirming}
        title={`Lưu trữ hồ sơ ${elder?.fullName ?? ''}?`}
        message="Hồ sơ sẽ không còn hiện với bạn và các thành viên trong nhóm chăm sóc."
        confirmLabel="Lưu trữ"
        busy={archiving}
        error={archiveError}
        onConfirm={archive}
        onCancel={() => setConfirming(false)}
      />
    </ThemedView>
  );
}

type ElderProps = { elder: ElderProfileDetail };

function NameCard({ elder }: ElderProps) {
  const theme = useTheme();
  const values = elderValues(elder);
  const age = ageFrom(elder.dateOfBirth);
  const details = [age !== undefined && `${age} tuổi`, values.gender, values.dateOfBirth]
    .filter(Boolean)
    .join(' • ');

  return (
    <Card style={styles.nameCard}>
      <Avatar name={elder.fullName} size={72} uri={elder.avatarUrl} />
      <View style={styles.flex}>
        <ThemedText type="subheading">{elder.fullName}</ThemedText>
        {details ? (
          <ThemedText type="caption" themeColor="textSecondary">
            {details}
          </ThemedText>
        ) : null}
        <View style={[styles.pill, { backgroundColor: theme.backgroundSelected }]}>
          <ThemedText type="micro" themeColor="primary">
            {YOUR_ROLE[elder.currentUserRole]}
          </ThemedText>
        </View>
      </View>
    </Card>
  );
}

function Shortcuts({
  elder,
  counts,
}: ElderProps & { counts: { medications?: number; appointments?: number } }) {
  const phone = elderValues(elder).phoneNumber;
  const counted = (label: string, count?: number) =>
    count === undefined ? label : `${label} (${count})`;
  // The Schedule tab shows whichever elder the header has picked, so pick this one first.
  const openSchedule = (view: 'medications' | 'appointments') => {
    selectElder(elder.id);
    router.navigate({ pathname: '/schedule', params: { view } });
  };

  return (
    <View style={styles.row}>
      {phone ? (
        <Shortcut
          icon="call"
          label="Gọi điện"
          accessibilityLabel={`Gọi ${elder.fullName}`}
          onPress={() => Linking.openURL(`tel:${phone}`)}
        />
      ) : null}
      <Shortcut icon="medication" label={counted('Thuốc', counts.medications)} onPress={() => openSchedule('medications')} />
      <Shortcut
        icon="calendar-month"
        tone="secondary"
        label={counted('Lịch khám', counts.appointments)}
        onPress={() => openSchedule('appointments')}
      />
    </View>
  );
}

type ShortcutProps = {
  icon: IconName;
  label: string;
  accessibilityLabel?: string;
  tone?: 'primary' | 'secondary';
  onPress: () => void;
};

function Shortcut({ icon, label, accessibilityLabel, tone = 'primary', onPress }: ShortcutProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.shortcut,
        { backgroundColor: theme.surface, borderColor: theme.border },
        pressed && styles.pressed,
      ]}>
      <View
        style={[
          styles.circle,
          { backgroundColor: tone === 'primary' ? theme.backgroundSelected : theme.secondarySoft },
        ]}>
        <Icon name={icon} size={20} color={theme[tone]} />
      </View>
      <ThemedText type="caption" style={[styles.medium, styles.centered]}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

function Body({ elder }: ElderProps) {
  const values = elderValues(elder);
  const index = bmi(elder.heightCm, elder.weightKg);
  const stats = [
    values.bloodType && { label: 'Nhóm máu', value: values.bloodType },
    index && { label: 'BMI', value: decimal(index.value), tag: index.label, normal: index.normal },
    values.heightCm && { label: 'Chiều cao', value: values.heightCm.replace('.', ','), unit: 'cm' },
    values.weightKg && { label: 'Cân nặng', value: values.weightKg.replace('.', ','), unit: 'kg' },
  ].filter((stat) => !!stat);
  if (stats.length === 0) return null;

  return (
    <Block title="Thể trạng">
      <View style={styles.grid}>
        {stats.map((stat) => (
          <Card key={stat.label} style={styles.stat}>
            <ThemedText type="caption" themeColor="textSecondary">
              {stat.label}
              {'tag' in stat ? (
                <ThemedText
                  type="caption"
                  themeColor={stat.normal ? 'onSuccessSoft' : 'warningStrong'}
                  style={styles.medium}>
                  {` ${stat.tag}`}
                </ThemedText>
              ) : null}
            </ThemedText>
            <ThemedText type={'unit' in stat ? 'subheading' : 'heading'}>
              {stat.value}
              {'unit' in stat ? (
                <ThemedText type="caption" themeColor="textSecondary">
                  {` ${stat.unit}`}
                </ThemedText>
              ) : null}
            </ThemedText>
          </Card>
        ))}
      </View>
    </Block>
  );
}

function Medical({ elder }: ElderProps) {
  const theme = useTheme();
  const values = elderValues(elder);
  const facts = (['allergies', 'chronicConditions', 'medicalHistory'] as const).filter(
    (key) => values[key],
  );
  if (facts.length === 0) return null;
  const labels = { allergies: 'Dị ứng', chronicConditions: 'Bệnh mạn tính', medicalHistory: 'Tiền sử bệnh' };

  return (
    <ThemedView type="surface" style={[styles.medical, { borderColor: theme.warning }]}>
      <View style={[styles.medicalHeader, { backgroundColor: theme.warningSoft }]}>
        <Icon name="medical-information" size={20} color={theme.warningStrong} />
        <ThemedText type="label" accessibilityRole="header" style={styles.bold}>
          Lưu ý y tế
        </ThemedText>
      </View>
      <View style={styles.facts}>
        {facts.map((key) => (
          <Fact key={key} label={labels[key]} value={values[key]} />
        ))}
        {/* BR-39: the app keeps notes, it does not give medical advice. */}
        <ThemedText type="micro" themeColor="textSecondary">
          Thông tin chỉ để tham khảo, không thay thế chỉ định của bác sĩ.
        </ThemedText>
      </View>
    </ThemedView>
  );
}

function Living({ elder }: ElderProps) {
  const theme = useTheme();
  const values = elderValues(elder);
  const chips = [
    values.mobilityLevel && `Vận động: ${choiceLabel('mobilityLevel', values.mobilityLevel)}`,
    values.independenceLevel && choiceLabel('independenceLevel', values.independenceLevel),
  ].filter(Boolean);
  const labels = {
    dietaryNotes: 'Ăn uống',
    usualSleepNotes: 'Giấc ngủ',
    careRequirements: 'Yêu cầu chăm sóc',
    behaviorNotes: 'Hành vi cần lưu ý',
  } as const;
  const facts = (Object.keys(labels) as (keyof typeof labels)[]).filter((key) => values[key]);
  if (chips.length === 0 && facts.length === 0) return null;

  return (
    <Block title="Sinh hoạt và chăm sóc">
      <Card style={styles.facts}>
        {chips.length > 0 ? (
          <View style={styles.chips}>
            {chips.map((chip) => (
              <View key={chip} style={[styles.chip, { backgroundColor: theme.secondarySoft }]}>
                <ThemedText type="caption" themeColor="onSecondarySoft" style={styles.medium}>
                  {chip}
                </ThemedText>
              </View>
            ))}
          </View>
        ) : null}
        {facts.map((key) => (
          <Fact key={key} label={labels[key]} value={values[key]} />
        ))}
      </Card>
    </Block>
  );
}

function Contacts({ elder }: ElderProps) {
  const theme = useTheme();
  const values = elderValues(elder);
  const name = values.emergencyContactName;
  const phone = values.emergencyContactPhone;
  const contactLine = [values.emergencyContactRelationship, phone].filter(Boolean).join(' • ');
  if (!values.address && !name && !phone) return null;

  return (
    <Block title="Liên hệ">
      <Card style={styles.contacts}>
        {values.address ? (
          <View style={styles.contactRow}>
            <Icon name="location-on" size={20} color={theme.primary} />
            <View style={styles.flex}>
              <ThemedText type="micro" themeColor="textSecondary">
                Địa chỉ
              </ThemedText>
              <ThemedText type="label">{values.address}</ThemedText>
            </View>
          </View>
        ) : null}
        {name || phone ? (
          <View
            style={[
              styles.contactRow,
              values.address ? { borderTopWidth: 1, borderTopColor: theme.border } : null,
            ]}>
            <Icon name="contact-emergency" size={20} color={theme.primary} />
            <View style={styles.flex}>
              <ThemedText type="micro" themeColor="textSecondary">
                Liên hệ khẩn cấp
              </ThemedText>
              {name ? (
                <ThemedText type="label" style={styles.bold}>
                  {name}
                </ThemedText>
              ) : null}
              {contactLine ? (
                <ThemedText type="caption" themeColor="textSecondary">
                  {contactLine}
                </ThemedText>
              ) : null}
            </View>
            {phone ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Gọi ${name || 'người liên hệ khẩn cấp'}`}
                onPress={() => Linking.openURL(`tel:${phone}`)}
                style={({ pressed }) => [
                  styles.callButton,
                  { backgroundColor: theme.backgroundSelected },
                  pressed && styles.pressed,
                ]}>
                <Icon name="call" size={22} color={theme.primary} />
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </Card>
    </Block>
  );
}

function Group({ members }: { members: ElderMember[] }) {
  const theme = useTheme();
  const byRole = (['OWNER', 'EDITOR', 'VIEWER'] as const)
    .map((role) => [role, members.filter((member) => member.memberRole === role).length] as const)
    .filter(([, count]) => count > 0)
    .map(([role, count]) => `${count} ${GROUP_ROLE[role]}`)
    .join(', ');
  if (members.length === 0) return null;

  return (
    <Block title="Nhóm chăm sóc">
      {/* The group is managed on the Profile tab, where the member rows are. */}
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Mở tab Hồ sơ để quản lý nhóm chăm sóc"
        onPress={() => router.navigate('/profile')}
        style={({ pressed }) => [
          styles.card,
          styles.group,
          { backgroundColor: theme.surface, borderColor: theme.border },
          pressed && styles.pressed,
        ]}>
        <View style={styles.avatars}>
          {members.slice(0, 3).map((member) => (
            <Avatar key={member.id} name={displayName(member)} size={36} />
          ))}
        </View>
        <ThemedText type="caption" style={[styles.flex, styles.medium]}>
          {`${members.length} người • ${byRole}`}
        </ThemedText>
        <Icon name="chevron-right" size={24} color={theme.textSecondary} />
      </Pressable>
    </Block>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.block}>
      <ThemedText type="cardTitle" accessibilityRole="header">
        {title}
      </ThemedText>
      {children}
    </View>
  );
}

function Card({ style, children }: { style?: object; children: ReactNode }) {
  const theme = useTheme();

  return (
    <ThemedView
      type="surface"
      style={[
        styles.card,
        { borderColor: theme.border, boxShadow: cardShadow(theme.shadow) },
        style,
      ]}>
      {children}
    </ThemedView>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <ThemedText type="caption" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="label">{value}</ThemedText>
    </View>
  );
}

function Loading() {
  return (
    <View accessible accessibilityLabel="Đang tải hồ sơ" style={styles.loading}>
      <Skeleton width="100%" height={112} radius={Radius.card} />
      <View style={styles.row}>
        {[0, 1, 2].map((key) => (
          <View key={key} style={styles.flex}>
            <Skeleton width="100%" height={92} radius={Radius.card} />
          </View>
        ))}
      </View>
      <Skeleton width="100%" height={180} radius={Radius.card} />
      <Skeleton width="100%" height={140} radius={Radius.card} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    padding: Spacing.three,
    gap: Spacing.four,
  },
  loading: {
    gap: Spacing.three,
  },
  flex: {
    flex: 1,
  },
  centered: {
    textAlign: 'center',
  },
  medium: {
    fontFamily: Fonts.medium,
  },
  bold: {
    fontFamily: Fonts.bold,
  },
  pressed: {
    opacity: 0.7,
  },
  headerButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.two,
  },
  card: {
    borderRadius: Radius.card,
    borderWidth: 1,
  },
  nameCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
  },
  pill: {
    alignSelf: 'flex-start',
    marginTop: Spacing.two,
    paddingHorizontal: Spacing.twoHalf,
    paddingVertical: Spacing.one,
    borderRadius: 999,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  shortcut: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: Spacing.twoHalf,
    paddingHorizontal: Spacing.one,
    borderRadius: Radius.card,
    borderWidth: 1,
  },
  circle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  block: {
    gap: Spacing.twoHalf,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.twoHalf,
  },
  stat: {
    // Two to a row; a lone last tile takes the whole row.
    flexGrow: 1,
    flexBasis: '40%',
    padding: Spacing.three,
    gap: Spacing.one,
  },
  medical: {
    borderRadius: Radius.card,
    borderWidth: 1,
    overflow: 'hidden',
  },
  medicalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.twoHalf,
  },
  facts: {
    padding: Spacing.three,
    gap: Spacing.twoHalf,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  chip: {
    paddingHorizontal: Spacing.twoHalf,
    paddingVertical: Spacing.one,
    borderRadius: 999,
  },
  contacts: {
    overflow: 'hidden',
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    padding: Spacing.three,
  },
  callButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  group: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    padding: Spacing.three,
  },
  avatars: {
    flexDirection: 'row',
    gap: Spacing.one,
  },
  danger: {
    gap: Spacing.two,
    paddingTop: Spacing.three,
    borderTopWidth: 1,
  },
});
