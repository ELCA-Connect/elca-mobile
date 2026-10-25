import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { ChoiceChips } from '@/components/choice-chips';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice } from '@/components/error-notice';
import { Skeleton } from '@/components/skeleton';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing, cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  getElderMembers,
  getElderProfile,
  revokeElderMember,
  updateElderMember,
  type ElderMember,
  type ElderProfileDetail,
} from '@/services/api';
import { ApiError, errorMessage } from '@/utils/api-request';
import {
  INVITE_ROLES,
  memberBody,
  validateMember,
  type InviteErrors,
  type MemberValues,
} from '@/utils/elder-form';
import { displayName } from '@/utils/format';
import { leave } from '@/utils/navigation';

const CONFLICT =
  'Thành viên này vừa được người khác cập nhật. Quay lại rồi mở lại để sửa trên bản mới nhất.';

// Artboard `MemberEdit`. The title and the back button come from the stack header.
export default function MemberScreen() {
  const { id, memberId } = useLocalSearchParams<{ id: string; memberId: string }>();
  const [data, setData] = useState<{ elder: ElderProfileDetail; member?: ElderMember }>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  // The API has no "get one member", so the member comes out of the group list.
  useEffect(() => {
    Promise.all([getElderProfile(id), getElderMembers(id)]).then(
      ([elder, members]) => setData({ elder, member: members.find((item) => item.id === memberId) }),
      (caught: unknown) => setError(errorMessage(caught)),
    );
  }, [id, memberId, attempt]);

  function retry() {
    setError(undefined);
    setAttempt((count) => count + 1);
  }

  if (!data) {
    return (
      <ThemedView style={styles.screen}>
        <View style={styles.content}>
          {error ? (
            <ErrorNotice message={error} onRetry={retry} />
          ) : (
            <View accessible accessibilityLabel="Đang tải thành viên" style={styles.loading}>
              <Skeleton width="100%" height={96} radius={Radius.card} />
              <Skeleton width="100%" height={160} radius={Radius.card} />
              <Skeleton width="100%" height={80} radius={Radius.input} />
            </View>
          )}
        </View>
      </ThemedView>
    );
  }

  const { elder, member } = data;
  // BR-18, BR-19: only the owner, never on the owner. A link opened by someone else ends here.
  if (
    elder.currentUserRole !== 'OWNER' ||
    !member ||
    member.status !== 'ACTIVE' ||
    member.memberRole === 'OWNER'
  ) {
    return (
      <ThemedView style={styles.screen}>
        <EmptyState
          icon="group"
          title="Không đổi được quyền"
          message="Chỉ chủ hồ sơ đổi được quyền của các thành viên khác trong nhóm chăm sóc."
          action={{ label: 'Quay lại', onPress: () => leave() }}
        />
      </ThemedView>
    );
  }

  return <MemberForm elder={elder} member={member} />;
}

function MemberForm({ elder, member }: { elder: ElderProfileDetail; member: ElderMember }) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  const [values, setValues] = useState<MemberValues>({
    memberRole: member.memberRole === 'EDITOR' ? 'EDITOR' : 'VIEWER',
    relationshipType: member.relationshipType ?? '',
  });
  const [errors, setErrors] = useState<InviteErrors>({});
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [revokeError, setRevokeError] = useState<string>();
  const relationship = useRef<TextInputInstance>(null);
  const name = displayName(member);

  async function save() {
    const found = validateMember(values);
    setErrors(found);
    if (found.relationshipType) {
      relationship.current?.focus();
      return;
    }

    const body = memberBody(values, member);
    if (!body) {
      leave();
      return;
    }

    setSaving(true);
    setFormError(undefined);
    try {
      await updateElderMember(elder.id, member.id, { ...body, version: member.version });
      // The care group is read again when the profile tab regains focus.
      leave();
    } catch (caught) {
      const fieldError =
        caught instanceof ApiError
          ? caught.errors.find((item) => item.field === 'relationshipType')?.message
          : undefined;
      if (fieldError) {
        setErrors({ relationshipType: fieldError });
        relationship.current?.focus();
      } else {
        setFormError(caught instanceof ApiError && caught.status === 409 ? CONFLICT : errorMessage(caught));
      }
      setSaving(false);
    }
  }

  async function revoke() {
    setRevoking(true);
    setRevokeError(undefined);
    try {
      await revokeElderMember(elder.id, member.id, member.version);
      setConfirming(false);
      leave();
    } catch (caught) {
      setRevokeError(caught instanceof ApiError && caught.status === 409 ? CONFLICT : errorMessage(caught));
      setRevoking(false);
    }
  }

  const busy = saving || revoking;

  return (
    <ThemedView style={styles.screen}>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: bottom + Spacing.four }]}>
        <ThemedView
          type="surface"
          style={[
            styles.identity,
            { borderColor: theme.border, boxShadow: cardShadow(theme.shadow) },
          ]}>
          <Avatar name={name} size={56} />
          <View style={styles.flex}>
            <ThemedText type="cardTitle">{name}</ThemedText>
            {name === member.email ? null : (
              <ThemedText type="caption" themeColor="textSecondary">
                {member.email}
              </ThemedText>
            )}
            <ThemedText type="caption" themeColor="textSecondary">
              {`Trong nhóm chăm sóc ${elder.fullName}`}
            </ThemedText>
          </View>
        </ThemedView>

        <ChoiceChips
          label="Quyền"
          options={INVITE_ROLES}
          value={values.memberRole}
          disabled={busy}
          onChange={(value) =>
            setValues({ ...values, memberRole: value as MemberValues['memberRole'] })
          }
        />
        <TextField
          ref={relationship}
          label="Quan hệ với người thân (không bắt buộc)"
          value={values.relationshipType}
          error={errors.relationshipType}
          placeholder="Ví dụ: Con gái"
          editable={!busy}
          onChangeText={(text) => {
            setValues({ ...values, relationshipType: text });
            if (errors.relationshipType) setErrors({});
          }}
          onBlur={() => setErrors(validateMember(values))}
        />

        <View style={styles.spacer} />
        {formError ? (
          <ThemedText
            type="caption"
            themeColor="error"
            role="alert"
            accessibilityLiveRegion="polite"
            style={styles.centered}>
            {formError}
          </ThemedText>
        ) : null}
        <Button
          label={saving ? 'Đang lưu…' : 'Lưu thay đổi'}
          loading={saving}
          disabled={revoking}
          onPress={save}
        />

        <View style={[styles.danger, { borderTopColor: theme.border }]}>
          <Button
            variant="danger"
            label="Thu hồi quyền truy cập"
            disabled={saving}
            onPress={() => {
              setRevokeError(undefined);
              setConfirming(true);
            }}
          />
          <ThemedText type="micro" themeColor="textSecondary" style={styles.centered}>
            {`${member.firstName || name} sẽ không còn xem được hồ sơ này. Bạn có thể mời lại sau.`}
          </ThemedText>
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={confirming}
        title={`Thu hồi quyền của ${name}?`}
        message={`${name} sẽ không còn xem được hồ sơ ${elder.fullName} và nhóm chăm sóc.`}
        confirmLabel="Thu hồi"
        busy={revoking}
        error={revokeError}
        onConfirm={revoke}
        onCancel={() => setConfirming(false)}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.four,
    gap: Spacing.four,
  },
  loading: {
    gap: Spacing.three,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.card,
    borderWidth: 1,
  },
  flex: {
    flex: 1,
  },
  spacer: {
    flexGrow: 1,
  },
  centered: {
    textAlign: 'center',
  },
  danger: {
    gap: Spacing.two,
    paddingTop: Spacing.three,
    borderTopWidth: 1,
  },
});
