import { router, useLocalSearchParams } from 'expo-router';
import { Animated, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Label, Page, Rule, ScoreBar, TopBar } from '../../src/components/controls';
import { placeLine } from '../../src/components/rows';
import { FoodSticker, TierSticker } from '../../src/components/stickers';
import { byId, communityScore, cuisineLabel, tierFor } from '../../src/data';
import { CountUp, FadeInUp, Float, haptic, SlapIn, usePop } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, grid, palette, type } from '../../src/theme';

export default function RestaurantPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = byId(id);
  const { list, isSaved, toggleSaved, rubrics } = useStore();
  const insets = useSafeAreaInsets();
  const [saveScale, popSave] = usePop(1.3);

  if (!r) {
    return (
      <Page>
        <TopBar />
        <Text style={[type.heading, { padding: grid.margin }]}>We couldn't find that place.</Text>
      </Page>
    );
  }

  const rubric = rubrics[r.cuisine];
  const bars = rubric.criteria.map((c) => ({ ...c, score: communityScore(r, c.id) }));
  const best = Math.max(...bars.map((b) => b.score));
  const rankIdx = list.findIndex((e) => e.id === r.id);
  const saved = isSaved(r.id);
  const nameSize = r.name.length > 10 ? 52 : 80;

  return (
    <Page>
      <TopBar
        right={
          <Animated.View style={{ transform: [{ scale: saveScale }] }}>
            <Text
              onPress={() => {
                haptic.tap();
                popSave();
                toggleSaved(r.id);
              }}
              accessibilityRole="button"
              style={[type.label, { color: saved ? color.text.accent : color.text.primary }]}
            >
              {saved ? '✓ Saved' : '+ Save'}
            </Text>
          </Animated.View>
        }
      />
      <ScrollView contentContainerStyle={{ paddingHorizontal: grid.margin, paddingBottom: insets.bottom + 100 }}>
        <Label color={color.text.accent} style={{ marginTop: 6 }}>
          <Text onPress={() => router.push(`/style/${r.cuisine}`)} accessibilityRole="link" style={{ textDecorationLine: 'underline' }}>
            {r.cuisineLabel ?? cuisineLabel(r.cuisine)}
          </Text>{' '}
          · {r.neighborhood} · {r.price}
        </Label>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <Text style={[type.displayL, { fontSize: nameSize, lineHeight: nameSize * 0.92, letterSpacing: -nameSize * 0.05, flex: 1, color: color.text.primary, marginTop: 4 }]}>
            {r.name}
          </Text>
          <Float amplitude={4}>
            <FoodSticker cuisine={r.cuisine} size={84} style={{ transform: [{ rotate: '10deg' }] }} />
          </Float>
        </View>

        <View style={{ flexDirection: 'row', gap: grid.gutter * 2, marginTop: 30 }}>
          <View style={{ flex: 1, backgroundColor: palette.red, padding: 12, paddingTop: 34, minHeight: 150, justifyContent: 'space-between' }}>
            <CountUp value={r.score} delay={150} style={[type.displayL, { color: palette.cream, fontSize: 64, lineHeight: 64 }]} />
            <Label color={palette.cream}>Crtick score</Label>
          </View>
          <View style={{ flex: 1, gap: 4, paddingTop: 4 }}>
            <Label color={color.text.muted}>Your rank</Label>
            <Text style={[type.heading, { color: color.text.primary }]}>
              {rankIdx >= 0 ? `#${rankIdx + 1} of ${list.length}` : 'Not ranked yet'}
            </Text>
            <Label color={color.text.muted} style={{ marginTop: 12 }}>
              Friends
            </Label>
            <Text style={[type.bodySmall, { color: color.text.primary }]}>
              {r.friendsRated} rated · avg {r.friendsAvg.toFixed(1)}
            </Text>
          </View>
          <SlapIn delay={650} rotate={-9} style={{ position: 'absolute', left: -8, top: -22 }}>
            <TierSticker tier={tierFor(r.score)} />
          </SlapIn>
        </View>

        <Rule weight={3} style={{ marginTop: 20 }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, marginBottom: 6 }}>
          <Label>Rubric · {r.ratings} ratings</Label>
          <Text
            onPress={() => router.push(`/rubric/${r.cuisine}`)}
            accessibilityRole="button"
            style={[type.label, { color: color.text.accent }]}
          >
            Edit rubric
          </Text>
        </View>
        <View style={{ gap: 14 }}>
          {bars.map((b, i) => (
            <FadeInUp key={b.id} delay={200 + i * 70} distance={6}>
              <ScoreBar label={b.label} score={b.score} highlight={b.score === best} delay={300 + i * 90} />
            </FadeInUp>
          ))}
        </View>
      </ScrollView>

      <View style={{ position: 'absolute', left: grid.margin, right: grid.margin, bottom: insets.bottom + 16 }}>
        <Button title={rankIdx >= 0 ? `Rate ${r.name} again` : `Rate ${r.name}`} onPress={() => router.push(`/rate/${r.id}`)} />
      </View>
    </Page>
  );
}
