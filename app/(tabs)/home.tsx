import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { Label, Page, PressScale, Rule } from '../../src/components/controls';
import { placeLine, RowRule } from '../../src/components/rows';
import { FoodSticker } from '../../src/components/stickers';
import { RESTAURANTS } from '../../src/data';
import { FadeInUp, haptic } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, font, grid, motion, palette, type } from '../../src/theme';

/**
 * Home · Bangers near you (Figma A3). Every spot nearby with the one thing to get there.
 * Only your own picks for now: friends' and crowd votes need social on the backend, and new users start blank.
 */
export default function Home() {
  const { bangers } = useStore();
  const places = [...RESTAURANTS].sort((a, b) => a.milesAway - b.milesAway);
  const picked = places.filter((r) => bangers[r.id]).length;

  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ paddingHorizontal: grid.margin, paddingTop: 14, gap: 6 }}>
          <Label color={color.text.muted}>Secret Menu</Label>
          <Text style={[type.displayM, { color: color.text.primary }]}>Bangers{'\n'}near you</Text>
          <Text style={[type.body, { color: color.text.muted }]}>The one thing to get at every spot. Tap a place, then tell us what’s the “Banger”.</Text>
          {picked > 0 && (
            <Text onPress={() => router.push('/bangers')} accessibilityRole="link" style={[type.label, { color: color.text.accent }]}>
              My Bangers ({picked}) · your notes →
            </Text>
          )}
          <Rule weight={3} style={{ marginTop: 8 }} />
        </View>
        {places.map((r, i) => {
          const b = bangers[r.id];
          return (
            <FadeInUp key={r.id} delay={Math.min(i, 8) * motion.stagger}>
              <PressScale
                onPress={() => {
                  haptic.tap();
                  router.push(`/restaurant/${r.id}`);
                }}
                accessibilityLabel={b ? `${r.name}, your Banger: ${b.dish}` : `${r.name}, no Banger yet`}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: grid.margin, paddingVertical: 12, backgroundColor: color.surface.canvas }}>
                  <FoodSticker cuisine={r.cuisine} size={48} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Label color={color.text.muted}>
                      {r.name} · {r.milesAway.toFixed(1)} mi
                    </Label>
                    {b ? (
                      <>
                        <Text style={[type.heading, { color: color.text.primary }]}>{b.dish}</Text>
                        <View style={{ flexDirection: 'row' }}>
                          <View style={{ backgroundColor: palette.red, borderWidth: 2, borderColor: palette.ink, borderRadius: 999, paddingHorizontal: 10 }}>
                            <Text style={{ fontFamily: font.script, fontSize: 14, lineHeight: 20, color: palette.cream }}>Your Banger</Text>
                          </View>
                        </View>
                      </>
                    ) : (
                      <>
                        <Text style={[type.bodySmall, { color: color.text.muted }]}>{placeLine(r)}</Text>
                        <Label color={color.text.accent}>Vote for the Banger →</Label>
                      </>
                    )}
                  </View>
                </View>
              </PressScale>
              <View style={{ paddingHorizontal: grid.margin }}>
                <RowRule />
              </View>
            </FadeInUp>
          );
        })}
      </ScrollView>
    </Page>
  );
}
