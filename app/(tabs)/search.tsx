import { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Label, Page } from '../../src/components/controls';
import { CuisineTile, ListRow, RowRule } from '../../src/components/rows';
import { CUISINES, type Cuisine, cuisineLabel, RESTAURANTS } from '../../src/data';
import { FadeInUp } from '../../src/motion';
import { SearchField } from '../../src/components/controls';
import { color, grid, motion, type } from '../../src/theme';

export default function Search() {
  const [q, setQ] = useState('');
  const [cuisine, setCuisine] = useState<Cuisine | null>(null);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    return RESTAURANTS.filter(
      (r) =>
        (!cuisine || r.cuisine === cuisine) &&
        (!s ||
          r.name.toLowerCase().includes(s) ||
          r.neighborhood.toLowerCase().includes(s) ||
          (r.cuisineLabel ?? cuisineLabel(r.cuisine)).toLowerCase().includes(s)),
    ).sort((a, b) => a.milesAway - b.milesAway);
  }, [q, cuisine]);

  const browsing = !q && !cuisine;
  const tiles = CUISINES.slice(0, 4);
  const rows: (typeof CUISINES)[] = [];
  for (let i = 0; i < tiles.length; i += 2) rows.push(tiles.slice(i, i + 2));

  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        <View style={{ paddingHorizontal: grid.margin, paddingTop: 14, gap: 6 }}>
          <Label color={color.text.muted}>Search</Label>
          <SearchField value={q} onChangeText={setQ} />
        </View>

        {browsing ? (
          <>
            <Label style={{ paddingHorizontal: grid.margin, marginTop: 18, marginBottom: 8 }}>Browse by cuisine</Label>
            <View style={{ paddingHorizontal: grid.margin, gap: grid.gutter }}>
              {rows.map((row, ri) => (
                <View key={ri} style={{ flexDirection: 'row', gap: grid.gutter }}>
                  {row.map((c, ci) => (
                    <FadeInUp key={c.key} delay={(ri * 2 + ci) * motion.stagger} style={{ flex: 1 }}>
                      <CuisineTile cuisine={c.key} label={c.label} places={c.places} tile={c.tile} onPress={() => setCuisine(c.key)} />
                    </FadeInUp>
                  ))}
                </View>
              ))}
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: grid.margin, gap: 8, marginTop: 10 }}>
              {CUISINES.slice(4).map((c) => (
                <Text
                  key={c.key}
                  onPress={() => setCuisine(c.key)}
                  accessibilityRole="button"
                  style={[type.label, { borderWidth: 2, borderColor: color.border.strong, paddingHorizontal: 12, paddingVertical: 8, color: color.text.primary }]}
                >
                  {c.label}
                </Text>
              ))}
            </ScrollView>
          </>
        ) : null}

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: grid.margin, marginTop: 18, marginBottom: 4 }}>
          <Label>{browsing ? 'Near you · miles away' : `${results.length} ${results.length === 1 ? 'place' : 'places'}${cuisine ? ` · ${cuisineLabel(cuisine)}` : ''}`}</Label>
          {cuisine ? (
            <Text onPress={() => setCuisine(null)} accessibilityRole="button" style={[type.label, { color: color.text.accent }]}>
              Clear ✕
            </Text>
          ) : null}
        </View>
        <View key={`${q}-${cuisine}`}>
          {results.slice(0, browsing ? 3 : undefined).map((r, i) => (
            <FadeInUp key={r.id} delay={i * 40} distance={8}>
              <ListRow
                restaurant={r}
                score={r.score}
                rankLabel={r.milesAway.toFixed(1)}
                red={i === 0}
                sub={`${r.cuisineLabel ?? cuisineLabel(r.cuisine)} · friends avg ${r.friendsAvg.toFixed(1)}`}
              />
              <View style={{ paddingHorizontal: grid.margin }}>
                <RowRule />
              </View>
            </FadeInUp>
          ))}
          {results.length === 0 && (
            <Text style={[type.body, { padding: grid.margin, color: color.text.muted }]}>No places match "{q}". Try a neighborhood or a cuisine.</Text>
          )}
        </View>
      </ScrollView>
    </Page>
  );
}
