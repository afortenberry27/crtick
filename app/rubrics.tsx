import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { Label, Page, PressScale, Rule, TopBar } from '../src/components/controls';
import { RowRule } from '../src/components/rows';
import { EditedPill, FoodSticker } from '../src/components/stickers';
import { RUBRIC_NAMES, RUBRIC_ORDER, rubricSummary } from '../src/data';
import { FadeInUp, haptic, SlapIn } from '../src/motion';
import { useStore } from '../src/store';
import { color, grid, palette, type } from '../src/theme';

/** "08 Rubrics": every food style's rubric, with an Edited pill on the ones you've changed. */
export default function Rubrics() {
  const { rubrics, isRubricEdited, pickedStyles } = useStore();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const setup = from === 'onboarding';
  // During setup, the styles you picked come first.
  const order = setup ? [...pickedStyles, ...RUBRIC_ORDER.filter((c) => !pickedStyles.includes(c))] : RUBRIC_ORDER;
  return (
    <Page>
      <TopBar back={setup ? 'Back to setup' : 'You'} />
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={{ paddingHorizontal: grid.margin, gap: 6 }}>
          <Label color={color.text.muted}>{setup ? 'Setup · Optional' : 'You · Settings'}</Label>
          <Text style={[type.displayL, { color: color.text.primary }]}>Rubrics</Text>
          <Rule weight={3} />
          <Text style={[type.bodySmall, { color: color.text.muted, marginTop: 6 }]}>
            Every food style gets its own rubric. Secret Menu starts you with smart defaults; edit any of them to judge food your way.
          </Text>
        </View>
        <View style={{ marginTop: 12 }}>
          {order.map((cuisine, i) => (
            <FadeInUp key={cuisine} delay={i * 45} distance={8}>
              <PressScale
                onPress={() => {
                  haptic.tap();
                  router.push(`/rubric/${cuisine}`);
                }}
                accessibilityLabel={`Edit ${RUBRIC_NAMES[cuisine]} rubric`}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: grid.margin, paddingVertical: 12, backgroundColor: color.surface.canvas }}>
                  <FoodSticker cuisine={cuisine} size={44} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Text style={[type.heading, { color: color.text.primary }]}>{RUBRIC_NAMES[cuisine]}</Text>
                      {isRubricEdited(cuisine) ? (
                        <SlapIn rotate={0} delay={250 + i * 45}>
                          <EditedPill />
                        </SlapIn>
                      ) : null}
                    </View>
                    <Text style={[type.bodySmall, { color: color.text.muted }]} numberOfLines={1}>
                      {rubricSummary(rubrics[cuisine].criteria)}
                    </Text>
                  </View>
                  <Ionicons name="arrow-forward" size={22} color={palette.ink} />
                </View>
              </PressScale>
              <View style={{ paddingHorizontal: grid.margin }}>
                <RowRule />
              </View>
            </FadeInUp>
          ))}
        </View>
      </ScrollView>
    </Page>
  );
}
