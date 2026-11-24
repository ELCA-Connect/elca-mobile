import { router, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { ErrorNotice } from '@/components/error-notice';
import { Icon, type IconName } from '@/components/icon';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  canEdit,
  getElderMembers,
  type ElderMember,
  type ElderProfile,
  type ElderRole,
} from '@/services/api';
import { errorMessage } from '@/utils/api-request';
import { ageFrom, displayName } from '@/utils/format';

export const ROLE_LABEL: Record<ElderRole, string> = {
  OWNER: 'Chủ hồ sơ',
  EDITOR: 'Được chỉnh sửa',
  VIEWER: 'Chỉ xem',
};

type ElderCardProps = {
  elder: ElderProfile;
  /** The signed-in user's id, to mark their own row in the care group. */
  userId: string;
  expanded: boolean;
  /** Omit when this is the only profile: the card then stays open and shows no chevron. */
  onToggle?: () => void;
};

/** One elder profile and, when open, the people who share access to it. */
export function ElderCard({ elder, userId, expanded, onToggle }: ElderCardProps) {
  const theme = useTheme();
  const focused = useIsFocused();
  const [members, setMembers] = useState<ElderMember[]>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  // Read when the card opens and again when the screen comes back into view, so a member invited
  // on another screen shows up. The list already on screen stays until the new one arrives.
  useEffect(() => {
    if (!expanded || !focused) return;
    getElderMembers(elder.id).then(
      (list) => {
        setMembers(list.filter((member) => member.status === 'ACTIVE'));
        setError(undefined);
      },
      (caught: unknown) => setError(errorMessage(caught)),
    );
  }, [expanded, focused, elder.id, attempt]);

  function retry() {
    setError(undefined);
    setAttempt((count) => count + 1);
  }

  const age = ageFrom(elder.dateOfBirth);
  const details = [age !== undefined && `${age} tuổi`, ROLE_LABEL[elder.currentUserRole]]
    .filter(Boolean)
    .join(' · ');

  const header = (
    <View style={styles.header}>
      <Avatar name={elder.fullName} size={48} uri={elder.avatarUrl} />
      <View style={styles.text}>
        <ThemedText type="cardTitle">{elder.fullName}</ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">
          {details}
        </ThemedText>
      </View>
      {onToggle ? (
        <View style={expanded && styles.flipped}>
          <Icon name="expand-more" size={24} color={theme.textSecondary} play={expanded} />
        </View>
      ) : null}
    </View>
  );

  return (
    <ThemedView type="surface" style={[styles.card, { borderColor: theme.border }]}>
      {onToggle ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          onPress={onToggle}
          style={({ pressed }) => pressed && styles.pressed}>
          {header}
        </Pressable>
      ) : (
        header
      )}

      {expanded ? (
        <View style={[styles.group, { borderTopColor: theme.border }]}>
          <View style={styles.groupHeader}>
            <ThemedText type="overline" themeColor="textSecondary" style={styles.text}>
              Nhóm chăm sóc & theo dõi
            </ThemedText>
            {members ? (
              <ThemedText type="caption" themeColor="textSecondary">
                {members.length} người
              </ThemedText>
            ) : null}
          </View>

          {error ? <ErrorNotice message={error} onRetry={retry} /> : null}
          {members ? (
            members.map((member, index) => (
              <MemberRow
                key={member.id}
                member={member}
                isSelf={member.appUserId === userId}
                divided={index > 0}
                // Only the owner changes permissions, and never the owner's own.
                onPress={
                  elder.currentUserRole === 'OWNER' && member.memberRole !== 'OWNER'
                    ? () =>
                        router.push({
                          pathname: '/elder/[id]/members/[memberId]',
                          params: { id: elder.id, memberId: member.id },
                        })
                    : undefined
                }
              />
            ))
          ) : error ? null : (
            <View accessible accessibilityLabel="Đang tải nhóm chăm sóc">
              <MemberSkeleton />
              <MemberSkeleton />
            </View>
          )}

          {/* Only the owner may share the profile; the owner and editors may change it. */}
          {elder.currentUserRole === 'OWNER' ? (
            <Button
              variant="outline"
              label="Mời người cùng theo dõi"
              onPress={() =>
                router.push({ pathname: '/elder/[id]/invite', params: { id: elder.id } })
              }
            />
          ) : null}
          <Action
            icon="person"
            label="Xem hồ sơ chi tiết"
            onPress={() => router.push({ pathname: '/elder/[id]', params: { id: elder.id } })}
          />
          {canEdit(elder.currentUserRole) ? (
            <Action
              icon="edit"
              label="Sửa hồ sơ"
              onPress={() => router.push({ pathname: '/elder/[id]/edit', params: { id: elder.id } })}
            />
          ) : null}
        </View>
      ) : null}
    </ThemedView>
  );
}

function Action({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
      <Icon name={icon} size={24} color={theme.primary} />
      <ThemedText type="label" style={styles.text}>
        {label}
      </ThemedText>
      <Icon name="chevron-right" size={24} color={theme.textSecondary} />
    </Pressable>
  );
}

type MemberRowProps = {
  member: ElderMember;
  isSelf: boolean;
  /** Draws the line that separates this row from the one above. */
  divided: boolean;
  /** Opens the member's permissions. Leave out when the viewer may not change them. */
  onPress?: () => void;
};

function MemberRow({ member, isSelf, divided, onPress }: MemberRowProps) {
  const theme = useTheme();
  const name = displayName(member);
  const tag = isSelf ? 'Bạn' : member.relationshipType;
  const rowStyle = [styles.member, divided && { borderTopWidth: 1, borderTopColor: theme.border }];

  const content = (
    <>
      <Avatar name={name} />
      <View style={styles.text}>
        <View style={styles.memberName}>
          <ThemedText type="label" style={styles.shrink}>
            {name}
          </ThemedText>
          {tag ? (
            <View
              style={[
                styles.tag,
                { backgroundColor: isSelf ? theme.primary : theme.backgroundSelected },
              ]}>
              <ThemedText type="micro" themeColor={isSelf ? 'onPrimary' : 'text'}>
                {tag}
              </ThemedText>
            </View>
          ) : null}
        </View>
        <ThemedText type="caption" themeColor="textSecondary">
          {ROLE_LABEL[member.memberRole]}
        </ThemedText>
      </View>
    </>
  );

  if (!onPress) return <View style={rowStyle}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Đổi quyền hoặc thu hồi quyền truy cập"
      onPress={onPress}
      style={({ pressed }) => [rowStyle, pressed && styles.pressed]}>
      {content}
      <Icon name="chevron-right" size={24} color={theme.textSecondary} />
    </Pressable>
  );
}

function MemberSkeleton() {
  return (
    <View style={styles.member}>
      <Skeleton width={40} height={40} radius={20} />
      <View style={styles.skeletonText}>
        <Skeleton width="60%" height={16} />
        <Skeleton width="35%" height={14} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.card,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    padding: Spacing.three,
    minHeight: 80,
  },
  // Shared by every text column that has to give way to the item beside it.
  text: {
    flex: 1,
  },
  flipped: {
    transform: [{ rotate: '180deg' }],
  },
  pressed: {
    opacity: 0.7,
  },
  group: {
    borderTopWidth: 1,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    minHeight: 48,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  member: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    paddingVertical: Spacing.twoHalf,
  },
  memberName: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    columnGap: Spacing.two,
    rowGap: Spacing.half,
  },
  shrink: {
    flexShrink: 1,
  },
  tag: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: Radius.input,
  },
  skeletonText: {
    flex: 1,
    gap: Spacing.two,
  },
});
