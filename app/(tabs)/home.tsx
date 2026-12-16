import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { BangerRow, Chip } from '../../src/components/bangerRow';
import { Label, Page, Rule } from '../../src/components/controls';
import { type Cuisine, RESTAURANTS, styleOf } from '../../src/data';
import { FadeInUp } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, grid, motion, type } from '../../src/theme';

/**
 * Home · Bangers near you: every spot with the one thing to get there, your food styles first.
 * The crowd's picks are sample data until the backend has social.
 */
export default function Home() {
  const { pickedStyles } = useStore();
  const [filter, setFilter] = useState<Cuisine | 'all'>('all');
  const places = RESTAURANTS.filter((r) => filter === 'all' || r.cuisine === filter).sort(
    (a, b) => Number(pickedStyles.includes(b.cuisine)) - Number(pickedStyles.includes(a.cuisine)) || a.milesAway - b.milesAway,
  );

  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ paddingHorizontal: grid.margin, paddingTop: 14, gap: 6 }}>
          <Label color={color.text.muted}>Secret Menu · Chicago</Label>
          <Text style={[type.displayM, { color: color.text.primary }]}>Bangers{'\n'}near you</Text>
          <Text style={[type.body, { color: color.text.muted }]}>The one thing to get at every spot. Tap a place, then tell us what’s the “Banger”.</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: grid.margin, paddingVertical: 12 }}>
          <Chip label="All" on={filter === 'all'} onPress={() => setFilter('all')} />
          {pickedStyles.map((c) => (
            <Chip key={c} label={styleOf(c).label} on={filter === c} onPress={() => setFilter(c)} />
          ))}
          <Chip label="All food styles →" onPress={() => router.push('/styles')} />
        </ScrollView>
        <View style={{ paddingHorizontal: grid.margin }}>
          <Rule weight={3} />
        </View>
        {places.map((r, i) => (
          <FadeInUp key={`${filter}-${r.id}`} delay={Math.min(i, 8) * motion.stagger}>
            <BangerRow r={r} />
          </FadeInUp>
        ))}
        <Text style={[type.bodySmall, { color: color.text.muted, paddingHorizontal: grid.margin, paddingTop: 14 }]}>
          Sample votes and photos. Friends’ picks need social on the backend; these are made up.
        </Text>
      </ScrollView>
    </Page>
  );
}
