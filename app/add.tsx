import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Label, Page, TopBar } from '../src/components/controls';
import { RowRule } from '../src/components/rows';
import { FoodSticker } from '../src/components/stickers';
import { cuisineLabel, RESTAURANTS, styleOf } from '../src/data';
import { FadeInUp, haptic } from '../src/motion';
import { useStore } from '../src/store';
import { color, font, grid, palette, type } from '../src/theme';

/** Add a Banger · 1 of 2: find the place you ate at. Next is "What's the Banger here?". */
export default function AddBanger() {
  const { bangers } = useStore();
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  const places = RESTAURANTS.filter(
    (r) => !needle || `${r.name} ${r.neighborhood} ${styleOf(r.cuisine).label} ${cuisineLabel(r.cuisine)}`.toLowerCase().includes(needle),
  ).sort((a, b) => a.milesAway - b.milesAway);

  return (
    <Page>
      <TopBar back="You" right={<Label>Add a Banger · 1 of 2</Label>} />
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        <View style={{ paddingHorizontal: grid.margin, gap: 8 }}>
          <Text style={[type.displayM, { color: color.text.primary }]}>Where did{'\n'}you eat?</Text>
          <Text style={[type.body, { color: color.text.muted }]}>Pick the spot. Next, tell us the one thing to get there.</Text>
          <Label style={{ marginTop: 6 }}>Search places</Label>
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Pho, Logan Square, Au Cheval…"
            placeholderTextColor={palette.grey}
            accessibilityLabel="Search places"
            autoCorrect={false}
            returnKeyType="search"
            style={{ fontFamily: font.bold, fontSize: 18, color: color.text.primary, minHeight: 48, paddingHorizontal: 12, borderWidth: 2, borderColor: palette.ink, backgroundColor: color.surface.card }}
          />
        </View>
        <View style={{ marginTop: 8 }}>
          {places.length === 0 ? (
            <Text style={[type.body, { color: color.text.muted, padding: grid.margin }]}>No match in the 18 starter spots. Real place search comes with the places API.</Text>
          ) : (
            places.map((r, i) => (
              <FadeInUp key={r.id} delay={Math.min(i, 6) * 40} distance={6}>
                <Pressable
                  onPress={() => {
                    haptic.tap();
                    router.push({ pathname: '/banger/[id]', params: { id: r.id, from: 'add' } });
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`${r.name}, ${r.neighborhood}`}
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: grid.margin, paddingVertical: 12, transform: [{ scale: pressed ? 0.98 : 1 }] })}
                >
                  <FoodSticker cuisine={r.cuisine} size={48} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Label color={color.text.muted}>
                      {styleOf(r.cuisine).label} · {r.milesAway.toFixed(1)} mi
                    </Label>
                    <Text style={[type.heading, { color: color.text.primary }]}>{r.name}</Text>
                    <Text style={[type.bodySmall, { color: color.text.muted }]}>
                      {r.neighborhood}
                      {bangers[r.id] ? <Text style={{ color: color.text.accent }}> · your Banger: {bangers[r.id].dish}</Text> : null}
                    </Text>
                  </View>
                  <Text style={[type.numeral, { fontSize: 26, color: color.text.accent }]}>→</Text>
                </Pressable>
                <View style={{ paddingHorizontal: grid.margin }}>
                  <RowRule />
                </View>
              </FadeInUp>
            ))
          )}
        </View>
      </ScrollView>
    </Page>
  );
}
