import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { View, type ColorValue } from 'react-native';

// SF Symbols on iOS, Material Symbols (the set Stitch uses) on Android.
const symbols = {
  add: { ios: 'plus', android: 'add', web: 'add' },
  schedule: { ios: 'clock', android: 'schedule', web: 'schedule' },
  person: { ios: 'person', android: 'person', web: 'person' },
  lock: { ios: 'lock', android: 'lock', web: 'lock' },
  mail: { ios: 'envelope', android: 'mail', web: 'mail' },
  call: { ios: 'phone', android: 'call', web: 'call' },
  visibility: { ios: 'eye', android: 'visibility', web: 'visibility' },
  'visibility-off': { ios: 'eye.slash', android: 'visibility_off', web: 'visibility_off' },
  'arrow-forward': { ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' },
  home: { ios: 'house', android: 'home', web: 'home' },
  'calendar-month': { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  'health-and-safety': {
    ios: 'stethoscope',
    android: 'health_and_safety',
    web: 'health_and_safety',
  },
  assessment: { ios: 'chart.bar', android: 'assessment', web: 'assessment' },
  'monitor-heart': { ios: 'waveform.path.ecg', android: 'monitor_heart', web: 'monitor_heart' },
  'expand-more': { ios: 'chevron.down', android: 'expand_more', web: 'expand_more' },
  'chevron-right': { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  'open-in-full': { ios: 'arrow.up.left.and.arrow.down.right', android: 'open_in_full', web: 'open_in_full' },
  history: { ios: 'clock.arrow.circlepath', android: 'history', web: 'history' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  'priority-high': { ios: 'exclamationmark', android: 'priority_high', web: 'priority_high' },
  remove: { ios: 'minus', android: 'remove', web: 'remove' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  'check-circle': { ios: 'checkmark.circle', android: 'check_circle', web: 'check_circle' },
  edit: { ios: 'pencil', android: 'edit', web: 'edit' },
  group: { ios: 'person.2', android: 'group', web: 'group' },
  medication: { ios: 'pills', android: 'medication', web: 'medication' },
  'medical-information': {
    ios: 'cross.case',
    android: 'medical_information',
    web: 'medical_information',
  },
  'directions-walk': { ios: 'figure.walk', android: 'directions_walk', web: 'directions_walk' },
  'contact-emergency': {
    ios: 'person.crop.circle.badge.exclamationmark',
    android: 'contact_emergency',
    web: 'contact_emergency',
  },
  'location-on': { ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' },
  warning: { ios: 'exclamationmark.triangle', android: 'warning', web: 'warning' },
  notifications: { ios: 'bell', android: 'notifications', web: 'notifications' },
  smartphone: { ios: 'iphone', android: 'smartphone', web: 'smartphone' },
  desktop: { ios: 'desktopcomputer', android: 'desktop_windows', web: 'desktop_windows' },
  chat: { ios: 'bubble.left', android: 'chat_bubble', web: 'chat_bubble' },
  more: { ios: 'ellipsis', android: 'more_horiz', web: 'more_horiz' },
  notes: { ios: 'note.text', android: 'notes', web: 'notes' },
  'photo-camera': { ios: 'camera', android: 'photo_camera', web: 'photo_camera' },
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
