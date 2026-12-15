import { router, useLocalSearchParams } from 'expo-router';
import { Animated, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Label, Page, Rule, ScoreBar, TopBar } from '../../src/components/controls';
import { placeLine } from '../../src/components/rows';
import { FoodSticker, TierSticker } from '../../src/components/stickers';
import { bangerStanding, rivalsOf } from '../../src/bangerRank';
import { byId, cuisineLabel, RUBRIC_NAMES, tierFor } from '../../src/data';
import { CountUp, FadeInUp, Float, haptic, SlapIn, usePop } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, font, grid, hardShadow, palette, type } from '../../src/theme';

export default function RestaurantPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = byId(id);
  const { list, isSaved, toggleSaved, rubrics, myScores, bangers, bangerRanks } = useStore();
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
  const rankIdx = list.findIndex((e) => e.id === r.id);
  const mine = rankIdx >= 0 ? list[rankIdx].score : null;
  const yourScores = myScores[r.id] ?? {};
  const bars = rubric.criteria.filter((c) => yourScores[c.id] != null).map((c) => ({ ...c, score: yourScores[c.id] }));
  const best = Math.max(0, ...bars.map((b) => b.score));
  // Only call out a best criterion when one actually stands out.
  const standout = bars.filter((b) => b.score === best).length === 1;
  const saved = isSaved(r.id);
  const banger = bangers[r.id];
  const standing = bangerStanding(r.id, bangers, bangerRanks);
  const canFaceOff = banger ? rivalsOf(r.id, bangers).length > 0 : false;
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

        {/* The Banger: the one thing to get here. Only yours for now; friends' votes need social on the backend. */}
        <FadeInUp delay={120} distance={8}>
          <View style={[{ marginTop: 22, borderWidth: 2, borderColor: palette.ink, backgroundColor: banger ? palette.mustard : color.surface.card, padding: 14, gap: 6 }, hardShadow(4)]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontFamily: font.script, fontSize: 22, lineHeight: 28, color: palette.red }}>The Banger</Text>
              {banger && (
                <Text onPress={() => router.push(`/banger/${r.id}`)} accessibilityRole="button" style={[type.label, { color: color.text.primary }]}>
                  Change
                </Text>
              )}
            </View>
            {banger ? (
              <>
                <Text style={[type.displayM, { fontSize: 36, lineHeight: 36, color: color.text.primary }]}>{banger.dish}</Text>
                {banger.why ? <Text style={[type.body, { color: color.text.primary }]}>“{banger.why}”</Text> : null}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Label color={color.text.primary}>{standing ? `#${standing.rank} of ${standing.of} ${standing.kind}` : 'Your pick'}</Label>
                  {canFaceOff && (
                    <Text onPress={() => router.push(`/showdown/${r.id}`)} accessibilityRole="button" style={[type.label, { color: color.text.accent }]}>
                      Face off →
                    </Text>
                  )}
                </View>
              </>
            ) : (
              <>
                <Text style={[type.body, { color: color.text.muted }]}>The one thing to get at {r.name}. Had something great here?</Text>
                <Button title="Vote for the Banger" variant="sticker" onPress={() => router.push(`/banger/${r.id}`)} style={{ marginTop: 6 }} />
              </>
            )}
          </View>
        </FadeInUp>

        <View style={{ flexDirection: 'row', gap: grid.gutter * 2, marginTop: 30 }}>
          <View style={{ flex: 1, backgroundColor: mine != null ? palette.red : palette.stone, padding: 12, paddingTop: 34, minHeight: 150, justifyContent: 'space-between' }}>
            {mine != null ? (
              <CountUp value={mine} delay={150} style={[type.displayL, { color: palette.cream, fontSize: 64, lineHeight: 64 }]} />
            ) : (
              <Text style={[type.displayL, { color: color.text.muted, fontSize: 64, lineHeight: 64 }]}>–</Text>
            )}
            <Label color={mine != null ? palette.cream : color.text.muted}>{mine != null ? 'Your score' : 'Not rated yet'}</Label>
          </View>
          <View style={{ flex: 1, gap: 4, paddingTop: 4 }}>
            <Label color={color.text.muted}>Your rank</Label>
            <Text style={[type.heading, { color: color.text.primary }]}>
              {rankIdx >= 0 ? `#${rankIdx + 1} of ${list.length}` : 'Not ranked yet'}
            </Text>
            <Label color={color.text.muted} style={{ marginTop: 12 }}>
              Distance
            </Label>
            <Text style={[type.bodySmall, { color: color.text.primary }]}>{r.milesAway.toFixed(1)} mi away</Text>
          </View>
          {mine != null && (
            <SlapIn delay={650} rotate={-9} style={{ position: 'absolute', left: -8, top: -22 }}>
              <TierSticker tier={tierFor(mine)} />
            </SlapIn>
          )}
        </View>

        <Rule weight={3} style={{ marginTop: 20 }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, marginBottom: 6 }}>
          <Label>{bars.length ? 'Your scores' : `Judged on your ${RUBRIC_NAMES[r.cuisine].toLowerCase()} rubric`}</Label>
          <Text
            onPress={() => router.push(`/rubric/${r.cuisine}`)}
            accessibilityRole="button"
            style={[type.label, { color: color.text.accent }]}
          >
            Edit rubric
          </Text>
        </View>
        {bars.length ? (
          <View style={{ gap: 14 }}>
            {bars.map((b, i) => (
              <FadeInUp key={b.id} delay={200 + i * 70} distance={6}>
                <ScoreBar label={b.label} score={b.score} highlight={standout && b.score === best} delay={300 + i * 90} />
              </FadeInUp>
            ))}
          </View>
        ) : (
          <View>
            {rubric.criteria.map((c, i) => (
              <FadeInUp key={c.id} delay={150 + i * 50} distance={6}>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1.5, borderBottomColor: palette.ink }}>
                  <Text style={[type.heading, { fontSize: 18, color: color.text.primary }]}>
                    {c.label}
                    {c.weight === 2 ? <Text style={[type.label, { color: color.text.accent }]}>  ×2</Text> : null}
                  </Text>
                  <Text style={[type.bodySmall, { color: color.text.muted }]}>{c.hint}</Text>
                </View>
              </FadeInUp>
            ))}
          </View>
        )}
      </ScrollView>

      <View style={{ position: 'absolute', left: grid.margin, right: grid.margin, bottom: insets.bottom + 16 }}>
        <Button title={rankIdx >= 0 ? `Rate ${r.name} again` : `Rate ${r.name}`} onPress={() => router.push(`/rate/${r.id}`)} />
      </View>
    </Page>
  );
}
