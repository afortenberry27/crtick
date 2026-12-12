import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { Label, Page, PressScale, Rule } from '../../src/components/controls';
import { RowRule } from '../../src/components/rows';
import { FoodSticker } from '../../src/components/stickers';
import { CUISINES, cuisineLabel } from '../../src/data';
import { CountUp, FadeInUp, haptic } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, grid, motion, palette, type } from '../../src/theme';

export default function You() {
  const { list, wantToGo, rubrics, isRubricEdited } = useStore();
  const avg = list.length ? list.reduce((s, e) => s + e.score, 0) / list.length : 0;

  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ paddingHorizontal: grid.margin, paddingTop: 14, gap: 4 }}>
          <Label color={color.text.muted}>You</Label>
          <Text style={[type.displayL, { color: color.text.primary }]}>Your taste</Text>
          <Rule weight={3} style={{ marginTop: 4 }} />
        </View>

        <View style={{ flexDirection: 'row', paddingHorizontal: grid.margin, marginTop: 14, gap: grid.gutter }}>
          {[
            { label: 'Ranked', value: list.length, decimals: 0, bg: palette.red, fg: palette.cream },
            { label: 'Want to go', value: wantToGo.length, decimals: 0, bg: palette.ink, fg: palette.cream },
            { label: 'Your avg', value: avg, decimals: 1, bg: palette.mustard, fg: palette.ink },
          ].map((s, i) => (
            <FadeInUp key={s.label} delay={i * motion.stagger} style={{ flex: 1 }}>
              <View style={{ backgroundColor: s.bg, padding: 10, height: 96, justifyContent: 'space-between' }}>
                <Label color={s.fg} style={{ fontSize: 10 }}>
                  {s.label}
                </Label>
                <CountUp value={s.value} decimals={s.decimals} delay={150 + i * 80} style={[type.numeral, { fontSize: 36, lineHeight: 38, color: s.fg }]} />
              </View>
            </FadeInUp>
          ))}
        </View>

        <View style={{ paddingHorizontal: grid.margin, marginTop: 24, gap: 4 }}>
          <Label>Your rubrics</Label>
          <Text style={[type.bodySmall, { color: color.text.muted }]}>
            Each food gets scored on what matters for it. Tap one to rename, reweight, reorder, add or remove criteria.
          </Text>
        </View>
        <View style={{ marginTop: 8 }}>
          {CUISINES.map((c, i) => {
            const rubric = rubrics[c.key];
            const edited = isRubricEdited(c.key);
            return (
              <FadeInUp key={c.key} delay={200 + i * 40} distance={8}>
                <PressScale
                  onPress={() => {
                    haptic.tap();
                    router.push(`/rubric/${c.key}`);
                  }}
                  accessibilityLabel={`Edit ${cuisineLabel(c.key)} rubric`}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: grid.margin, paddingVertical: 10, backgroundColor: color.surface.canvas }}>
                    <FoodSticker cuisine={c.key} size={40} />
                    <View style={{ flex: 1 }}>
                      <Text style={[type.heading, { fontSize: 18, color: color.text.primary }]}>{cuisineLabel(c.key)}</Text>
                      <Text style={[type.bodySmall, { color: color.text.muted }]} numberOfLines={1}>
                        {rubric.criteria.map((x) => x.label).join(' · ') || 'No criteria'}
                      </Text>
                    </View>
                    {edited ? <Label color={color.text.accent}>Edited</Label> : null}
                    <Label>→</Label>
                  </View>
                </PressScale>
                <View style={{ paddingHorizontal: grid.margin }}>
                  <RowRule />
                </View>
              </FadeInUp>
            );
          })}
        </View>
      </ScrollView>
    </Page>
  );
}
