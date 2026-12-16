import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  type LayoutChangeEvent,
  Pressable,
  type StyleProp,
  StyleSheet,
  Text,
  TextInput,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptic, native, prefersReducedMotion, usePop } from '../motion';
import { color, grid, motion, palette, stroke, type } from '../theme';

// ---------- Type helpers ----------

export function Label({ children, style, color: c }: { children: ReactNode; style?: StyleProp<TextStyle>; color?: string }) {
  return <Text style={[type.label, { color: c ?? color.text.primary }, style]}>{children}</Text>;
}

export function Rule({ weight = stroke.rule, style }: { weight?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: weight, backgroundColor: color.border.strong }, style]} />;
}

// ---------- Layout ----------

/** Top bar: "← BACK" on the left, an optional action on the right. */
export function TopBar({
  back = 'Back',
  onBack,
  right,
  onRight,
  tint = color.text.primary,
}: {
  back?: string | null;
  onBack?: () => void;
  right?: ReactNode;
  onRight?: () => void;
  tint?: string;
}) {
  const goBack = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/lists')));
  return (
    <View style={styles.topBar}>
      {back ? (
        <Pressable onPress={goBack} hitSlop={12} accessibilityRole="button" accessibilityLabel={`Back to ${back}`}>
          <Label color={tint}>← {back}</Label>
        </Pressable>
      ) : (
        <View />
      )}
      {typeof right === 'string' ? (
        <Pressable onPress={onRight} hitSlop={12} accessibilityRole="button" disabled={!onRight}>
          <Label color={tint}>{right}</Label>
        </Pressable>
      ) : (
        right
      )}
    </View>
  );
}

/** Safe-area padded page on the cream canvas. */
export function Page({ children, bg = color.surface.canvas, style }: { children: ReactNode; bg?: string; style?: StyleProp<ViewStyle> }) {
  const insets = useSafeAreaInsets();
  return <View style={[{ flex: 1, backgroundColor: bg, paddingTop: insets.top }, style]}>{children}</View>;
}

// ---------- Buttons ----------

/**
 * Hard-shadow button. On press the face drops into its shadow — like pressing a sticker flat.
 * Variants from "Button": Primary (ink block), Secondary (outline), Sticker (mustard pill).
 */
export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  style,
  icon = 'arrow-forward',
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'sticker';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  icon?: keyof typeof Ionicons.glyphMap | null;
}) {
  const press = useRef(new Animated.Value(0)).current;
  const sticker = variant === 'sticker';
  const depth = sticker ? 4 : 0;
  const to = (v: number) =>
    Animated.timing(press, { toValue: v, duration: motion.fast / 2, useNativeDriver: native }).start();
  const face = {
    primary: { backgroundColor: palette.ink, borderColor: palette.ink },
    secondary: { backgroundColor: 'transparent', borderColor: palette.ink },
    sticker: { backgroundColor: palette.mustard, borderColor: palette.ink },
  }[variant];
  const fg = variant === 'primary' ? palette.cream : palette.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPressIn={() => to(1)}
      onPressOut={() => to(0)}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={[{ opacity: disabled ? 0.35 : 1 }, style]}
    >
      {depth > 0 && <View style={[styles.btn, styles.btnShadow, sticker && styles.pill, { transform: [{ translateX: depth }, { translateY: depth }] }]} />}
      <Animated.View
        style={[
          styles.btn,
          sticker && styles.pill,
          face,
          {
            transform: depth
              ? [
                  { translateX: press.interpolate({ inputRange: [0, 1], outputRange: [0, depth] }) },
                  { translateY: press.interpolate({ inputRange: [0, 1], outputRange: [0, depth] }) },
                ]
              : [{ scale: press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.97] }) }],
          },
        ]}
      >
        <Text style={[type.label, { fontSize: 13, color: fg }]}>{title}</Text>
        {icon ? (
          <Animated.View style={{ transform: [{ translateX: press.interpolate({ inputRange: [0, 1], outputRange: [0, 6] }) }] }}>
            <Ionicons name={icon} size={22} color={fg} />
          </Animated.View>
        ) : null}
      </Animated.View>
    </Pressable>
  );
}

/** Generic pressable that shrinks a touch on press. */
export function PressScale({
  children,
  onPress,
  style,
  scaleTo = 0.97,
  accessibilityLabel,
}: {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  accessibilityLabel?: string;
}) {
  const v = useRef(new Animated.Value(1)).current;
  const to = (x: number) => Animated.spring(v, { toValue: x, friction: 6, tension: 300, useNativeDriver: native }).start();
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => to(scaleTo)}
      onPressOut={() => to(1)}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      <Animated.View style={[style, { transform: [{ scale: v }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

// ---------- Rubric scale ----------

/** "Rubric scale": a criterion row with ten square cells. Cells up to the pick are ink, the pick is red. */
export function RubricScale({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  value: number | undefined;
  onChange: (v: number) => void;
}) {
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Text style={[type.heading, { color: color.text.primary }]}>{label}</Text>
        <Text style={[type.bodySmall, { color: color.text.muted }]}>{hint}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 4 }} accessibilityRole="adjustable" accessibilityLabel={`${label}, ${value ?? 'not rated'} out of 10`}>
        {Array.from({ length: 10 }, (_, i) => (
          <ScaleCell key={i} n={i + 1} value={value} onPress={() => onChange(i + 1)} />
        ))}
      </View>
    </View>
  );
}

function ScaleCell({ n, value, onPress }: { n: number; value: number | undefined; onPress: () => void }) {
  const [scale, pop] = usePop(1.22);
  const picked = value === n;
  const filled = value != null && n < value;
  const wasPicked = useRef(picked);
  useEffect(() => {
    if (picked && !wasPicked.current) pop();
    wasPicked.current = picked;
  }, [picked, pop]);
  const bg = picked ? palette.red : filled ? palette.ink : value == null ? palette.ink : palette.paper;
  const fg = picked || filled || value == null ? palette.cream : color.text.muted;
  return (
    <Pressable
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={{ flex: 1 }}
      accessibilityRole="button"
      accessibilityLabel={`${n}`}
      accessibilityState={{ selected: picked }}
      hitSlop={{ top: 6, bottom: 6 }}
    >
      <Animated.View
        style={[
          styles.cell,
          { backgroundColor: bg, borderColor: picked ? palette.red : palette.ink, transform: [{ scale }], zIndex: picked ? 2 : 0 },
        ]}
      >
        <Text style={{ fontFamily: type.label.fontFamily, fontSize: 12, color: fg }}>{n}</Text>
      </Animated.View>
    </Pressable>
  );
}

// ---------- Score bar ----------

/** "Score bar": label + numeral, then a bar that fills from the left on mount. */
export function ScoreBar({ label, score, highlight, delay = 0, display }: { label: string; score: number; highlight?: boolean; delay?: number; /** Shown instead of the score, e.g. "24%". */ display?: string }) {
  const filled = Math.max(0, Math.min(20, Math.round(score * 2)));
  const reduce = prefersReducedMotion();
  const vals = useRef(Array.from({ length: 20 }, () => new Animated.Value(reduce ? 1 : 0))).current;
  useEffect(() => {
    if (reduce) return;
    Animated.sequence([
      Animated.delay(delay),
      Animated.stagger(
        28,
        vals.slice(0, filled).map((v) => Animated.timing(v, { toValue: 1, duration: 140, easing: Easing.out(Easing.cubic), useNativeDriver: native })),
      ),
    ]).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filled]);
  const fill = highlight ? palette.red : palette.ink;
  return (
    <View style={{ gap: 6 }} accessibilityLabel={display ? `${label} ${display}` : `${label} ${score.toFixed(1)} out of 10`}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <Label>{label}</Label>
        <Text style={[type.numeral, { fontSize: 22, lineHeight: 24, color: highlight ? color.text.accent : color.text.primary }]}>{display ?? score.toFixed(1)}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 2, height: 10 }}>
        {vals.map((v, i) => (
          <View key={i} style={{ flex: 1, backgroundColor: palette.stone }}>
            {i < filled && (
              <Animated.View
                style={{
                  ...StyleSheet.absoluteFill,
                  backgroundColor: fill,
                  opacity: v,
                  transform: [{ scaleY: v.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) }],
                }}
              />
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

// ---------- Segment ----------

/** "Segment": tabs over a rule; the red underline slides to the active tab. */
export function Segment<T extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: { key: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const [width, setWidth] = useState(0);
  const idx = Math.max(0, options.findIndex((o) => o.key === value));
  const x = useRef(new Animated.Value(idx)).current;
  useEffect(() => {
    Animated.spring(x, { toValue: idx, friction: 8, tension: 120, useNativeDriver: native }).start();
  }, [idx, x]);
  const seg = width / options.length;
  return (
    <View style={style} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} accessibilityRole="tablist">
      <View style={{ flexDirection: 'row', gap: grid.gutter }}>
        {options.map((o) => (
          <Pressable
            key={o.key}
            style={{ flex: 1, paddingVertical: 10 }}
            onPress={() => {
              haptic.tap();
              onChange(o.key);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: o.key === value }}
          >
            <Label color={o.key === value ? color.text.primary : color.text.muted}>{o.label}</Label>
          </Pressable>
        ))}
      </View>
      <View style={{ height: 3, backgroundColor: color.border.subtle }}>
        {width > 0 && (
          <Animated.View
            style={{
              position: 'absolute',
              height: 3,
              width: seg - grid.gutter,
              backgroundColor: palette.red,
              transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, seg + grid.gutter / options.length] }) }],
            }}
          />
        )}
      </View>
    </View>
  );
}

// ---------- Search field ----------

/** "Search field": huge Inter Black input with a red caret bar that grows when focused. */
export function SearchField({ value, onChangeText, placeholder = 'Find a place' }: { value: string; onChangeText: (s: string) => void; placeholder?: string }) {
  const focus = useRef(new Animated.Value(0)).current;
  const to = (v: number) => Animated.timing(focus, { toValue: v, duration: motion.base, useNativeDriver: false }).start();
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingBottom: 6 }}>
        <Animated.View style={{ width: focus.interpolate({ inputRange: [0, 1], outputRange: [3, 8] }), height: 38, backgroundColor: palette.red }} />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={color.text.muted}
          onFocus={() => to(1)}
          onBlur={() => to(0)}
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="Search places"
          style={[type.displayM, { fontSize: 38, lineHeight: 44, flex: 1, color: color.text.primary, padding: 0 }, { outlineStyle: 'none' } as object]}
        />
        {value ? (
          <Pressable onPress={() => onChangeText('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear search">
            <Ionicons name="close" size={24} color={color.text.primary} />
          </Pressable>
        ) : null}
      </View>
      <Animated.View style={{ height: focus.interpolate({ inputRange: [0, 1], outputRange: [2, 4] }), backgroundColor: color.border.strong }} />
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    height: 44,
    paddingHorizontal: grid.margin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  btn: {
    height: 56,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: stroke.sticker,
  },
  btnShadow: { ...StyleSheet.absoluteFill, backgroundColor: palette.ink, borderColor: palette.ink },
  pill: { borderRadius: 999 },
  cell: {
    aspectRatio: 1,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
