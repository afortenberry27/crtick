import { useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { Label, Page, PressScale, Rule } from '../../src/components/controls';
import { RowRule } from '../../src/components/rows';
import { FoodSticker } from '../../src/components/stickers';
import { RUBRIC_NAMES, RUBRIC_ORDER } from '../../src/data';
import { CountUp, FadeInUp, haptic } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, grid, motion, palette, type } from '../../src/theme';

export default function You() {
  const { list, wantToGo, isRubricEdited, resetAll, email } = useStore();
  const [confirmReset, setConfirmReset] = useState(false);
  const edited = RUBRIC_ORDER.filter(isRubricEdited);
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

        <FadeInUp delay={240} style={{ marginTop: 24 }}>
          <Label style={{ paddingHorizontal: grid.margin, marginBottom: 4 }}>Settings</Label>
          <View style={{ paddingHorizontal: grid.margin }}>
            <RowRule />
          </View>
          <PressScale
            onPress={() => {
              haptic.tap();
              router.push('/rubrics');
            }}
            accessibilityLabel="Rubrics"
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: grid.margin, paddingVertical: 14, backgroundColor: color.surface.canvas }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[type.heading, { color: color.text.primary }]}>Rubrics</Text>
                <Text style={[type.bodySmall, { color: color.text.muted }]} numberOfLines={1}>
                  {edited.length ? `${edited.map((c) => RUBRIC_NAMES[c]).join(', ')} edited · ` : ''}What you judge for each food
                </Text>
              </View>
              <View style={{ flexDirection: 'row' }}>
                {RUBRIC_ORDER.slice(0, 3).map((c, i) => (
                  <FoodSticker key={c} cuisine={c} size={34} style={{ marginLeft: i ? -10 : 0 }} />
                ))}
              </View>
              <Ionicons name="arrow-forward" size={22} color={palette.ink} />
            </View>
          </PressScale>
          <View style={{ paddingHorizontal: grid.margin }}>
            <RowRule />
          </View>
          <PressScale
            onPress={() => {
              if (!confirmReset) {
                haptic.tap();
                setConfirmReset(true);
                return;
              }
              resetAll();
              router.replace('/');
            }}
            accessibilityLabel={confirmReset ? 'Tap again to erase everything on this device' : 'Start over'}
          >
            <View style={{ paddingHorizontal: grid.margin, paddingVertical: 14, gap: 2, backgroundColor: confirmReset ? palette.pink : color.surface.canvas }}>
              <Text style={[type.heading, { color: confirmReset ? color.text.accent : color.text.primary }]}>
                {confirmReset ? 'Tap again to erase everything' : 'Start over'}
              </Text>
              <Text style={[type.bodySmall, { color: color.text.muted }]} numberOfLines={1}>
                {confirmReset ? 'Your list, scores and rubric edits on this device go away.' : `${email ? `Signed in as ${email} · ` : ''}Clear this device and redo setup`}
              </Text>
            </View>
          </PressScale>
          {confirmReset && (
            <Text onPress={() => setConfirmReset(false)} accessibilityRole="button" style={[type.label, { paddingHorizontal: grid.margin, paddingVertical: 8 }]}>
              Keep my data
            </Text>
          )}
          <View style={{ paddingHorizontal: grid.margin }}>
            <RowRule />
          </View>
        </FadeInUp>
      </ScrollView>
    </Page>
  );
}
