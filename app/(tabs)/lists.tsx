import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Platform, ScrollView, Share, Text, View } from 'react-native';
import { Button, Label, Page, Segment } from '../../src/components/controls';
import { ListRow, RowRule } from '../../src/components/rows';
import { FoodSticker, Stamp } from '../../src/components/stickers';
import { router } from 'expo-router';
import { byId } from '../../src/data';
import { CountUp, FadeInUp, SlapIn } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, grid, motion, palette, type } from '../../src/theme';

type Tab = 'been' | 'want';

/** Flashes pink behind the row you just ranked, then fades back to the canvas. */
function Highlight({ active, children }: { active: boolean; children: React.ReactNode }) {
  const v = useRef(new Animated.Value(active ? 1 : 0)).current;
  useEffect(() => {
    if (!active) return;
    v.setValue(1);
    Animated.timing(v, { toValue: 0, duration: 1800, delay: 500, useNativeDriver: false }).start();
  }, [active, v]);
  return (
    <Animated.View style={{ backgroundColor: v.interpolate({ inputRange: [0, 1], outputRange: [color.surface.canvas, palette.pink] }) }}>
      {children}
    </Animated.View>
  );
}

export default function Lists() {
  const { list, wantToGo, lastRanked, clearLastRanked } = useStore();
  const [tab, setTab] = useState<Tab>('been');
  const [highlightId, setHighlightId] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (lastRanked) {
        setTab('been');
        setHighlightId(lastRanked.id);
        clearLastRanked();
      }
    }, [lastRanked, clearLastRanked]),
  );

  const share = () => {
    const text = list
      .map((e, i) => `${i + 1}. ${byId(e.id)?.name} ${e.score.toFixed(1)}`)
      .join('\n');
    if (Platform.OS === 'web') navigator.clipboard?.writeText(`My Secret Menu list\n${text}`).catch(() => {});
    else Share.share({ message: `My Secret Menu list\n${text}` }).catch(() => {});
  };

  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ paddingHorizontal: grid.margin, paddingTop: 14, flexDirection: 'row', justifyContent: 'space-between' }}>
          <Label color={color.text.muted}>Your lists</Label>
          <Text onPress={share} accessibilityRole="button" style={[type.label, { color: color.text.primary }]}>
            Share
          </Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: grid.margin, paddingLeft: list.length > 0 ? grid.margin + 56 : grid.margin, gap: 14, marginTop: 4, minHeight: 120 }}>
          <CountUp value={list.length} decimals={0} duration={900} style={[type.displayXL, { fontSize: 110, lineHeight: 100, color: palette.red }]} />
          <Text style={[type.heading, { flex: 1, color: color.text.primary }]}>places you've been, ranked head to head</Text>
          {list.length > 0 && (
            <SlapIn delay={400} rotate={-14} style={{ position: 'absolute', left: -6, top: 22 }}>
              <Stamp size={88} />
            </SlapIn>
          )}
        </View>

        <Segment
          style={{ paddingHorizontal: grid.margin, marginTop: 14 }}
          options={[
            { key: 'been', label: 'Been' },
            { key: 'want', label: 'Want to go' },
          ]}
          value={tab}
          onChange={setTab}
        />

        <View key={tab} style={{ marginTop: 4 }}>
          {tab === 'been' && list.length === 0 && (
            <FadeInUp style={{ padding: grid.margin, alignItems: 'flex-start', gap: 12 }}>
              <FoodSticker cuisine="vietnamese" size={96} />
              <Text style={[type.heading, { color: color.text.primary }]}>Nothing ranked yet.</Text>
              <Text style={[type.body, { color: color.text.muted }]}>
                Rate a place you've been and it lands here. Each new one is ranked head to head against the rest.
              </Text>
              <Button title="Rate your first spot" onPress={() => router.push('/rate')} style={{ alignSelf: 'stretch', marginTop: 4 }} />
            </FadeInUp>
          )}
          {tab === 'been' &&
            list.map((e, i) => {
              const r = byId(e.id);
              if (!r) return null;
              return (
                <FadeInUp key={e.id} delay={i * motion.stagger}>
                  <Highlight active={highlightId === e.id}>
                    <ListRow rank={i + 1} restaurant={r} score={e.score} red={i === 0 || highlightId === e.id} />
                  </Highlight>
                  <View style={{ paddingHorizontal: grid.margin }}>
                    <RowRule />
                  </View>
                </FadeInUp>
              );
            })}
          {tab === 'want' &&
            (wantToGo.length === 0 ? (
              <Text style={[type.body, { padding: grid.margin, color: color.text.muted }]}>
                Nothing saved yet. Tap + Save on any place to keep it here.
              </Text>
            ) : (
              wantToGo.map((id, i) => {
                const r = byId(id);
                if (!r) return null;
                return (
                  <FadeInUp key={id} delay={i * motion.stagger}>
                    <ListRow restaurant={r} rankLabel="→" />
                    <View style={{ paddingHorizontal: grid.margin }}>
                      <RowRule />
                    </View>
                  </FadeInUp>
                );
              })
            ))}
        </View>
      </ScrollView>
    </Page>
  );
}
