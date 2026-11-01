import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import type { ReactNode } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ConfirmDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  /** The destructive action, e.g. "Lưu trữ". */
  confirmLabel: string;
  /** The request is on its way: the confirm button reads "Đang…" and nothing can be closed. */
  busy?: boolean;
  /** Why the last attempt failed. Shown above the buttons. */
  error?: string;
  /** Extra content under the message, e.g. a note field. */
  children?: ReactNode;
  /** `primary` when the action is not destructive, e.g. skipping a dose. */
  confirmVariant?: 'danger' | 'primary';
  /** The button that closes without acting. "Hủy" unless that would sit next to "Hủy lịch". */
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/**
 * Asks before an action that cannot be undone from the app. In-app rather than `Alert.alert`, so
 * it carries the app's theme and can hold a field (e.g. the cancellation reason).
 */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  busy = false,
  error,
  children,
  confirmVariant = 'danger',
  cancelLabel = 'Hủy',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const cancel = () => {
    if (!busy) onCancel();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduceMotion ? 'none' : 'fade'}
      onRequestClose={cancel}>
      <KeyboardAvoidingView
        style={styles.center}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Pressable
          accessibilityLabel="Đóng"
          onPress={cancel}
          style={[StyleSheet.absoluteFill, { backgroundColor: theme.scrim }]}
        />
        <ThemedView type="surface" style={styles.dialog} accessibilityViewIsModal>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled">
            <ThemedText type="cardTitle" accessibilityRole="header">
              {title}
            </ThemedText>
            <ThemedText type="body" themeColor="textSecondary">
              {message}
            </ThemedText>
            {children}
            {error ? (
              <ThemedText type="caption" themeColor="error" role="alert" accessibilityLiveRegion="polite">
                {error}
              </ThemedText>
            ) : null}
            <View style={styles.actions}>
              <Button
                variant={confirmVariant}
                label={busy ? 'Đang xử lý…' : confirmLabel}
                loading={busy}
                onPress={onConfirm}
              />
              <Button variant="outline" label={cancelLabel} disabled={busy} onPress={cancel} />
            </View>
          </ScrollView>
        </ThemedView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.four,
  },
  dialog: {
    borderRadius: Radius.card,
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
    maxHeight: '100%',
    overflow: 'hidden',
  },
  scroll: {
    flexShrink: 1,
  },
  content: {
    gap: Spacing.twoHalf,
    padding: Spacing.four,
  },
  actions: {
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
});
