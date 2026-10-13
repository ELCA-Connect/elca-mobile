import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { initials } from '@/utils/format';

type AvatarProps = {
  /** The initials are taken from this. */
  name: string;
  size?: number;
};

/** Initials on a tinted circle: the backend has no profile photos. */
export function Avatar({ name, size = 40 }: AvatarProps) {
  const theme = useTheme();

  return (
    <View
      aria-hidden
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: theme.backgroundSelected,
        },
      ]}>
      {/* Fixed size: the circle does not grow with the system text size. */}
      <ThemedText
        allowFontScaling={false}
        style={{ fontFamily: Fonts.bold, fontSize: size * 0.36, color: theme.primary }}>
        {initials(name)}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
