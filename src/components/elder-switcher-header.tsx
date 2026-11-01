import { useState } from 'react';
import { router } from 'expo-router';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { ROLE_LABEL } from '@/components/elder-card';
import { Icon } from '@/components/icon';
import { ListCard, ListRow } from '@/components/list-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Badge, Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useUnreadCount } from '@/hooks/use-unread-count';
import type { ElderProfile } from '@/services/api';
import { selectElder } from '@/services/elders';
import { ageFrom } from '@/utils/format';
import { badgeText } from '@/utils/notifications';

const details = (elder: ElderProfile) => {
  const age = ageFrom(elder.dateOfBirth);
  return [age !== undefined && `${age} tuổi`, ROLE_LABEL[elder.currentUserRole]]
    .filter(Boolean)
    .join(' • ');
};

type ElderSwitcherHeaderProps = {
  elders: ElderProfile[];
  selected: ElderProfile;
};

/** Tab header: the elder being looked at, and a sheet to pick another one when there are several. */
export function ElderSwitcherHeader({ elders, selected }: ElderSwitcherHeaderProps) {
  const theme = useTheme();
  const { top, bottom } = useSafeAreaInsets();
  const [picking, setPicking] = useState(false);
  const canSwitch = elders.length > 1;
  const unread = useUnreadCount();
  const badge = badgeText(unread);

  const identity = (
    <>
      <Avatar name={selected.fullName} uri={selected.avatarUrl} />
      <View style={styles.text}>
        <View style={styles.name}>
          <ThemedText type="label" style={styles.bold}>
            {selected.fullName}
          </ThemedText>
          {canSwitch ? <Icon name="expand-more" size={18} color={theme.textSecondary} /> : null}
        </View>
        <ThemedText type="micro" themeColor="textSecondary" style={styles.regular}>
          {details(selected)}
        </ThemedText>
      </View>
    </>
  );

  return (
    <ThemedView
      type="surface"
      style={[styles.header, { paddingTop: top, borderBottomColor: theme.border }]}>
      <View style={styles.bar}>
        {canSwitch ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Đang xem ${selected.fullName}. Đổi người thân đang xem`}
            onPress={() => setPicking(true)}
            style={({ pressed }) => [styles.identity, pressed && styles.pressed]}>
            {identity}
          </Pressable>
        ) : (
          <View style={styles.identity}>{identity}</View>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={unread ? `Thông báo, ${unread} chưa đọc` : 'Thông báo'}
          onPress={() => router.push('/notifications')}
          style={({ pressed }) => [styles.bell, pressed && styles.pressed]}>
          <Icon name="notifications" color={theme.primary} />
          {badge ? (
            <View style={[
                styles.badge,
                { backgroundColor: theme.primary, borderColor: theme.surface },
              ]}>
              <ThemedText type="micro" themeColor="onPrimary" style={styles.badgeText}>
                {badge}
              </ThemedText>
            </View>
          ) : null}
        </Pressable>
      </View>

      <Modal
        visible={picking}
        transparent
        animationType="fade"
        onRequestClose={() => setPicking(false)}>
        <Pressable
          accessibilityLabel="Đóng"
          onPress={() => setPicking(false)}
          style={[styles.backdrop, { backgroundColor: theme.scrim }]}
        />
        <ThemedView style={[styles.sheet, { paddingBottom: Spacing.four + bottom }]}>
          <ThemedText type="subheading" accessibilityRole="header">
            Chọn người thân
          </ThemedText>
          <View accessibilityRole="radiogroup">
            <ListCard>
              {elders.map((elder, index) => {
                const checked = elder.id === selected.id;
                return (
                  <ListRow
                    key={elder.id}
                    title={elder.fullName}
                    subtitle={details(elder)}
                    leading={<Avatar name={elder.fullName} uri={elder.avatarUrl} />}
                    trailing={checked ? <Icon name="check" size={24} color={theme.primary} /> : null}
                    divided={index > 0}
                    accessibilityRole="radio"
                    accessibilityState={{ checked }}
                    onPress={() => {
                      selectElder(elder.id);
                      setPicking(false);
                    }}
                  />
                );
              })}
            </ListCard>
          </View>
        </ThemedView>
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  header: {
    borderBottomWidth: 1,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.two,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  identity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    minHeight: 64,
  },
  bell: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // On the bell's top-right corner, inside the 48 px target.
  badge: {
    position: 'absolute',
    top: Spacing.two,
    right: Spacing.one + Spacing.half,
    minWidth: Badge.size,
    height: Badge.size,
    borderRadius: Badge.size / 2,
    borderWidth: Badge.border,
    paddingHorizontal: Spacing.one,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  badgeText: {
    fontFamily: Fonts.bold,
  },
  pressed: {
    opacity: 0.7,
  },
  text: {
    flex: 1,
  },
  name: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  bold: {
    flexShrink: 1,
    fontFamily: Fonts.bold,
  },
  regular: {
    fontFamily: Fonts.regular,
  },
  backdrop: {
    flex: 1,
  },
  sheet: {
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.four,
    borderTopLeftRadius: Radius.card,
    borderTopRightRadius: Radius.card,
  },
});
