import { useState, type Ref } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Fonts, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type TextFieldProps = TextInputProps & {
  label: string;
  icon: IconName;
  error?: string;
  helper?: string;
  /** Password field: hides the text and adds a show/hide toggle. */
  secure?: boolean;
  ref?: Ref<TextInput>;
};

// Inner padding shrinks as the border grows so the content does not shift on focus.
const INSET = 15;

export function TextField({
  label,
  icon,
  error,
  helper,
  secure = false,
  ref,
  style,
  onFocus,
  onBlur,
  ...rest
}: TextFieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(secure);

  const borderColor = error ? theme.error : focused ? theme.primary : theme.outline;
  const borderWidth = error || focused ? 2 : 1;
  const message = error || helper;

  return (
    <View style={styles.field}>
      <ThemedText type="label">{label}</ThemedText>

      <View
        style={[
          styles.box,
          {
            backgroundColor: theme.surface,
            borderColor,
            borderWidth,
            paddingLeft: INSET - borderWidth,
            paddingRight: secure ? 0 : INSET - borderWidth,
          },
        ]}>
        <Icon name={icon} color={theme.textSecondary} />
        <TextInput
          ref={ref}
          accessibilityLabel={error ? `${label}. ${error}` : label}
          aria-invalid={Boolean(error)}
          placeholderTextColor={theme.placeholder}
          secureTextEntry={hidden}
          style={[styles.input, { color: theme.text }, style]}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          {...rest}
        />
        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Hiện mật khẩu' : 'Ẩn mật khẩu'}
            onPress={() => setHidden(!hidden)}
            style={styles.toggle}>
            <Icon name={hidden ? 'visibility' : 'visibility-off'} color={theme.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      {message ? (
        <ThemedText
          type="caption"
          themeColor={error ? 'error' : 'textSecondary'}
          role={error ? 'alert' : undefined}
          accessibilityLiveRegion={error ? 'polite' : 'none'}
          style={styles.message}>
          {message}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: 6,
  },
  box: {
    minHeight: 52,
    borderRadius: Radius.input,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  input: {
    flex: 1,
    alignSelf: 'stretch',
    paddingVertical: 12,
    fontFamily: Fonts.regular,
    fontSize: 16,
    // The box border already shows focus; hide the browser's own outline on web.
    // `outlineWidth: 0` alone is not enough: Chrome still draws its `auto` ring unless
    // the style is a non-auto one.
    outlineStyle: 'solid',
    outlineWidth: 0,
  },
  toggle: {
    width: 44,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    // field gap is 6, the spec wants 4 below the input.
    marginTop: -2,
  },
});
