import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { initials } from '@/utils/format';

type AvatarProps = {
  /** The initials are taken from this. */
  name: string;
  size?: number;
  /** A photo. Without one, or when it fails to load (signed URLs expire), the initials show. */
  uri?: string | null;
};

/** A photo or initials on a tinted circle. */
export function Avatar({ name, size = 40, uri }: AvatarProps) {
  const theme = useTheme();
  // The uri that failed, so a new one (a fresh signed URL, a newly picked photo) is tried again.
  const [failed, setFailed] = useState<string>();
  const photo = uri && uri !== failed ? uri : undefined;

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
      {photo ? (
        <Image
          source={photo}
          contentFit="cover"
          transition={150}
          onError={() => setFailed(photo)}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        // Fixed size: the circle does not grow with the system text size.
        <ThemedText
          allowFontScaling={false}
          style={{ fontFamily: Fonts.bold, fontSize: size * 0.36, color: theme.primary }}>
          {initials(name)}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
