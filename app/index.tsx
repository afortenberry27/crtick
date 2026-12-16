import { Redirect, router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Label, Rule } from '../src/components/controls';
import { FoodSticker } from '../src/components/stickers';
import { FadeInUp, Float, haptic, native, prefersReducedMotion } from '../src/motion';
import { useStore } from '../src/store';
import { color, grid, palette, type } from '../src/theme';

/** A word that drops in letter by letter. */
function DropWord({ text, delay, size }: { text: string; delay: number; size: number }) {
  const anims = useRef(text.split('').map(() => new Animated.Value(prefersReducedMotion() ? 1 : 0))).current;
  useEffect(() => {
    if (prefersReducedMotion()) return;
    Animated.sequence([
      Animated.delay(delay),
      Animated.stagger(
        55,
        anims.map((a) => Animated.spring(a, { toValue: 1, friction: 6, tension: 120, useNativeDriver: native })),
      ),
    ]).start();
  }, [anims, delay]);
  return (
    <View style={{ flexDirection: 'row' }} accessibilityLabel={text}>
      {text.split('').map((ch, i) => (
        <Animated.Text
          key={i}
          style={[
            type.displayXL,
            {
              fontSize: size,
              lineHeight: size * 0.86,
              letterSpacing: -size * 0.06,
              color: palette.ink,
              opacity: anims[i],
              transform: [
                { translateY: anims[i].interpolate({ inputRange: [0, 1], outputRange: [-size * 0.6, 0] }) },
                { rotate: anims[i].interpolate({ inputRange: [0, 1], outputRange: [`${i % 2 ? 10 : -10}deg`, '0deg'] }) },
              ],
            },
          ]}
        >
          {ch}
        </Animated.Text>
      ))}
    </View>
  );
}

export default function Welcome() {
  const { onboarded } = useStore();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const sun = useRef(new Animated.Value(prefersReducedMotion() ? 1 : 0)).current;
  useEffect(() => {
    if (prefersReducedMotion()) return;
    Animated.timing(sun, { toValue: 1, duration: 700, delay: 300, easing: Easing.out(Easing.back(1.4)), useNativeDriver: native }).start();
  }, [sun]);

  if (onboarded) return <Redirect href="/home" />;

  const start = (mode?: 'signin') => {
    haptic.thunk();
    router.push(mode ? '/onboarding/signup?mode=signin' : '/onboarding/signup');
  };
  const wordSize = Math.min(124, (width - grid.margin * 2) * 0.28);
  const disc = Math.min(width * 0.8, 320);

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 16) }]}>
      <View style={styles.header}>
        <Label>Secret Menu — the best thing to order</Label>
        <Label>No. 002</Label>
      </View>

      <View style={{ paddingHorizontal: grid.margin, marginTop: 8 }}>
        <DropWord text="Secret" delay={0} size={wordSize} />
        <View style={{ paddingLeft: wordSize * 0.5 }}>
          <DropWord text="Menu." delay={300} size={wordSize} />
        </View>
      </View>

      {/* Ink disc with the two hero stickers, bobbing out of sync. */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.disc,
          {
            width: disc,
            height: disc,
            borderRadius: disc / 2,
            right: -disc * 0.4,
            top: height * 0.42,
            transform: [{ scale: sun }],
          },
        ]}
      />
      <Float style={{ position: 'absolute', right: disc * 0.3, top: height * 0.44 }} delay={0}>
        <FoodSticker cuisine="italian" size={disc * 0.42} style={{ transform: [{ rotate: '-12deg' }] }} />
      </Float>
      <Float style={{ position: 'absolute', right: -disc * 0.08, top: height * 0.54 }} delay={700} duration={3000}>
        <FoodSticker cuisine="burgers" size={disc * 0.44} style={{ transform: [{ rotate: '8deg' }] }} />
      </Float>

      <View style={{ flex: 1 }} />

      <FadeInUp delay={500} style={{ paddingHorizontal: grid.margin, gap: 12, maxWidth: Math.max(250, width * 0.62), zIndex: 2 }}>
        <Rule weight={4} />
        <Text style={[type.heading, { fontSize: 20, color: palette.ink }]}>Every spot has a Banger.{'\n'}Know it before you order.</Text>
        <Text style={[type.bodySmall, { color: palette.ink }]}>
          The one thing to get at each place, picked by people who ate there. Pick yours, then see how it stacks up against the same dish across town.
        </Text>
      </FadeInUp>

      <FadeInUp delay={700} style={{ paddingHorizontal: grid.margin, marginTop: 24, gap: 14 }}>
        <Button title="Get started" variant="sticker" onPress={() => start()} />
        <Pressable onPress={() => start('signin')} hitSlop={8} accessibilityRole="button">
          <Label>I already have an account</Label>
        </Pressable>
      </FadeInUp>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.red, overflow: 'hidden' },
  header: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: grid.margin, paddingVertical: 14 },
  disc: { position: 'absolute', backgroundColor: color.surface.inverse },
});
