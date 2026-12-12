import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Label, Page, PressScale, SearchField, TopBar } from '../../src/components/controls';
import { StepBar } from '../../src/components/StepBar';
import { FoodSticker, Starburst } from '../../src/components/stickers';
import { cuisineLabel, RESTAURANTS, type Restaurant, RUBRIC_NAMES } from '../../src/data';
import { FadeInUp, SlapIn, Spin } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, grid, palette, type } from '../../src/theme';

/** O4 · Rate your first spot. Near-you places in the styles you picked; rating one finishes setup. */
export default function FirstSpot() {
  const { pickedStyles } = useStore();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');

  const query = q.trim().toLowerCase();
  const pool = query
    ? RESTAURANTS.filter((r) => `${r.name} ${r.neighborhood} ${cuisineLabel(r.cuisine)}`.toLowerCase().includes(query))
    : RESTAURANTS.filter((r) => pickedStyles.length === 0 || pickedStyles.includes(r.cuisine));
  // One place per style first, nearest first, so the list shows off different rubrics.
  const sorted = [...pool].sort((a, b) => a.milesAway - b.milesAway);
  const seen = new Set<string>();
  const firsts = sorted.filter((r) => (seen.has(r.cuisine) ? false : (seen.add(r.cuisine), true)));
  const shown = (query ? sorted : [...firsts, ...sorted.filter((r) => !firsts.includes(r))]).slice(0, query ? 12 : 6);

  return (
    <Page>
      <TopBar back="Back" right={<Label>Step 4 of 4</Label>} />
      <StepBar step={4} of={4} />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: grid.margin }}>
          <FadeInUp>
            <Text style={[type.displayM, { color: color.text.primary, marginTop: 8 }]}>Rate your{'\n'}first spot.</Text>
          </FadeInUp>
          <SlapIn delay={300} rotate={14}>
            <Starburst label={"Let's\ngo!"} size={96} fill="mustard" spin={(s) => <Spin duration={18000}>{s}</Spin>} />
          </SlapIn>
        </View>
        <View style={{ paddingHorizontal: grid.margin }}>
          <SearchField value={q} onChangeText={setQ} placeholder="Search places" />
          <Label style={{ marginTop: 18, marginBottom: 4 }}>{query ? `${shown.length} found` : 'Near you · recently open'}</Label>
        </View>
        {shown.length === 0 ? (
          <Text style={[type.body, { color: color.text.muted, padding: grid.margin }]}>No places match "{q.trim()}". Try a name or a neighborhood.</Text>
        ) : (
          shown.map((r, i) => (
            <FadeInUp key={r.id} delay={i * 60}>
              <Row r={r} />
            </FadeInUp>
          ))
        )}
        <Text
          onPress={() => router.replace('/onboarding/done')}
          accessibilityRole="button"
          style={[type.label, { color: color.text.muted, paddingHorizontal: grid.margin, marginTop: 28 }]}
        >
          Skip for now
        </Text>
      </ScrollView>
    </Page>
  );
}

function Row({ r }: { r: Restaurant }) {
  return (
    <PressScale
      onPress={() => router.push({ pathname: '/rate/[id]', params: { id: r.id, onboarding: '1' } })}
      accessibilityLabel={`Rate ${r.name}`}
    >
      <View style={styles.row}>
        <FoodSticker cuisine={r.cuisine} size={48} />
        <View style={{ flex: 1, gap: 2 }}>
          <Label color={color.text.muted} style={{ fontSize: 10 }}>
            {cuisineLabel(r.cuisine)} · {r.milesAway.toFixed(1)} mi
          </Label>
          <Text style={[type.heading, { color: color.text.primary }]}>{r.name}</Text>
          <Text style={[type.bodySmall, { color: color.text.muted }]}>Uses your {RUBRIC_NAMES[r.cuisine].toLowerCase()} rubric</Text>
        </View>
        <Text style={[type.displayM, { fontSize: 36, lineHeight: 40, color: palette.red }]}>→</Text>
      </View>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginHorizontal: grid.margin,
    paddingVertical: 14,
    borderBottomWidth: 1.5,
    borderBottomColor: palette.ink,
  },
});
