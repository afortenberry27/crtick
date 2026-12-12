import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Label, Page, TopBar } from '../../src/components/controls';
import { StepBar } from '../../src/components/StepBar';
import { FoodSticker } from '../../src/components/stickers';
import { RUBRIC_NAMES } from '../../src/data';
import { FadeInUp, Float } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, grid, palette, type } from '../../src/theme';

const STEPS = ['Score each criterion from 1 to 10.', 'Compare it head to head with a place you know.', 'Your list ranks itself. No fiddling.'];

/** O3 · Rubric intro, shown with the first food style you picked (pho if none). */
export default function RubricIntro() {
  const { pickedStyles, rubrics } = useStore();
  const insets = useSafeAreaInsets();
  const cuisine = pickedStyles.includes('vietnamese') ? 'vietnamese' : (pickedStyles[0] ?? 'vietnamese');
  const name = RUBRIC_NAMES[cuisine];
  const criteria = rubrics[cuisine].criteria;

  return (
    <Page>
      <TopBar back="Back" right={<Label>Step 3 of 4</Label>} />
      <StepBar step={3} of={4} />
      <ScrollView contentContainerStyle={{ paddingVertical: grid.margin, paddingBottom: insets.bottom + 24, gap: 12 }}>
        <FadeInUp style={{ paddingHorizontal: grid.margin }}>
          <Text style={[type.displayM, { color: color.text.primary, marginTop: 8 }]}>Judge food{'\n'}your way.</Text>
          <Text style={[type.bodySmall, { color: color.text.muted, marginTop: 4 }]}>
            Every food style has its own rubric. Here's {name.toLowerCase()}:
          </Text>
        </FadeInUp>

        <FadeInUp delay={150} style={{ marginLeft: grid.margin, backgroundColor: palette.ink, padding: 16, paddingRight: 110, gap: 10, overflow: 'visible' }}>
          <Label color={palette.red}>{name} rubric</Label>
          {criteria.map((c) => (
            <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={[type.heading, { color: palette.cream }]} numberOfLines={1}>
                {c.label}
              </Text>
              <Text style={[type.label, { color: palette.mustard }]}>×{c.weight}</Text>
            </View>
          ))}
          <Float style={{ position: 'absolute', right: 4, top: 6 }} amplitude={4}>
            <FoodSticker cuisine={cuisine} size={96} />
          </Float>
        </FadeInUp>

        <View style={{ paddingHorizontal: grid.margin, marginTop: 8 }}>
          {STEPS.map((s, i) => (
            <FadeInUp key={s} delay={300 + i * 90}>
              <View style={{ flexDirection: 'row', gap: 24, alignItems: 'center', paddingVertical: 12, borderTopWidth: 1.5, borderTopColor: palette.ink }}>
                <Text style={[type.numeral, { color: color.text.accent, width: 24 }]}>{i + 1}</Text>
                <Text style={[type.body, { color: color.text.primary, flex: 1 }]}>{s}</Text>
              </View>
            </FadeInUp>
          ))}
        </View>

        <View style={{ paddingHorizontal: grid.margin, gap: 14, marginTop: 8 }}>
          <Button title="Got it" onPress={() => router.push('/onboarding/first')} />
          <Text onPress={() => router.push('/rubrics?from=onboarding')} accessibilityRole="button" style={[type.label, { color: color.text.primary }]}>
            Customize my rubrics first
          </Text>
        </View>
      </ScrollView>
    </Page>
  );
}
