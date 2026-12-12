import { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Label, Page } from '../../src/components/controls';
import { CuisineTile, ListRow, RowRule } from '../../src/components/rows';
import { router } from 'expo-router';
import { CUISINES, type Cuisine, cuisineLabel, RESTAURANTS, styleOf } from '../../src/data';
import { FadeInUp } from '../../src/motion';
import { useStore } from '../../src/store';
import { SearchField } from '../../src/components/controls';
import { color, grid, motion, type } from '../../src/theme';

export default function Search() {
  const { list } = useStore();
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
  // Search shows four favourites in the "07 Search" colours; "See all" opens the full Food styles grid.
  const tiles = (
    [
      ['italian', 'red'],
      ['vietnamese', 'ink'],
      ['mexican', 'mustard'],
      ['bakery', 'pink'],
    ] as const
  ).map(([key, tile]) => ({ ...styleOf(key), tile }));
  const rows: (typeof tiles)[] = [];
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
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: grid.margin, marginTop: 18, marginBottom: 8 }}>
              <Label>Browse by cuisine</Label>
              <Text onPress={() => router.push('/styles')} accessibilityRole="button" style={[type.label, { color: color.text.accent }]}>
                See all {CUISINES.length} →
              </Text>
            </View>
            <View style={{ paddingHorizontal: grid.margin, gap: grid.gutter }}>
              {rows.map((row, ri) => (
                <View key={ri} style={{ flexDirection: 'row', gap: grid.gutter }}>
                  {row.map((c, ci) => (
                    <FadeInUp key={c.key} delay={(ri * 2 + ci) * motion.stagger} style={{ flex: 1 }}>
                      <CuisineTile cuisine={c.key} label={c.label} places={c.places} tile={c.tile} onPress={() => router.push(`/style/${c.key}`)} />
                    </FadeInUp>
                  ))}
                </View>
              ))}
            </View>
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
                score={list.find((e) => e.id === r.id)?.score}
                rankLabel={r.milesAway.toFixed(1)}
                red={i === 0}
                sub={`${r.cuisineLabel ?? cuisineLabel(r.cuisine)} · ${r.neighborhood}`}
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
