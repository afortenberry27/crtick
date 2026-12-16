import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, Text, View } from 'react-native';
import { HeadToHeadCard, OrBadge } from '../../src/components/banger';
import { Label, Page, TopBar } from '../../src/components/controls';
import { byId, dishWord } from '../../src/data';
import { haptic, native, prefersReducedMotion } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, grid, type } from '../../src/theme';

const CARD = 170;
const GAP = 14;

/**
 * "Which Banger wins?": your Banger here against your other Bangers of the same food style only
 * (ramen vs ramen). Each answer halves the range where it belongs, so n rivals take about log2(n+1) rounds.
 */
export default function FaceOff() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = byId(id);
  const { bangers, bangerRanks, rankBanger } = useStore();

  // Freeze the rivals when the face-off starts so ranking doesn't shift them under us.
  const rivals = useMemo(() => {
    if (!r) return [];
    const ranked = (bangerRanks[r.cuisine] ?? []).filter((x) => x !== r.id && bangers[x]);
    const unranked = Object.keys(bangers).filter((x) => x !== r.id && !ranked.includes(x) && byId(x)?.cuisine === r.cuisine);
    return [...ranked, ...unranked];
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [lo, setLo] = useState(0);
  const [hi, setHi] = useState(rivals.length);
  const [round, setRound] = useState(1);
  const mid = Math.floor((lo + hi) / 2);
  const rival = byId(rivals[mid] ?? '');
  const deal = useRef(new Animated.Value(1)).current;

  const finish = (index: number) => {
    if (!r) return;
    haptic.win();
    // Rivals that were never ranked go in below, in the order they were met.
    rivals.forEach((x, i) => {
      if (!(bangerRanks[r.cuisine] ?? []).includes(x)) rankBanger(r.cuisine, x, i);
    });
    rankBanger(r.cuisine, r.id, index);
    router.replace({ pathname: '/ranking/[cuisine]', params: { cuisine: r.cuisine, just: r.id } });
  };

  useEffect(() => {
    if (r && bangers[r.id] && rivals.length === 0) finish(0);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!r || !bangers[r.id]) {
    return (
      <Page>
        <TopBar />
        <Text style={[type.heading, { padding: grid.margin }]}>Pick a Banger here first.</Text>
      </Page>
    );
  }
  if (!rival) return <Page>{null}</Page>;

  const word = dishWord(r.cuisine);

  const answer = (mine: boolean) => {
    haptic.thunk();
    const nlo = mine ? lo : mid + 1;
    const nhi = mine ? mid : hi;
    if (nlo >= nhi) return finish(nlo);
    const next = () => {
      setLo(nlo);
      setHi(nhi);
      setRound((x) => x + 1);
    };
    if (prefersReducedMotion()) return next();
    Animated.timing(deal, { toValue: 0, duration: 140, easing: Easing.in(Easing.quad), useNativeDriver: native }).start(() => {
      next();
      Animated.spring(deal, { toValue: 1, friction: 7, tension: 90, useNativeDriver: native }).start();
    });
  };

  return (
    <Page>
      <TopBar back={r.name} right={<Label>{word.charAt(0).toUpperCase() + word.slice(1)} only · round {round}</Label>} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: grid.margin, paddingTop: 8, paddingBottom: 24, gap: GAP }}>
        <Text style={[type.displayM, { color: color.text.primary }]} accessibilityRole="header">
          Which Banger{'\n'}wins?
        </Text>
        <Text style={[type.body, { color: color.text.muted }]}>
          Only the same dish goes head to head: {word} vs {word}.
        </Text>
        <View style={{ gap: GAP }}>
          <HeadToHeadCard place={r.name} dish={bangers[r.id].dish} cuisine={r.cuisine} side="you" onPress={() => answer(true)} />
          <Animated.View style={{ opacity: deal, transform: [{ translateY: deal.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }}>
            <HeadToHeadCard place={rival.name} dish={bangers[rival.id].dish} cuisine={rival.cuisine} side="them" onPress={() => answer(false)} />
          </Animated.View>
          <OrBadge style={{ position: 'absolute', top: CARD + GAP / 2 - 26, alignSelf: 'center' }} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Pressable onPress={() => finish(mid)} hitSlop={10} accessibilityRole="button">
            <Label>About the same</Label>
          </Pressable>
          <Pressable
            onPress={() => {
              const at = (bangerRanks[r.cuisine] ?? []).indexOf(r.id);
              finish(at >= 0 ? at : rivals.length);
            }}
            hitSlop={10}
            accessibilityRole="button"
          >
            <Label>Skip</Label>
          </Pressable>
        </View>
      </ScrollView>
    </Page>
  );
}
