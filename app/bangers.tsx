import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { Button, Label, Page, PressScale, Rule, TopBar } from '../src/components/controls';
import { RowRule } from '../src/components/rows';
import { FoodSticker } from '../src/components/stickers';
import { byId } from '../src/data';
import { FadeInUp, haptic } from '../src/motion';
import { useStore } from '../src/store';
import { color, font, grid, motion, palette, type } from '../src/theme';

/** My Bangers: the one thing you'd get at each place. Tap one for your notes on that spot. */
export default function MyBangers() {
  const { bangers } = useStore();
  const mine = Object.entries(bangers)
    .map(([id, b]) => ({ r: byId(id), b }))
    .filter((x) => x.r != null)
    .sort((a, b) => b.b.at - a.b.at);

  return (
    <Page>
      <TopBar back="Home" />
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={{ paddingHorizontal: grid.margin, gap: 6 }}>
          <Text style={[type.displayM, { color: color.text.primary }]}>My{'\n'}Bangers</Text>
          <Text style={[type.body, { color: color.text.muted }]}>
            {mine.length ? 'The one thing you’d get at each place. Tap one for your notes.' : 'You haven’t picked a Banger yet. Open a place and vote for its Banger.'}
          </Text>
          <Rule weight={3} style={{ marginTop: 8 }} />
        </View>
        {mine.length === 0 && (
          <View style={{ padding: grid.margin }}>
            <Button title="Find a place" onPress={() => router.replace('/home')} />
          </View>
        )}
        {mine.map(({ r, b }, i) => (
          <FadeInUp key={r!.id} delay={Math.min(i, 8) * motion.stagger}>
            <PressScale
              onPress={() => {
                haptic.tap();
                router.push(`/notes/${r!.id}`);
              }}
              accessibilityLabel={`${r!.name}, your Banger: ${b.dish}. Open your notes`}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: grid.margin, paddingVertical: 12, backgroundColor: color.surface.canvas }}>
                <FoodSticker cuisine={r!.cuisine} size={48} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Label color={color.text.muted}>{r!.name}</Label>
                  <Text style={[type.heading, { color: color.text.primary }]}>{b.dish}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ backgroundColor: palette.red, borderWidth: 2, borderColor: palette.ink, borderRadius: 999, paddingHorizontal: 10 }}>
                      <Text style={{ fontFamily: font.script, fontSize: 14, lineHeight: 20, color: palette.cream }}>My Banger</Text>
                    </View>
                    <Label color={color.text.primary}>{b.notes || b.why ? 'Your notes →' : 'Add notes →'}</Label>
                  </View>
                </View>
              </View>
            </PressScale>
            <View style={{ paddingHorizontal: grid.margin }}>
              <RowRule />
            </View>
          </FadeInUp>
        ))}
      </ScrollView>
    </Page>
  );
}
