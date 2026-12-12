import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { Label, Page, PressScale, Rule } from '../../src/components/controls';
import { FeedRow, RowRule } from '../../src/components/rows';
import { Starburst } from '../../src/components/stickers';
import { FEED } from '../../src/data';
import { FadeInUp, SlapIn, Spin } from '../../src/motion';
import { color, grid, motion, palette, type } from '../../src/theme';

const today = () =>
  new Date().toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');

export default function Feed() {
  const newCount = FEED.filter((f) => f.ago.endsWith('h')).length;
  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ paddingHorizontal: grid.margin, paddingTop: 14, gap: 4 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Label color={color.text.muted}>{today()}</Label>
            <Label color={color.text.accent}>{newCount} new</Label>
          </View>
          <Text style={[type.displayL, { color: color.text.primary }]}>Feed</Text>
          <Rule weight={3} style={{ marginTop: 4 }} />
        </View>

        <FadeInUp style={{ paddingHorizontal: grid.margin, marginTop: 14 }}>
          <PressScale onPress={() => router.push('/lists')} accessibilityLabel="This week: 14 places ranked by friends">
            <View style={{ backgroundColor: palette.ink, padding: 16, paddingRight: 90, minHeight: 168, justifyContent: 'flex-end', gap: 8 }}>
              <Label color={palette.red}>This week</Label>
              <Text style={[type.displayM, { fontSize: 36, lineHeight: 36, color: palette.cream }]}>14 places ranked by friends</Text>
            </View>
          </PressScale>
          <SlapIn delay={350} rotate={12} style={{ position: 'absolute', right: 2, top: -16 }}>
            <Starburst label={'New\n#1!'} size={100} spin={(s) => <Spin>{s}</Spin>} />
          </SlapIn>
        </FadeInUp>

        <View style={{ marginTop: 14 }}>
          {FEED.map((item, i) => (
            <FadeInUp key={item.id} delay={200 + i * motion.stagger}>
              <FeedRow item={item} />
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
