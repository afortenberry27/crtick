import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { Label, Page, PressScale, Rule } from '../../src/components/controls';
import { placeLine, RowRule } from '../../src/components/rows';
import { FoodSticker } from '../../src/components/stickers';
import { byId, RESTAURANTS } from '../../src/data';
import { FadeInUp, haptic } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, grid, motion, type } from '../../src/theme';

/** Rate tab: pick where you ate. Want-to-go places first, then everywhere nearby. */
export default function RatePicker() {
  const { wantToGo, list } = useStore();
  const ranked = new Set(list.map((e) => e.id));
  const saved = wantToGo.map(byId).filter((r) => r != null);
  const nearby = [...RESTAURANTS].filter((r) => !wantToGo.includes(r.id)).sort((a, b) => a.milesAway - b.milesAway);

  const Row = ({ id, i }: { id: string; i: number }) => {
    const r = byId(id);
    if (!r) return null;
    return (
      <FadeInUp delay={i * motion.stagger}>
        <PressScale
          onPress={() => {
            haptic.tap();
            router.push(`/rate/${r.id}`);
          }}
          accessibilityLabel={`Rate ${r.name}`}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: grid.margin, paddingVertical: 10, backgroundColor: color.surface.canvas }}>
            <FoodSticker cuisine={r.cuisine} size={40} />
            <View style={{ flex: 1 }}>
              <Text style={[type.heading, { color: color.text.primary }]}>{r.name}</Text>
              <Text style={[type.bodySmall, { color: color.text.muted }]}>{placeLine(r)}</Text>
            </View>
            <Label color={ranked.has(r.id) ? color.text.muted : color.text.accent}>{ranked.has(r.id) ? 'Re-rate' : 'Rate →'}</Label>
          </View>
        </PressScale>
        <View style={{ paddingHorizontal: grid.margin }}>
          <RowRule />
        </View>
      </FadeInUp>
    );
  };

  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ paddingHorizontal: grid.margin, paddingTop: 14, gap: 4 }}>
          <Label color={color.text.muted}>Rate</Label>
          <Text style={[type.displayM, { color: color.text.primary }]}>Where did{'\n'}you eat?</Text>
          <Rule weight={3} style={{ marginTop: 8 }} />
        </View>
        {saved.length > 0 && (
          <>
            <Label style={{ paddingHorizontal: grid.margin, marginTop: 16, marginBottom: 2 }}>From your want-to-go</Label>
            {saved.map((r, i) => (
              <Row key={r.id} id={r.id} i={i} />
            ))}
          </>
        )}
        <Label style={{ paddingHorizontal: grid.margin, marginTop: 16, marginBottom: 2 }}>Near you</Label>
        {nearby.map((r, i) => (
          <Row key={r.id} id={r.id} i={i + saved.length} />
        ))}
      </ScrollView>
    </Page>
  );
}
