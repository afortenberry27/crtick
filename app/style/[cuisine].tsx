import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Animated, ScrollView, Text, View } from 'react-native';
import { Label, Page, Segment, TopBar } from '../../src/components/controls';
import { ListRow, RowRule } from '../../src/components/rows';
import { FoodSticker } from '../../src/components/stickers';
import { type Cuisine, cuisineLabel, RESTAURANTS, RUBRIC_ORDER, rubricSummary, styleOf } from '../../src/data';
import { CountUp, FadeInUp, Float, haptic, usePop } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, grid, motion, palette, type } from '../../src/theme';

type Tab = 'top' | 'near' | 'want';

/** "13 Food style": stats, the rubric it's judged on, and its top spots. */
export default function FoodStyle() {
  const { cuisine } = useLocalSearchParams<{ cuisine: Cuisine }>();
  const { rubrics, list, wantToGo, myScores } = useStore();
  const [tab, setTab] = useState<Tab>('top');
  const [following, setFollowing] = useState(false);
  const [followScale, popFollow] = usePop(1.3);

  if (!RUBRIC_ORDER.includes(cuisine)) {
    return (
      <Page>
        <TopBar back="Food styles" />
        <Text style={[type.heading, { padding: grid.margin }]}>That food style doesn't exist.</Text>
      </Page>
    );
  }

  const style = styleOf(cuisine);
  const criteria = rubrics[cuisine].criteria;
  const lead = criteria.find((c) => c.weight === 2) ?? criteria[0];
  const places = RESTAURANTS.filter((r) => r.cuisine === cuisine);
  const mine = list.filter((e) => places.some((p) => p.id === e.id));
  const yours = mine.length;
  const avg = yours ? mine.reduce((s, e) => s + e.score, 0) / yours : 0;
  const myScore = (id: string) => mine.find((e) => e.id === id)?.score;

  const shown =
    tab === 'top'
      ? mine.map((e) => places.find((p) => p.id === e.id)!)
      : tab === 'near'
        ? [...places].sort((a, b) => a.milesAway - b.milesAway)
        : places.filter((p) => wantToGo.includes(p.id));

  const nameSize = style.label.length > 7 ? 64 : 96;

  return (
    <Page>
      <TopBar
        back="Food styles"
        right={
          <Animated.View style={{ transform: [{ scale: followScale }] }}>
            <Text
              onPress={() => {
                haptic.tap();
                popFollow();
                setFollowing((f) => !f);
              }}
              accessibilityRole="button"
              style={[type.label, { color: following ? color.text.accent : color.text.primary }]}
            >
              {following ? '✓ Following' : '+ Follow'}
            </Text>
          </Animated.View>
        }
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={{ paddingHorizontal: grid.margin }}>
          <Label color={color.text.accent}>{cuisineLabel(cuisine)}</Label>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={[type.displayXL, { fontSize: nameSize, lineHeight: nameSize * 0.95, letterSpacing: -nameSize * 0.06, color: color.text.primary }]}>
              {style.label}
            </Text>
            <Float style={{ marginLeft: -12 }} amplitude={5}>
              <FoodSticker cuisine={cuisine} size={nameSize * 1.35} />
            </Float>
          </View>
          <Text style={[type.bodySmall, { color: color.text.muted }]}>
            {yours ? `You've ranked ${yours} ${style.label.toLowerCase()} ${yours === 1 ? 'spot' : 'spots'}` : `Nothing ranked yet · ${places.length} places near you`}
          </Text>
        </View>

        <View style={{ flexDirection: 'row', gap: grid.gutter * 2, paddingHorizontal: grid.margin, marginTop: 14 }}>
          {[
            { label: 'Places', value: style.places, decimals: 0, accent: false },
            { label: 'Your avg', value: avg, decimals: 1, accent: true },
            { label: "You've rated", value: yours, decimals: 0, accent: false },
          ].map((s, i) => (
            <View key={s.label} style={{ flex: 1, borderTopWidth: 3, borderTopColor: palette.ink, paddingTop: 10, gap: 6 }}>
              <CountUp value={s.value} decimals={s.decimals} delay={100 + i * 90} style={[type.numeral, { color: s.accent ? color.text.accent : color.text.primary }]} />
              <Label color={color.text.muted}>{s.label}</Label>
            </View>
          ))}
        </View>

        <View style={{ marginHorizontal: grid.margin, marginTop: 18, borderTopWidth: 1.5, borderTopColor: palette.ink, paddingTop: 12, gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Label>Judged on</Label>
            <Text onPress={() => router.push(`/rubric/${cuisine}`)} accessibilityRole="button" style={[type.label, { color: color.text.accent }]}>
              ✎ Edit rubric
            </Text>
          </View>
          <Text style={[type.heading, { color: color.text.primary }]}>{rubricSummary(criteria)}</Text>
        </View>

        <Segment
          style={{ paddingHorizontal: grid.margin, marginTop: 16 }}
          options={[
            { key: 'top', label: 'Your ranking' },
            { key: 'near', label: 'Near me' },
            { key: 'want', label: 'Want to go' },
          ]}
          value={tab}
          onChange={setTab}
        />

        <View key={tab} style={{ marginTop: 4 }}>
          {shown.length === 0 ? (
            <Text style={[type.body, { padding: grid.margin, color: color.text.muted }]}>
              {tab === 'want' ? `No ${style.label.toLowerCase()} spots saved yet. Tap + Save on a place to keep it here.` : tab === 'top' ? `You haven't rated any ${style.label.toLowerCase()} yet. Pick a spot under Near me to start.` : 'No places yet.'}
            </Text>
          ) : (
            shown.map((r, i) => (
              <FadeInUp key={r.id} delay={i * motion.stagger}>
                <ListRow
                  rank={tab === 'top' ? i + 1 : undefined}
                  rankLabel={tab === 'near' ? r.milesAway.toFixed(1) : tab === 'want' ? '→' : undefined}
                  restaurant={r}
                  score={myScore(r.id)}
                  red={tab === 'top' && i === 0}
                  sub={`${r.neighborhood}${lead && myScores[r.id]?.[lead.id] != null ? ` · Your ${lead.label.toLowerCase()} ${myScores[r.id][lead.id].toFixed(1)}` : ''}`}
                />
                <View style={{ paddingHorizontal: grid.margin }}>
                  <RowRule />
                </View>
              </FadeInUp>
            ))
          )}
        </View>
      </ScrollView>
    </Page>
  );
}
