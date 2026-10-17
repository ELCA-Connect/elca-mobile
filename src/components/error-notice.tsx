import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

type ErrorNoticeProps = {
  message: string;
  onRetry: () => void;
};

/** A failed load: what went wrong, and the way to try again. */
export function ErrorNotice({ message, onRetry }: ErrorNoticeProps) {
  return (
    <View style={styles.notice}>
      <ThemedText
        type="body"
        themeColor="error"
        role="alert"
        accessibilityLiveRegion="polite"
        style={styles.message}>
        {message}
      </ThemedText>
      <Button variant="outline" label="Thử lại" onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    gap: Spacing.three,
  },
  message: {
    textAlign: 'center',
  },
});
