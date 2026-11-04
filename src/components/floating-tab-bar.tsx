import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, {
  cancelAnimation, Easing, FadeInRight, ReduceMotion, useAnimatedProps, useAnimatedStyle,
  useReducedMotion, useSharedValue, withDelay, withSequence, withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, G, Mask, Path, Rect } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { Elly, Fonts, Radius, Spacing, TabBar, cardShadow, tabIndicatorShadow, tabShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { dismissEllyHint, ellyHintThisLaunch, openElly } from '@/services/elly';

const AnimatedPath = Animated.createAnimatedComponent(Path);

// The five artboard icons, on a 24 px grid.
const ICONS: Record<string, string[]> = {
  index: ['M3 10.5 12 3l9 7.5', 'M5 9.5V21h14V9.5'],
  schedule: ['M16 2v4M8 2v4M3 10h18'],
  care: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', 'M12 8v6M9 11h6'],
  reports: ['M8 17v-4M12 17V7M16 17v-7'],
  profile: ['M4 21c0-4 4-6 8-6s8 2 8 6'],
};

function TabIcon({ name, selected }: { name: string; selected: boolean }) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    cancelAnimation(scale);
    if (!selected || reduced) { scale.set(1); return; }
    scale.set(TabBar.iconInitialScale);
    scale.set(withDelay(TabBar.iconDelay, withSequence(
      withTiming(TabBar.iconOvershootScale, { duration: TabBar.iconRiseDuration, reduceMotion: ReduceMotion.System }),
      withTiming(1, { duration: TabBar.iconRestDuration, reduceMotion: ReduceMotion.System }),
    ), ReduceMotion.System));
    return () => cancelAnimation(scale);
  }, [selected, reduced, scale]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: reduced ? 1 : scale.get() }] }));
  const shape = (
    <>
      {name === 'schedule' ? <Rect x={3} y={4} width={18} height={18} rx={2} /> : null}
      {name === 'reports' ? <Rect x={3} y={3} width={18} height={18} rx={2} /> : null}
      {name === 'profile' ? <Circle cx={12} cy={8} r={4} /> : null}
      {(ICONS[name] ?? []).map((d) => <Path key={d} d={d} />)}
    </>
  );
  return (
    <Animated.View aria-hidden style={style}>
      <Svg width={TabBar.iconSize} height={TabBar.iconSize} viewBox="0 0 24 24"
        fill="none" stroke={selected ? theme.tabActive : theme.tabInactive}
        strokeWidth={selected ? TabBar.activeStrokeWidth : TabBar.strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        {selected ? <G stroke={theme.tabIndicatorGlow} strokeWidth={TabBar.iconGlowWidth}>{shape}</G> : null}
        {shape}
      </Svg>
    </Animated.View>
  );
}

const bob = {
  animationName: { '0%': { transform: [{ translateY: 0 }] }, '50%': { transform: [{ translateY: -Elly.bob }] }, '100%': { transform: [{ translateY: 0 }] } },
  animationDuration: `${Elly.bobDuration}ms`,
  animationDelay: `${Elly.bobDelay}ms`,
  animationTimingFunction: 'ease-in-out',
  // A few bobs, then still: an endless loop on every tab costs battery and keeps the screen from
  // ever going idle (UI Automator and test tools then cannot read it).
  animationIterationCount: Elly.bobCount,
} as const;

/** The round Elly button over the right end of the bar; opens the quick-ask popup on every tab. */
function EllyButton({ home }: { home: boolean }) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const [hint, setHint] = useState(false);

  useEffect(() => {
    if (!home) return;
    let active = true;
    ellyHintThisLaunch().then((show) => { if (active) setHint(show); });
    return () => { active = false; };
  }, [home]);

  return (
    <>
      {hint && home ? (
        <Animated.View aria-hidden pointerEvents="none"
          entering={FadeInRight.delay(Elly.hintDelay).duration(Elly.hintDuration).reduceMotion(ReduceMotion.System)}
          style={[styles.hint, { backgroundColor: theme.surface, borderColor: theme.border, boxShadow: cardShadow(theme.shadow) }]}>
          <ThemedText type="caption" style={styles.hintText}>Hỏi Elly bất cứ lúc nào</ThemedText>
        </Animated.View>
      ) : null}
      <Animated.View style={[styles.elly, !reduced && bob]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Hỏi Elly"
          onPress={() => { dismissEllyHint(); setHint(false); openElly(); }}
          style={({ pressed }) => [styles.ellyButton, {
            backgroundColor: theme.surface, borderColor: theme.tabIndicator,
            boxShadow: tabIndicatorShadow(theme.tabShadow), opacity: pressed ? 0.85 : 1,
          }]}>
          <Image source={require('@/assets/images/mascot/mascot-avatar.png')} style={[styles.ellyImage, { backgroundColor: theme.backgroundSelected }]} accessibilityElementsHidden />
        </Pressable>
      </Animated.View>
    </>
  );
}

export function FloatingTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const [keyboard, setKeyboard] = useState(Keyboard.isVisible());
  const barWidth = width - insets.left - insets.right - TabBar.marginX * 2;
  const target = (state.index + 0.5) * barWidth / state.routes.length;
  const center = useSharedValue(target);
  const jump = useSharedValue(0);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboard(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(false));
    return () => { show.remove(); hide.remove(); };
  }, []);

  useEffect(() => {
    cancelAnimation(center);
    cancelAnimation(jump);
    if (reduced) { center.set(target); jump.set(0); return; }
    center.set(withTiming(target, {
      duration: TabBar.duration, easing: Easing.bezier(...TabBar.easing), reduceMotion: ReduceMotion.System,
    }));
    jump.set(withSequence(
      withTiming(-TabBar.arcHeight, { duration: TabBar.duration / 2, reduceMotion: ReduceMotion.System }),
      withTiming(0, { duration: TabBar.duration / 2, reduceMotion: ReduceMotion.System }),
    ));
    return () => { cancelAnimation(center); cancelAnimation(jump); };
  }, [target, reduced, center, jump]);

  const notchPath = (cx: number) => {
    'worklet';
    const half = TabBar.notchWidth / 2;
    return `M${cx - half} ${-TabBar.notchLip} C${cx - TabBar.notchOuterControl} ${-TabBar.notchLip} ${cx - TabBar.notchInnerControl} ${TabBar.notchDepth} ${cx} ${TabBar.notchDepth} C${cx + TabBar.notchInnerControl} ${TabBar.notchDepth} ${cx + TabBar.notchOuterControl} ${-TabBar.notchLip} ${cx + half} ${-TabBar.notchLip} Z`;
  };
  const notch = useAnimatedProps(() => ({ d: notchPath(reduced ? target : center.get()) }));
  // The same shape painted in the screen colour, so text scrolling under the bar does not show through.
  const notchFill = useAnimatedProps(() => ({ d: notchPath(reduced ? target : center.get()) }));
  const dot = useAnimatedStyle(() => ({ transform: [
    { translateX: (reduced ? target : center.get()) - TabBar.dotRadius },
    { translateY: reduced ? 0 : jump.get() },
  ] }));

  if (keyboard) return null;

  return (
    <View pointerEvents="box-none" style={[styles.overlay, {
      left: insets.left + TabBar.marginX, right: insets.right + TabBar.marginX,
      bottom: insets.bottom + TabBar.marginBottom,
    }]}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, {
        borderRadius: TabBar.radius, boxShadow: tabShadow(theme.tabShadow, theme.tabEdgeShadow),
      }]}>
        <Svg width={barWidth} height={TabBar.height}>
          <Defs>
            <Mask id="tab-notch" maskUnits="userSpaceOnUse" x={0} y={0} width={barWidth} height={TabBar.height}>
              <Rect width={barWidth} height={TabBar.height} fill="white" />
              <AnimatedPath animatedProps={notch} fill="black" />
            </Mask>
          </Defs>
          <AnimatedPath animatedProps={notchFill} fill={theme.background} />
          <Rect width={barWidth} height={TabBar.height} rx={TabBar.radius}
            fill={theme.tabSurface} mask="url(#tab-notch)" />
        </Svg>
      </View>
      <Animated.View pointerEvents="none" style={[styles.dot, dot, {
        backgroundColor: theme.tabIndicator, boxShadow: tabIndicatorShadow(theme.tabIndicatorGlow),
      }]} />
      <View pointerEvents="box-none" style={styles.buttons}>
        {state.routes.map((route, index) => {
          const selected = index === state.index;
          const title = descriptors[route.key].options.title ?? route.name;
          return (
            <Pressable key={route.key} accessibilityRole="tab" accessibilityLabel={title}
              accessibilityState={{ selected }} style={styles.button}
              onPress={() => {
                const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!selected && !event.defaultPrevented) navigateToTab(route.key);
              }}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}>
              <View pointerEvents="none" style={styles.icon}>
                <TabIcon name={route.name} selected={selected} />
              </View>
            </Pressable>
          );
        })}
      </View>
      <EllyButton home={state.routes[state.index]?.name === 'index'} />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', height: TabBar.height },
  // Keep the moving cutout outside the touch regions; each target still has 53 px of height.
  buttons: { flex: 1, flexDirection: 'row', paddingTop: TabBar.notchDepth },
  button: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  icon: { transform: [{ translateY: -TabBar.notchDepth / 2 }] },
  dot: {
    position: 'absolute', top: TabBar.dotOffsetY - TabBar.dotRadius,
    width: TabBar.dotRadius * 2, height: TabBar.dotRadius * 2, borderRadius: TabBar.dotRadius,
  },
  elly: { position: 'absolute', right: Elly.buttonRight, bottom: TabBar.height + Elly.buttonAboveBar },
  ellyButton: {
    width: Elly.button, height: Elly.button, borderRadius: Elly.button / 2, borderWidth: Elly.buttonBorder,
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  ellyImage: { width: Elly.buttonImage, height: Elly.buttonImage, borderRadius: Elly.buttonImage / 2 },
  hint: {
    position: 'absolute', right: Elly.buttonRight + Elly.button + Spacing.two,
    bottom: TabBar.height + Elly.buttonAboveBar + Spacing.twoHalf,
    paddingHorizontal: Spacing.twoHalf, paddingVertical: Spacing.two, borderWidth: 1,
    borderRadius: Radius.card, borderBottomRightRadius: Spacing.one,
  },
  hintText: { fontFamily: Fonts.medium },
});
