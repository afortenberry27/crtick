import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Label, Page, TopBar } from '../../src/components/controls';
import { StepBar } from '../../src/components/StepBar';
import { DishImage } from '../../src/components/stickers';
import { byId, crowdBanger, totalVotes } from '../../src/data';
import { FadeInUp, Float, SlapIn } from '../../src/motion';
import { color, font, grid, hardShadow, palette, type } from '../../src/theme';

const STEPS = [
  'Browse Bangers near you before you order.',
  'Ate somewhere? Add your Banger from your profile, whenever you like.',
  'Rank it against the same dish elsewhere. Pho vs pho, never pho vs pizza.',
];

/** Onboarding 3 of 3 · How it works. No Banger needed to finish setting up. */
export default function How() {
  const insets = useSafeAreaInsets();
  const r = byId('pho-777')!;
  const b = crowdBanger(r);

  return (
    <Page>
      <TopBar back="Back" right={<Label>Step 3 of 3</Label>} />
      <StepBar step={3} of={3} />
      <ScrollView contentContainerStyle={{ paddingVertical: grid.margin, paddingBottom: insets.bottom + 24, gap: 12 }}>
        <FadeInUp style={{ paddingHorizontal: grid.margin }}>
          <Text style={[type.displayM, { color: color.text.primary, marginTop: 8 }]}>Every spot{'\n'}has a Banger.</Text>
          <Text style={[type.body, { color: color.text.muted, marginTop: 6 }]}>The one thing you’d tell a friend to get. Here’s {r.name}:</Text>
        </FadeInUp>

        <FadeInUp delay={150} style={{ marginHorizontal: grid.margin, marginTop: 10 }}>
          <View style={[{ backgroundColor: palette.cream, borderWidth: 2, borderColor: palette.ink, padding: 16, paddingTop: 24, paddingRight: 120 }, hardShadow(5)]}>
            <SlapIn rotate={-6} delay={300} style={{ position: 'absolute', top: -16, left: 10 }}>
              <View style={{ backgroundColor: palette.red, borderWidth: 2, borderColor: palette.ink, borderRadius: 999, paddingHorizontal: 12 }}>
                <Text style={{ fontFamily: font.script, fontSize: 16, lineHeight: 24, color: palette.cream }}>The Banger</Text>
              </View>
            </SlapIn>
            <Float amplitude={4} style={{ position: 'absolute', right: 12, top: 14 }}>
              <DishImage cuisine={r.cuisine} dish={b.dish} size={96} tilt={5} />
            </Float>
            <Label color={color.text.muted}>Get the</Label>
            <Text style={[type.displayM, { fontSize: 36, lineHeight: 36, color: color.text.primary }]}>{b.dish}</Text>
            <Text style={[type.bodySmall, { fontFamily: font.bold, color: color.text.accent, marginTop: 6 }]}>
              {b.pct}% of {totalVotes(r)} people say get it
            </Text>
          </View>
        </FadeInUp>

        <View style={{ paddingHorizontal: grid.margin, marginTop: 14 }}>
          {STEPS.map((s, i) => (
            <FadeInUp key={s} delay={300 + i * 90}>
              <View style={{ flexDirection: 'row', gap: 24, alignItems: 'center', paddingVertical: 12, borderTopWidth: 1.5, borderTopColor: palette.ink }}>
                <Text style={[type.numeral, { color: color.text.accent, width: 24 }]}>{i + 1}</Text>
                <Text style={[type.body, { color: color.text.primary, flex: 1 }]}>{s}</Text>
              </View>
            </FadeInUp>
          ))}
        </View>

        <View style={{ paddingHorizontal: grid.margin, marginTop: 8 }}>
          <Button title="Got it" onPress={() => router.push('/onboarding/done')} />
        </View>
      </ScrollView>
    </Page>
  );
}
