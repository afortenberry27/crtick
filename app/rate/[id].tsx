import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Label, Page, Rule, RubricScale, TopBar } from '../../src/components/controls';
import { StepBar } from '../../src/components/StepBar';
import { TierSticker } from '../../src/components/stickers';
import { byId, RUBRIC_NAMES, rubricScore, type Scores, tierFor, weightNote } from '../../src/data';
import { CountUp, FadeInUp, haptic, SlapIn } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, grid, type } from '../../src/theme';

export default function RateRubric() {
  const { id, onboarding } = useLocalSearchParams<{ id: string; onboarding?: string }>();
  const r = byId(id);
  const { rubrics, myScores, saveScores } = useStore();
  const insets = useSafeAreaInsets();
  const criteria = r ? rubrics[r.cuisine].criteria : [];
  const [scores, setScores] = useState<Scores>(() => (r ? { ...myScores[r.id] } : {}));

  // If the rubric was edited (criteria removed), drop scores for criteria that no longer exist.
  useEffect(() => {
    setScores((s) => Object.fromEntries(Object.entries(s).filter(([k]) => criteria.some((c) => c.id === k))));
  }, [criteria]);

  const score = rubricScore(criteria, scores);
  const done = criteria.length > 0 && criteria.every((c) => scores[c.id] != null);
  const note = useMemo(() => weightNote(criteria), [criteria]);

  if (!r) {
    return (
      <Page>
        <TopBar />
      </Page>
    );
  }

  return (
    <Page>
      <TopBar back={r.name} right={<Label>Step 1 of 3</Label>} />
      <StepBar step={1} of={3} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: grid.margin, paddingBottom: 24, gap: 18 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: 10 }}>
          <Text style={[type.displayM, { color: color.text.primary, flex: 1 }]}>
            How was{'\n'}the {RUBRIC_NAMES[r.cuisine].toLowerCase()}?
          </Text>
          <Pressable onPress={() => router.push(`/rubric/${r.cuisine}`)} hitSlop={10} accessibilityRole="button" style={{ alignItems: 'flex-end', gap: 4, paddingTop: 6 }}>
            <Label color={color.text.accent}>✎ Edit rubric</Label>
            <Text style={[type.bodySmall, { color: color.text.muted }]}>{RUBRIC_NAMES[r.cuisine]} rubric</Text>
          </Pressable>
        </View>
        {criteria.length === 0 ? (
          <Text style={[type.body, { color: color.text.muted }]}>This rubric has no criteria. Add some with Edit rubric.</Text>
        ) : (
          criteria.map((c, i) => (
            <FadeInUp key={c.id} delay={i * 60} distance={8}>
              <RubricScale label={c.label} hint={c.weight === 2 ? `×2 · ${c.hint}` : c.hint} value={scores[c.id]} onChange={(v) => setScores((s) => ({ ...s, [c.id]: v }))} />
            </FadeInUp>
          ))
        )}
      </ScrollView>

      <View style={{ paddingHorizontal: grid.margin, paddingBottom: insets.bottom + 12, gap: 12 }}>
        <Rule weight={3} />
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 64 }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Label>Your score</Label>
            <Text style={[type.bodySmall, { color: color.text.muted }]} numberOfLines={2}>
              {note}
            </Text>
          </View>
          {score != null && (
            <SlapIn trigger={tierFor(score)} rotate={-8} style={{ marginRight: 8 }}>
              <TierSticker tier={tierFor(score)} size="sm" />
            </SlapIn>
          )}
          {score != null ? (
            <CountUp value={score} duration={400} style={[type.displayL, { fontSize: 60, lineHeight: 62, color: color.text.accent }]} />
          ) : (
            <Text style={[type.displayL, { fontSize: 60, lineHeight: 62, color: color.border.subtle }]}>–</Text>
          )}
        </View>
        <Button
          title={done ? 'Next: the Banger' : `Score ${criteria.filter((c) => scores[c.id] == null).length} more`}
          disabled={!done}
          onPress={() => {
            haptic.thunk();
            saveScores(r.id, scores);
            router.replace({ pathname: '/banger/[id]', params: { id: r.id, score: String(score), from: 'rate', ...(onboarding ? { onboarding } : {}) } });
          }}
        />
      </View>
    </Page>
  );
}
