import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { View, type ColorValue } from 'react-native';

// SF Symbols on iOS, Material Symbols (the set Stitch uses) on Android and web.
const symbols = {
  person: { ios: 'person', android: 'person', web: 'person' },
  lock: { ios: 'lock', android: 'lock', web: 'lock' },
  mail: { ios: 'envelope', android: 'mail', web: 'mail' },
  call: { ios: 'phone', android: 'call', web: 'call' },
  visibility: { ios: 'eye', android: 'visibility', web: 'visibility' },
  'visibility-off': { ios: 'eye.slash', android: 'visibility_off', web: 'visibility_off' },
  'arrow-forward': { ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' },
} as const satisfies Record<string, SymbolViewProps['name']>;

export type IconName = keyof typeof symbols;

type IconProps = {
  name: IconName;
  size?: number;
  color: ColorValue;
};

export function Icon({ name, size = 20, color }: IconProps) {
  return (
    <View aria-hidden>
      <SymbolView name={symbols[name]} size={size} tintColor={color} />
    </View>
  );
}
