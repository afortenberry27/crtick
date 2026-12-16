import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { BangerRow, Chip } from '../../src/components/bangerRow';
import { Label, Page, TopBar } from '../../src/components/controls';
import { FoodSticker } from '../../src/components/stickers';
import { type Cuisine, CUISINES, crowdBanger, RESTAURANTS, styleOf, totalVotes } from '../../src/data';
import { CountUp, FadeInUp, Float, haptic } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, grid, motion, palette, type } from '../../src/theme';

const TINT: Record<string, { bg: string; fg: string }> = {
  red: { bg: palette.red, fg: palette.cream },
  mustard: { bg: palette.mustard, fg: palette.ink },
  pink: { bg: palette.pink, fg: palette.ink },
  ink: { bg: palette.ink, fg: palette.cream },
  stone: { bg: palette.stone, fg: palette.ink },
  teal: { bg: palette.teal, fg: palette.cream },
};

/** A food style: its spots ranked by how sure the crowd is about their Banger, with prev / next between styles. */
export default function FoodStyle() {
  const { cuisine } = useLocalSearchParams<{ cuisine: Cuisine }>();
  const { bangers, pickedStyles, setPickedStyles } = useStore();
  const i = CUISINES.findIndex((c) => c.key === cuisine);

  if (i < 0) {
    return (
      <Page>
        <TopBar back="Food styles" />
        <Text style={[type.heading, { padding: grid.margin }]}>That food style doesn’t exist.</Text>
      </Page>
    );
  }

  const style = styleOf(cuisine);
  const tint = TINT[style.tile];
  const prev = CUISINES[(i + CUISINES.length - 1) % CUISINES.length];
  const next = CUISINES[(i + 1) % CUISINES.length];
  const places = RESTAURANTS.filter((r) => r.cuisine === cuisine).sort(
    (a, b) => crowdBanger(b, bangers[b.id]?.dish).pct - crowdBanger(a, bangers[a.id]?.dish).pct,
  );
  const votes = places.reduce((s, r) => s + totalVotes(r, bangers[r.id]?.dish), 0);
  const yours = places.filter((r) => bangers[r.id]).length;
  const following = pickedStyles.includes(cuisine);
  const go = (c: Cuisine) => {
    haptic.tap();
    router.replace(`/style/${c}`);
  };

  return (
    <Page>
      <TopBar back="Food styles" onBack={() => router.navigate('/styles')} right={<Label>{i + 1} of {CUISINES.length}</Label>} />
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <FadeInUp key={cuisine} distance={10}>
          <View style={{ marginHorizontal: grid.margin, backgroundColor: tint.bg, borderWidth: 2, borderColor: palette.ink, padding: 16, overflow: 'hidden' }}>
            <Float style={{ position: 'absolute', right: -6, top: -4 }} amplitude={5}>
              <FoodSticker cuisine={cuisine} size={130} />
            </Float>
            <Label color={tint.fg}>Food style</Label>
            <Text style={[type.displayL, { fontSize: 60, lineHeight: 58, color: tint.fg, marginTop: 6 }]}>{style.label}</Text>
            <View style={{ flexDirection: 'row', gap: 18, marginTop: 14 }}>
              {[
                [places.length, places.length === 1 ? 'spot' : 'spots'],
                [votes, 'votes'],
                [yours, 'your picks'],
              ].map(([n, l], k) => (
                <View key={String(l)} style={{ borderTopWidth: 2, borderTopColor: tint.fg, paddingTop: 6, minWidth: 64 }}>
                  <CountUp value={Number(n)} decimals={0} delay={100 + k * 80} style={[type.numeral, { color: tint.fg }]} />
                  <Label color={tint.fg}>{String(l)}</Label>
                </View>
              ))}
            </View>
          </View>
        </FadeInUp>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: grid.margin, marginTop: 18, marginBottom: 6 }}>
          <Label>Top Bangers</Label>
          <Chip
            label={following ? '✓ In your styles' : '+ Add to your styles'}
            on={following}
            onPress={() => setPickedStyles(following ? pickedStyles.filter((c) => c !== cuisine) : [...pickedStyles, cuisine])}
          />
        </View>
        {places.map((r, k) => (
          <FadeInUp key={`${cuisine}-${r.id}`} delay={k * motion.stagger}>
            <BangerRow r={r} rank={k + 1} />
          </FadeInUp>
        ))}

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: grid.margin, marginTop: 16 }}>
          <Pressable onPress={() => go(prev.key)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
            <Label>← {prev.label}</Label>
          </Pressable>
          <Pressable onPress={() => go(next.key)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
            <Label>{next.label} →</Label>
          </Pressable>
        </View>
      </ScrollView>
    </Page>
  );
}
