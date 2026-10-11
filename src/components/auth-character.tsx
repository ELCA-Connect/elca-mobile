import { Image } from 'expo-image';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

// Cut-outs of the ELCA characters. `ratio` is width / height of the artwork.
const characters = {
  mascot: { source: require('@/assets/images/characters/mascot.webp'), ratio: 740 / 900 },
  grandma: { source: require('@/assets/images/characters/grandma.webp'), ratio: 450 / 500 },
  grandpa: { source: require('@/assets/images/characters/grandpa.webp'), ratio: 470 / 480 },
};

const EDGE = 12;

type AuthCharacterProps = {
  who: keyof typeof characters;
  height: number;
  align: 'center' | 'right';
  /** How far the artwork drops below the header's bottom edge, so the wave hides its cut-off. */
  sink: number;
};

/** A character standing in an AuthHeader. Pass it as the header's child. */
export function AuthCharacter({ who, height, align, sink }: AuthCharacterProps) {
  const { width: windowWidth } = useWindowDimensions();
  const { source, ratio } = characters[who];
  const width = height * ratio;
  const left = align === 'center' ? (windowWidth - width) / 2 : windowWidth - width - EDGE;

  return (
    <Animated.View
      entering={FadeIn.duration(240).delay(120).reduceMotion(ReduceMotion.System)}
      style={[styles.character, { width, height, left, bottom: -sink }]}>
      <Image source={source} contentFit="contain" style={styles.image} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  character: {
    position: 'absolute',
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
