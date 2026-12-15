import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Label, Page, TopBar } from '../../src/components/controls';
import { placeLine } from '../../src/components/rows';
import { StepBar } from '../../src/components/StepBar';
import { FoodSticker, Starburst } from '../../src/components/stickers';
import { byId, cuisineLabel, type Restaurant } from '../../src/data';
import { FadeInUp, Float, haptic, native, prefersReducedMotion, SlapIn, Spin } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, font, grid, palette, type } from '../../src/theme';

/**
 * Head-to-head ranking (Beli-style binary insertion): each answer halves the range where the new place
 * belongs, so a list of n places takes about log2(n+1) comparisons.
 */
export default function Compare() {
  const { id, score: scoreParam, onboarding } = useLocalSearchParams<{ id: string; score?: string; onboarding?: string }>();
  const r = byId(id);
  const score = Number(scoreParam) || 7;
  const { list, insertRanked } = useStore();
  const insets = useSafeAreaInsets();

  // Freeze the opponents when the session starts so inserting doesn't shift them under us.
  // Head-to-head only within the same food style: a pizza place never goes up against a pho spot.
  const others = useMemo(() => list.filter((e) => e.id !== id && byId(e.id)?.cuisine === r?.cuisine), []); // eslint-disable-line react-hooks/exhaustive-deps
  // Map a slot among same-style places back to a slot in the full list.
  const toGlobal = (index: number) => {
    const full = list.filter((e) => e.id !== id);
    if (index < others.length) return full.findIndex((e) => e.id === others[index].id);
    if (others.length === 0) return full.length;
    return full.findIndex((e) => e.id === others[others.length - 1].id) + 1;
  };
  const total = Math.max(1, Math.ceil(Math.log2(others.length + 1)));
  const [lo, setLo] = useState(0);
  const [hi, setHi] = useState(others.length);
  const [round, setRound] = useState(1);
  const [result, setResult] = useState<number | null>(null);
  const mid = Math.floor((lo + hi) / 2);
  const opponent = others[mid] ? byId(others[mid].id) : undefined;

  const finish = (index: number) => {
    haptic.win();
    insertRanked(id, toGlobal(index), score);
    setResult(index + 1);
  };

  // Nothing to compare against: you go straight to #1.
  useEffect(() => {
    if (r && others.length === 0 && result == null) finish(0);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Card choreography: the picked card punches, the other drops away, then the next pair deals in.
  const pick = useRef(new Animated.Value(0)).current; // -1 = A picked, 1 = B picked
  const deal = useRef(new Animated.Value(1)).current;
  const orSpin = useRef(new Animated.Value(0)).current;
  const [busy, setBusy] = useState(false);

  const answer = (choice: 'new' | 'old' | 'same' | 'skip') => {
    if (busy) return;
    if (choice === 'same') return finish(mid);
    if (choice === 'skip') {
      const byScore = others.findIndex((e) => e.score < score);
      return finish(byScore === -1 ? others.length : byScore);
    }
    haptic.thunk();
    const nlo = choice === 'new' ? lo : mid + 1;
    const nhi = choice === 'new' ? mid : hi;
    const advance = () => {
      if (nlo >= nhi) return finish(nlo);
      setLo(nlo);
      setHi(nhi);
      setRound((x) => x + 1);
    };
    if (prefersReducedMotion()) return advance();
    setBusy(true);
    Animated.sequence([
      Animated.timing(pick, { toValue: choice === 'new' ? -1 : 1, duration: 260, easing: Easing.out(Easing.back(2)), useNativeDriver: native }),
      Animated.timing(deal, { toValue: 0, duration: 160, useNativeDriver: native }),
    ]).start(() => {
      advance();
      pick.setValue(0);
      orSpin.setValue(0);
      Animated.parallel([
        Animated.spring(deal, { toValue: 1, friction: 7, tension: 90, useNativeDriver: native }),
        Animated.timing(orSpin, { toValue: 1, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
      ]).start(() => setBusy(false));
    });
  };

  if (!r) return <Page><TopBar /></Page>;
  if (result != null) return <Result restaurant={r} rank={result} of={others.length + 1} style={cuisineLabel(r.cuisine)} onboarding={!!onboarding} />;
  if (!opponent) return null;

  const cardStyle = (side: -1 | 1) => ({
    opacity: deal,
    transform: [
      { translateX: deal.interpolate({ inputRange: [0, 1], outputRange: [side * 60, 0] }) },
      {
        scale: pick.interpolate({
          inputRange: [-1, 0, 1],
          outputRange: side === -1 ? [1.04, 1, 0.9] : [0.9, 1, 1.04],
        }),
      },
      { rotate: pick.interpolate({ inputRange: [-1, 0, 1], outputRange: side === -1 ? ['-2deg', '0deg', '4deg'] : ['-4deg', '0deg', '2deg'] }) },
    ],
  });

  return (
    <Page>
      <TopBar back="Back" onBack={() => router.replace(`/rate/${r.id}`)} right={<Label>Step 2 of 2</Label>} />
      <StepBar step={2} of={2} />
      <Text style={[type.displayM, { color: color.text.primary, paddingHorizontal: grid.margin, marginTop: 10, marginBottom: 12 }]}>
        Which did{'\n'}you prefer?
      </Text>

      <View style={{ flex: 1, paddingHorizontal: grid.margin }}>
        <Animated.View style={[{ flex: 1 }, cardStyle(-1)]}>
          <Card restaurant={r} eyebrow="A · Tonight" dark onPress={() => answer('new')} />
        </Animated.View>
        <Animated.View style={[{ flex: 1 }, cardStyle(1)]}>
          <Card restaurant={opponent} eyebrow={`B · #${mid + 1} on your list`} onPress={() => answer('old')} />
        </Animated.View>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.or,
            {
              transform: [
                { rotate: orSpin.interpolate({ inputRange: [0, 1], outputRange: ['-200deg', '0deg'] }) },
                { scale: pick.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.7, 1, 0.7] }) },
              ],
            },
          ]}
        >
          <Text style={{ fontFamily: font.script, fontSize: 20, color: palette.cream, marginTop: -4 }}>or</Text>
        </Animated.View>
      </View>

      <View style={{ paddingHorizontal: grid.margin, paddingBottom: insets.bottom + 12, paddingTop: 14, gap: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Pressable onPress={() => answer('skip')} hitSlop={10} accessibilityRole="button">
            <Label>Too tough — skip</Label>
          </Pressable>
          <Pressable onPress={() => answer('same')} hitSlop={10} accessibilityRole="button">
            <Label>About the same</Label>
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {Array.from({ length: total }, (_, i) => (
            <View key={i} style={{ flex: 1, height: 4, backgroundColor: i < round ? palette.ink : color.border.subtle }} />
          ))}
        </View>
        <Label color={color.text.muted}>
          Comparison {Math.min(round, total)} of {total}
        </Label>
      </View>
    </Page>
  );
}

function Card({ restaurant: r, eyebrow, dark, onPress }: { restaurant: Restaurant; eyebrow: string; dark?: boolean; onPress: () => void }) {
  const fg = dark ? palette.cream : palette.ink;
  const nameSize = r.name.length > 12 ? 40 : 60;
  return (
    <Pressable
      onPress={onPress}
      style={{ flex: 1 }}
      accessibilityRole="button"
      accessibilityLabel={`I preferred ${r.name}`}
    >
      {({ pressed }) => (
        <View style={[styles.card, { backgroundColor: dark ? palette.ink : palette.stone, opacity: pressed ? 0.92 : 1 }]}>
          <Label color={palette.red}>{eyebrow}</Label>
          <Text
            style={[type.displayL, { fontSize: nameSize, lineHeight: nameSize * 0.92, letterSpacing: -nameSize * 0.05, color: fg, maxWidth: '72%' }]}
            numberOfLines={2}
            adjustsFontSizeToFit
          >
            {r.name}
          </Text>
          <View style={{ flex: 1 }} />
          <Text style={[type.bodySmall, { color: dark ? palette.cream : color.text.muted }]}>{placeLine(r)}</Text>
          <View style={{ position: 'absolute', right: 6, bottom: 10 }}>
            <FoodSticker cuisine={r.cuisine} size={104} style={{ transform: [{ rotate: dark ? '-8deg' : '6deg' }] }} />
          </View>
        </View>
      )}
    </Pressable>
  );
}

function Result({ restaurant: r, rank, of, style, onboarding }: { restaurant: Restaurant; rank: number; of: number; style: string; onboarding?: boolean }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  return (
    <Page bg={rank === 1 ? palette.red : color.surface.canvas}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: grid.margin, gap: 12 }}>
        <SlapIn rotate={-6}>
          <Starburst label={rank === 1 ? 'New\n#1!' : `#${rank}!`} size={Math.min(220, width * 0.55)} fill={rank === 1 ? 'mustard' : 'pink'} spin={(s) => <Spin duration={20000}>{s}</Spin>} />
        </SlapIn>
        <FadeInUp delay={350} style={{ alignItems: 'center', gap: 8 }}>
          <Text style={[type.displayM, { textAlign: 'center', color: color.text.primary }]}>{r.name}</Text>
          <Text style={[type.body, { textAlign: 'center', color: color.text.primary }]}>
            lands at #{rank} of {of} on your {style} list.
          </Text>
        </FadeInUp>
        <Float style={{ marginTop: 8 }}>
          <FoodSticker cuisine={r.cuisine} size={120} />
        </Float>
      </View>
      <FadeInUp delay={600} style={{ paddingHorizontal: grid.margin, paddingBottom: insets.bottom + 16, gap: 12 }}>
        {onboarding ? (
          <Button title="Finish setup" variant="sticker" onPress={() => router.replace('/onboarding/done')} />
        ) : (
          <>
            <Button title="See your list" variant="sticker" onPress={() => router.replace('/lists')} />
            <Button title="Done" variant="secondary" icon={null} onPress={() => router.replace(`/restaurant/${r.id}`)} />
          </>
        )}
      </FadeInUp>
    </Page>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, padding: 14, gap: 6, overflow: 'hidden' },
  or: {
    position: 'absolute',
    alignSelf: 'center',
    top: '50%',
    marginTop: -26,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: palette.red,
    borderWidth: 3,
    borderColor: palette.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
