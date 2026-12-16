import { router, useLocalSearchParams } from 'expo-router';
import { Animated, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BangerCard, HeavyRule } from '../../src/components/banger';
import { Button, Label, Page, ScoreBar, TopBar } from '../../src/components/controls';
import { FoodSticker } from '../../src/components/stickers';
import { byId, cuisineLabel, dishWord } from '../../src/data';
import { FadeInUp, Float, haptic, usePop } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, grid, type } from '../../src/theme';

/** Place page: your Banger here (or a vote for one), then the rubric this place is judged on. */
export default function RestaurantPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = byId(id);
  const { isSaved, toggleSaved, rubrics, myScores, bangers, bangerRanks } = useStore();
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

  const criteria = rubrics[r.cuisine].criteria;
  const scores = myScores[r.id];
  const scored = scores ? criteria.filter((c) => scores[c.id] != null) : [];
  const best = Math.max(0, ...scored.map((c) => scores![c.id]));
  const banger = bangers[r.id];
  const word = dishWord(r.cuisine);
  const ranking = bangerRanks[r.cuisine] ?? [];
  const rank = ranking.indexOf(r.id);
  const rivals = Object.keys(bangers).filter((x) => x !== r.id && byId(x)?.cuisine === r.cuisine);
  const saved = isSaved(r.id);
  const nameSize = r.name.length > 14 ? 44 : 56;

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
      <ScrollView contentContainerStyle={{ paddingHorizontal: grid.margin, paddingTop: 8, paddingBottom: insets.bottom + 24, gap: 14 }}>
        <Label color={color.text.accent}>
          {r.cuisineLabel ?? cuisineLabel(r.cuisine)} · {r.neighborhood} · {r.price}
        </Label>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
          <Text
            style={[type.displayL, { flex: 1, fontSize: nameSize, lineHeight: nameSize * 0.93, letterSpacing: -nameSize * 0.04, color: color.text.primary }]}
            accessibilityRole="header"
          >
            {r.name}
          </Text>
          <Float amplitude={4}>
            <FoodSticker cuisine={r.cuisine} size={84} />
          </Float>
        </View>

        <FadeInUp distance={8}>
          <BangerCard
            placeName={r.name}
            banger={banger}
            standing={rank >= 0 ? `#${rank + 1} of ${ranking.length} ${word}` : undefined}
            onVote={() => router.push(`/banger/${r.id}`)}
            onChange={() => router.push(`/banger/${r.id}`)}
            onFaceOff={banger && rivals.length > 0 ? () => router.push(`/faceoff/${r.id}`) : undefined}
          />
        </FadeInUp>

        <HeavyRule style={{ marginTop: 4 }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Label>{scored.length ? 'Your scores' : `Judged on your ${word} rubric`}</Label>
          <Text onPress={() => router.push(`/rubric/${r.cuisine}`)} accessibilityRole="button" style={[type.label, { color: color.text.accent }]}>
            Edit rubric
          </Text>
        </View>
        {scored.length
          ? scored.map((c, i) => (
              <ScoreBar key={c.id} label={c.label} score={scores![c.id]} highlight={scores![c.id] === best} delay={200 + i * 90} />
            ))
          : criteria.map((c) => (
              <View key={c.id} style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
                <Text style={[type.heading, { fontSize: 18, lineHeight: 22, letterSpacing: -0.36, color: color.text.primary }]}>
                  {c.label}
                  {c.weight > 1 ? `  ×${c.weight}` : ''}
                </Text>
                <Text style={[type.bodySmall, { flexShrink: 1, textAlign: 'right', color: color.text.muted }]}>{c.hint}</Text>
              </View>
            ))}
        <Button title={scored.length ? `Rate ${r.name} again` : `Rate ${r.name}`} onPress={() => router.push(`/rate/${r.id}`)} />
      </ScrollView>
    </Page>
  );
}
