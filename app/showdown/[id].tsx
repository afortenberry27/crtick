import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Label, Page, Rule, TopBar } from '../../src/components/controls';
import { DishImage } from '../../src/components/stickers';
import { bangerKey, bangerOf, rivalsOf } from '../../src/bangerRank';
import { byId, dishKind } from '../../src/data';
import { FadeInUp, haptic, native, prefersReducedMotion } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, font, grid, hardShadow, palette, type } from '../../src/theme';

/**
 * "Which Banger wins?": your new Banger against your other Bangers of the SAME dish in the same food style
 * (pho vs pho, never pho vs spring rolls). Binary insertion, like the place compare: about log2(n+1) rounds.
 */
export default function Showdown() {
  const { id, next } = useLocalSearchParams<{ id: string; next?: string }>();
  const r = byId(id);
  const { bangers, bangerRanks, setBangerRank } = useStore();
  const insets = useSafeAreaInsets();
  const mine = r ? bangers[r.id] : undefined;
  const key = r && mine ? bangerKey(r.id, mine.dish) : '';
  const kind = mine ? dishKind(mine.dish) : '';

  // Freeze the field when the showdown starts: your saved order first, then any same-dish Bangers not ranked yet.
  const field = useMemo(() => {
    const rivals = r ? rivalsOf(r.id, bangers) : [];
    const ranked = (bangerRanks[key] ?? []).filter((x) => rivals.includes(x));
    return [...ranked, ...rivals.filter((x) => !ranked.includes(x))];
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [lo, setLo] = useState(0);
  const [hi, setHi] = useState(field.length);
  const [round, setRound] = useState(1);
  const [done, setDone] = useState<string[] | null>(null);
  const mid = Math.floor((lo + hi) / 2);

  const pick = useRef(new Animated.Value(0)).current;
  const [busy, setBusy] = useState(false);

  const leave = () => {
    if (next) router.replace(next as never);
    else if (router.canGoBack()) router.back();
    else router.replace('/bangers');
  };

  if (!r || !mine) return <Page><TopBar /></Page>;

  const finish = (at: number) => {
    const order = [...field];
    order.splice(at, 0, r.id);
    setBangerRank(key, order);
    haptic.win();
    setDone(order);
  };

  if (field.length === 0 && !done) {
    // Nothing of the same dish to face yet.
    return (
      <Page>
        <TopBar back={r.name} />
        <View style={{ padding: grid.margin, gap: 12 }}>
          <Text style={[type.displayM, { color: color.text.primary }]}>No other{'\n'}{kind} yet</Text>
          <Text style={[type.body, { color: color.text.muted }]}>
            Only the same dish goes head to head. Pick a {kind} Banger at another {r.cuisineLabel ?? ''} spot and they’ll face off.
          </Text>
          <Button title="Continue" onPress={leave} />
        </View>
      </Page>
    );
  }

  if (done) {
    const at = done.indexOf(r.id);
    return (
      <Page>
        <TopBar back={null} right={<Label>{kind} Bangers</Label>} />
        <ScrollView contentContainerStyle={{ paddingHorizontal: grid.margin, paddingBottom: insets.bottom + 24, gap: 12 }}>
          <FadeInUp>
            <Text style={[type.displayM, { color: color.text.primary }]}>
              #{at + 1} of {done.length}
              {'\n'}
              <Text style={{ color: color.text.accent }}>{kind}</Text>
            </Text>
            <Text style={[type.body, { color: color.text.muted, marginTop: 6 }]}>Your ranking of the best {kind} around, one per spot.</Text>
          </FadeInUp>
          <Rule weight={3} />
          {done.map((pid, i) => {
            const p = byId(pid)!;
            return (
              <FadeInUp key={pid} delay={120 + i * 90} distance={8}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, borderBottomWidth: 1.5, borderBottomColor: palette.ink }}>
                  <Text style={[type.numeral, { color: i === 0 ? color.text.accent : color.text.primary, width: 44 }]}>{String(i + 1).padStart(2, '0')}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[type.heading, { color: color.text.primary }]}>{bangerOf(pid, bangers)}</Text>
                    <Label color={color.text.muted}>
                      {p.name}
                      {pid === r.id ? ' · just ranked' : ''}
                    </Label>
                  </View>
                </View>
              </FadeInUp>
            );
          })}
          <Button title="Continue" onPress={leave} style={{ marginTop: 8 }} />
        </ScrollView>
      </Page>
    );
  }

  const them = byId(field[mid])!;
  const theirs = bangerOf(them.id, bangers);

  const answer = (choice: 'new' | 'old' | 'same') => {
    if (busy) return;
    haptic.thunk();
    if (choice === 'same') return finish(mid);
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
    Animated.timing(pick, { toValue: choice === 'new' ? -1 : 1, duration: 280, easing: Easing.out(Easing.back(2)), useNativeDriver: native }).start(() => {
      pick.setValue(0);
      setBusy(false);
      advance();
    });
  };

  const card = (side: -1 | 1, place: typeof r, dish: string, bg: string) => (
    <FadeInUp key={`${side}-${place.id}-${round}`} distance={0} delay={side === 1 ? 60 : 0}>
      <Pressable onPress={() => answer(side === -1 ? 'new' : 'old')} accessibilityRole="button" accessibilityLabel={`${dish} at ${place.name}`} disabled={busy}>
        <Animated.View
          style={[
            { height: 170, borderWidth: 2, borderColor: palette.ink, backgroundColor: bg, padding: 14, justifyContent: 'space-between' },
            hardShadow(5),
            {
              opacity: pick.interpolate({ inputRange: [-1, 0, 1], outputRange: side === -1 ? [1, 1, 0.35] : [0.35, 1, 1] }),
              transform: [
                { scale: pick.interpolate({ inputRange: [-1, 0, 1], outputRange: side === -1 ? [1.04, 1, 0.92] : [0.92, 1, 1.04] }) },
                { rotate: pick.interpolate({ inputRange: [-1, 0, 1], outputRange: side === -1 ? ['-1.5deg', '0deg', '3deg'] : ['-3deg', '0deg', '1.5deg'] }) },
              ],
            },
          ]}
        >
          <View style={{ position: 'absolute', right: 12, top: 12 }}>
            <DishImage cuisine={place.cuisine} dish={dish} photo={bangers[place.id]?.dish === dish ? bangers[place.id].photo : undefined} size={80} tilt={side === -1 ? 4 : -4} />
          </View>
          <Text style={[type.displayM, { fontSize: place.name.length > 16 ? 26 : 34, lineHeight: place.name.length > 16 ? 27 : 34, color: color.text.primary, maxWidth: '68%' }]} numberOfLines={3}>
            {place.name}
          </Text>
          <Text style={[type.heading, { fontSize: 17, lineHeight: 20, color: color.text.primary }]} numberOfLines={1}>
            {dish}
          </Text>
        </Animated.View>
      </Pressable>
    </FadeInUp>
  );

  return (
    <Page>
      <TopBar back={r.name} onBack={leave} right={<Label>{kind} only · round {round}</Label>} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: grid.margin, paddingBottom: insets.bottom + 24, gap: 14 }}>
        <Text style={[type.displayM, { color: color.text.primary }]}>Which Banger{'\n'}wins?</Text>
        <Text style={[type.body, { color: color.text.muted }]}>Only the same dish goes head to head: {kind} vs {kind}.</Text>
        <View style={{ gap: 14 }}>
          {card(-1, r, mine.dish, palette.mustard)}
          <View style={{ position: 'absolute', alignSelf: 'center', top: 170 - 22, zIndex: 2, width: 52, height: 52, borderRadius: 26, backgroundColor: palette.ink, alignItems: 'center', justifyContent: 'center' }} pointerEvents="none">
            <Text style={{ fontFamily: font.script, fontSize: 20, lineHeight: 26, color: palette.cream }}>or</Text>
          </View>
          {card(1, them, theirs, palette.pink)}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Pressable onPress={() => answer('same')} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
            <Label>About the same</Label>
          </Pressable>
          <Pressable onPress={leave} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
            <Label>Haven’t had it</Label>
          </Pressable>
        </View>
      </ScrollView>
    </Page>
  );
}
