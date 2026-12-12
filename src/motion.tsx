// Micro-interaction building blocks. Plain React Native Animated so they work on iOS, Android and web
// without extra native setup.
import * as Haptics from 'expo-haptics';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, type StyleProp, Text, type TextStyle, type ViewStyle } from 'react-native';
import { motion } from './theme';

export const native = Platform.OS !== 'web';

/** Respect the system "reduce motion" setting: entrances become instant. */
let reduceMotion = false;
AccessibilityInfo.isReduceMotionEnabled?.()
  .then((v) => (reduceMotion = v))
  .catch(() => {});
export const prefersReducedMotion = () => reduceMotion;

export const haptic = {
  tap: () => native && Haptics.selectionAsync().catch(() => {}),
  thunk: () => native && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}),
  win: () => native && Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
};

/** Rises 14pt and fades in. Use `delay` with motion.stagger for lists. */
export function FadeInUp({
  children,
  delay = 0,
  distance = 14,
  style,
}: {
  children: ReactNode;
  delay?: number;
  distance?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const v = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) return;
    Animated.timing(v, {
      toValue: 1,
      duration: motion.slow,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: native,
    }).start();
  }, [v, delay]);
  return (
    <Animated.View
      style={[
        style,
        { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }] },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/**
 * A sticker being slapped onto the page: drops in big, overshoots, settles at its tilt.
 * Re-runs whenever `trigger` changes (e.g. the tier name).
 */
export function SlapIn({
  children,
  delay = 0,
  rotate = -8,
  trigger,
  style,
}: {
  children: ReactNode;
  delay?: number;
  rotate?: number;
  trigger?: unknown;
  style?: StyleProp<ViewStyle>;
}) {
  const v = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) return;
    v.setValue(0);
    Animated.sequence([
      Animated.delay(delay),
      Animated.spring(v, { toValue: 1, friction: 4.5, tension: 140, useNativeDriver: native }),
    ]).start();
  }, [v, delay, trigger]);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }),
          transform: [
            { scale: v.interpolate({ inputRange: [0, 1], outputRange: [1.9, 1] }) },
            { rotate: v.interpolate({ inputRange: [0, 1], outputRange: [`${rotate - 14}deg`, `${rotate}deg`] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Gentle endless bob + sway, for hero stickers. */
export function Float({
  children,
  amplitude = 6,
  duration = 2600,
  delay = 0,
  style,
}: {
  children: ReactNode;
  amplitude?: number;
  duration?: number;
  delay?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: duration / 2, delay, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
        Animated.timing(v, { toValue: 0, duration: duration / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, duration, delay]);
  return (
    <Animated.View
      style={[
        style,
        {
          transform: [
            { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -amplitude] }) },
            { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-2deg', '2deg'] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Slow endless spin, for starbursts. */
export function Spin({ children, duration = 14000, style }: { children: ReactNode; duration?: number; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: native }));
    loop.start();
    return () => loop.stop();
  }, [v, duration]);
  return (
    <Animated.View style={[style, { transform: [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]}>
      {children}
    </Animated.View>
  );
}

/** A number that rolls up to its value (and rolls between values when it changes). */
export function CountUp({
  value,
  decimals = 1,
  duration = 700,
  delay = 0,
  style,
  prefix = '',
  suffix = '',
}: {
  value: number;
  decimals?: number;
  duration?: number;
  delay?: number;
  style?: StyleProp<TextStyle>;
  prefix?: string;
  suffix?: string;
}) {
  const from = useRef(reduceMotion ? value : 0);
  const [shown, setShown] = useState(from.current);
  useEffect(() => {
    if (reduceMotion) {
      setShown(value);
      return;
    }
    const v = new Animated.Value(from.current);
    const id = v.addListener(({ value: x }) => setShown(x));
    const anim = Animated.timing(v, { toValue: value, duration, delay, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    anim.start(() => (from.current = value));
    return () => {
      anim.stop();
      v.removeListener(id);
    };
  }, [value, duration, delay]);
  return (
    <Text style={style} accessibilityLabel={`${prefix}${value.toFixed(decimals)}${suffix}`}>
      {prefix}
      {shown.toFixed(decimals)}
      {suffix}
    </Text>
  );
}

/** Returns an Animated.Value and a `pop()` that briefly scales it up — for "this changed!" moments. */
export function usePop(scale = 1.18) {
  const v = useRef(new Animated.Value(1)).current;
  const pop = () => {
    if (reduceMotion) return;
    v.setValue(scale);
    Animated.spring(v, { toValue: 1, friction: 4, tension: 220, useNativeDriver: native }).start();
  };
  return [v, pop] as const;
}

/** Returns an Animated.Value and a `wiggle()` — a quick rotate shake. Interpolate it to degrees. */
export function useWiggle() {
  const v = useRef(new Animated.Value(0)).current;
  const wiggle = () => {
    if (reduceMotion) return;
    v.setValue(0);
    Animated.sequence(
      [1, -1, 0.6, -0.4, 0].map((toValue) => Animated.timing(v, { toValue, duration: 70, useNativeDriver: native })),
    ).start();
  };
  return [v, wiggle] as const;
}
