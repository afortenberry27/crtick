import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { Label, Page, Rule } from '../../src/components/controls';
import { CuisineTile } from '../../src/components/rows';
import { CUISINES, RESTAURANTS } from '../../src/data';
import { FadeInUp } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, grid, motion, type } from '../../src/theme';

/** Food styles tab: every style as a tile, yours first. Tap one for its top Bangers. */
export default function FoodStyles() {
  const { pickedStyles } = useStore();
  const sorted = [...CUISINES].sort((a, b) => Number(pickedStyles.includes(b.key)) - Number(pickedStyles.includes(a.key)));
  const rows: (typeof CUISINES)[] = [];
  for (let i = 0; i < sorted.length; i += 2) rows.push(sorted.slice(i, i + 2));

  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ paddingHorizontal: grid.margin, paddingTop: 14, gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Label color={color.text.muted}>Secret Menu</Label>
            <Label>{CUISINES.length} styles</Label>
          </View>
          <Text style={[type.displayM, { color: color.text.primary }]}>Food{'\n'}styles</Text>
          <Text style={[type.body, { color: color.text.muted }]}>Every style, ranked by its Bangers. Yours are first.</Text>
          <Rule weight={3} style={{ marginTop: 8 }} />
        </View>
        <View style={{ paddingHorizontal: grid.margin, paddingTop: 12, gap: grid.gutter }}>
          {rows.map((row, i) => (
            <FadeInUp key={row[0].key} delay={i * motion.stagger} style={{ flexDirection: 'row', gap: grid.gutter }}>
              {row.map((c) => {
                const spots = RESTAURANTS.filter((r) => r.cuisine === c.key).length;
                return (
                  <CuisineTile
                    key={c.key}
                    cuisine={c.key}
                    label={c.label}
                    places={spots}
                    countLabel={`${spots} ${spots === 1 ? 'spot' : 'spots'}${pickedStyles.includes(c.key) ? ' · yours' : ''}`}
                    tile={c.tile}
                    onPress={() => router.push(`/style/${c.key}`)}
                  />
                );
              })}
              {row.length === 1 && <View style={{ flex: 1 }} />}
            </FadeInUp>
          ))}
        </View>
      </ScrollView>
    </Page>
  );
}
