import { router, useLocalSearchParams } from 'expo-router';
import { Animated, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Label, Page, ScoreBar, TopBar } from '../../src/components/controls';
import { DishImage } from '../../src/components/stickers';
import { bangerStanding, rivalsOf } from '../../src/bangerRank';
import { byId, cuisineLabel, dishVotes, totalVotes } from '../../src/data';
import { CountUp, FadeInUp, Float, haptic, SlapIn, usePop } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, font, grid, hardShadow, palette, type } from '../../src/theme';

/** A place: the crowd's Banger up top, the runner-ups, and your own pick. */
export default function RestaurantPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = byId(id);
  const { isSaved, toggleSaved, bangers, bangerRanks } = useStore();
  const insets = useSafeAreaInsets();
  const [saveScale, popSave] = usePop(1.3);
  const { width } = useWindowDimensions();

  if (!r) {
    return (
      <Page>
        <TopBar />
        <Text style={[type.heading, { padding: grid.margin }]}>We couldn’t find that place.</Text>
      </Page>
    );
  }

  const mine = bangers[r.id];
  const votes = dishVotes(r, mine?.dish);
  const top = votes[0];
  const blurb = r.dishes[0] === top.dish ? r.blurb : top.dish === mine?.dish ? mine.why : undefined;
  const total = totalVotes(r, mine?.dish);
  const saved = isSaved(r.id);
  const standing = bangerStanding(r.id, bangers, bangerRanks);
  const canFaceOff = mine ? rivalsOf(r.id, bangers).length > 0 : false;
  const nameSize = r.name.length > 18 ? 36 : r.name.length > 10 ? 46 : 60;
  // Size the dish so its longest word fits beside the photo without breaking mid-word.
  const longest = Math.max(...top.dish.split(' ').map((w) => w.length));
  const dishSize = Math.min(top.dish.length > 14 ? 32 : 42, Math.floor(((Math.min(width, 520) - grid.margin * 2 - 36) * 0.6) / (longest * 0.58)));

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
          · {r.neighborhood} · {r.milesAway.toFixed(1)} mi
        </Label>
        <Text style={[type.displayL, { fontSize: nameSize, lineHeight: nameSize * 0.95, letterSpacing: -nameSize * 0.05, color: color.text.primary, marginTop: 4 }]}>{r.name}</Text>

        {/* The crowd's Banger. Sample votes until the backend has social. */}
        <FadeInUp delay={100} distance={8}>
          <View style={[{ marginTop: 26, backgroundColor: palette.red, borderWidth: 2, borderColor: palette.ink, padding: 16, paddingTop: 26 }, hardShadow(6)]}>
            <SlapIn rotate={-6} delay={250} style={{ position: 'absolute', top: -16, left: 10 }}>
              <View style={{ backgroundColor: palette.mustard, borderWidth: 2, borderColor: palette.ink, borderRadius: 999, paddingHorizontal: 12 }}>
                <Text style={{ fontFamily: font.script, fontSize: 18, lineHeight: 26, color: palette.ink }}>The Banger</Text>
              </View>
            </SlapIn>
            <Float amplitude={4} style={{ position: 'absolute', right: 10, top: 14 }}>
              <DishImage cuisine={r.cuisine} dish={top.dish} photo={mine?.dish === top.dish ? mine.photo : undefined} size={width < 360 ? 92 : 112} tilt={5} />
            </Float>
            <Label color={palette.cream}>Get the</Label>
            <Text style={[type.displayM, { fontSize: dishSize, lineHeight: dishSize * 0.95, color: palette.cream, maxWidth: '62%', marginTop: 4 }]}>{top.dish}</Text>
            {blurb ? <Text style={[type.body, { color: palette.cream, maxWidth: '58%', marginTop: 8 }]}>{blurb}</Text> : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 2, borderTopColor: palette.cream, marginTop: 16, paddingTop: 10 }}>
              <CountUp value={top.pct} decimals={0} delay={200} style={[type.numeral, { fontSize: 34, color: palette.cream }]} />
              <Text style={[type.numeral, { fontSize: 34, color: palette.cream, marginLeft: -10 }]}>%</Text>
              <Text style={[type.bodySmall, { fontFamily: font.bold, color: palette.cream }]}>of {total} people{'\n'}say get this</Text>
            </View>
          </View>
        </FadeInUp>

        {mine && (
          <FadeInUp delay={180} distance={6}>
            <View style={{ marginTop: 18, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 2, borderColor: palette.ink, backgroundColor: palette.mustard, padding: 12 }}>
              <DishImage cuisine={r.cuisine} dish={mine.dish} photo={mine.photo} size={56} />
              <View style={{ flex: 1, gap: 2 }}>
                <Label>Your Banger here</Label>
                <Text style={[type.heading, { color: color.text.primary }]}>{mine.dish}</Text>
                <View style={{ flexDirection: 'row', gap: 14, flexWrap: 'wrap' }}>
                  <Label color={color.text.primary}>{standing ? `#${standing.rank} of ${standing.of} ${standing.kind}` : 'Your pick'}</Label>
                  <Text onPress={() => router.push(`/notes/${r.id}`)} accessibilityRole="link" style={[type.label, { color: color.text.accent }]}>
                    Your notes →
                  </Text>
                  {canFaceOff && (
                    <Text onPress={() => router.push(`/showdown/${r.id}`)} accessibilityRole="link" style={[type.label, { color: color.text.accent }]}>
                      Face off →
                    </Text>
                  )}
                </View>
              </View>
            </View>
          </FadeInUp>
        )}

        {votes.length > 1 && (
          <View style={{ marginTop: 22, gap: 14 }}>
            <Label>Runner-ups</Label>
            {votes.slice(1).map((v, i) => (
              <FadeInUp key={v.dish} delay={200 + i * 70} distance={6}>
                <ScoreBar label={v.dish} score={v.pct / 10} display={`${v.pct}%`} delay={300 + i * 90} />
              </FadeInUp>
            ))}
          </View>
        )}
      </ScrollView>

      <View style={{ position: 'absolute', left: grid.margin, right: grid.margin, bottom: insets.bottom + 16 }}>
        <Button title={mine ? 'Change your Banger' : 'Vote for the Banger'} variant="sticker" onPress={() => router.push(`/banger/${r.id}`)} />
      </View>
    </Page>
  );
}
