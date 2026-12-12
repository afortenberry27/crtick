import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Animated, LayoutAnimation, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Label, Page, Rule, TopBar } from '../src/components/controls';
import { CuisineTile } from '../src/components/rows';
import { Starburst } from '../src/components/stickers';
import { CUISINES, RESTAURANTS } from '../src/data';
import { FadeInUp, haptic, native, SlapIn } from '../src/motion';
import { useStore } from '../src/store';
import { color, grid, motion, palette, stroke, type } from '../src/theme';

type Sort = 'rated' | 'az' | 'near' | 'mine';

const SORTS: { key: Sort; label: string }[] = [
  { key: 'rated', label: 'Most rated' },
  { key: 'az', label: 'A–Z' },
  { key: 'near', label: 'Near me' },
  { key: 'mine', label: 'My rubrics' },
];

/** "12 Food styles": every food style as a tile, sortable, plus a tile to suggest a new one. */
export default function FoodStyles() {
  const { list, isRubricEdited } = useStore();
  const [sort, setSort] = useState<Sort>('rated');

  const sorted = useMemo(() => {
    const nearest = (k: string) => Math.min(...RESTAURANTS.filter((r) => r.cuisine === k).map((r) => r.milesAway), 99);
    const yours = (k: string) => list.filter((e) => RESTAURANTS.find((r) => r.id === e.id)?.cuisine === k).length;
    const arr = [...CUISINES];
    if (sort === 'az') arr.sort((a, b) => a.label.localeCompare(b.label));
    if (sort === 'near') arr.sort((a, b) => nearest(a.key) - nearest(b.key));
    if (sort === 'mine') arr.sort((a, b) => Number(isRubricEdited(b.key)) - Number(isRubricEdited(a.key)) || yours(b.key) - yours(a.key));
    return arr;
  }, [sort, list, isRubricEdited]);

  const cells: ((typeof CUISINES)[number] | 'suggest')[] = [...sorted, 'suggest'];
  const rows: (typeof cells)[] = [];
  for (let i = 0; i < cells.length; i += 2) rows.push(cells.slice(i, i + 2));

  return (
    <Page>
      <TopBar back="Search" />
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={{ paddingHorizontal: grid.margin, gap: 6 }}>
          <Label color={color.text.muted}>Search · Browse</Label>
          <Text style={[type.displayL, { color: color.text.primary }]}>Food{'\n'}styles</Text>
          <SlapIn delay={300} rotate={-10} style={{ position: 'absolute', right: grid.margin, top: 18 }}>
            <Starburst label={`${CUISINES.length}\nstyles!`} size={100} fill="mustard" />
          </SlapIn>
          <Rule weight={3} />
          <Text style={[type.bodySmall, { color: color.text.muted, marginTop: 4 }]}>
            Pick a food style to see the best spots, ranked by your friends and judged on that food's own rubric.
          </Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: grid.margin, gap: 8, paddingVertical: 14 }}>
          {SORTS.map((s) => {
            const on = s.key === sort;
            return (
              <Pressable
                key={s.key}
                onPress={() => {
                  haptic.tap();
                  LayoutAnimation.configureNext(LayoutAnimation.create(260, 'easeInEaseOut', 'opacity'));
                  setSort(s.key);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                style={[styles.chip, on && { backgroundColor: palette.ink }]}
              >
                <Text style={[type.label, { color: on ? palette.cream : palette.ink }]}>{s.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={{ paddingHorizontal: grid.margin, gap: grid.gutter }}>
          {rows.map((row, ri) => (
            <View key={ri} style={{ flexDirection: 'row', gap: grid.gutter }}>
              {row.map((c, ci) => (
                <FadeInUp key={c === 'suggest' ? 'suggest' : c.key} delay={(ri * 2 + ci) * motion.stagger} style={{ flex: 1 }}>
                  {c === 'suggest' ? (
                    <SuggestTile />
                  ) : (
                    <CuisineTile cuisine={c.key} label={c.label} places={c.places} tile={c.tile} onPress={() => router.push(`/style/${c.key}`)} />
                  )}
                </FadeInUp>
              ))}
              {row.length === 1 ? <View style={{ flex: 1 }} /> : null}
            </View>
          ))}
        </View>
      </ScrollView>
    </Page>
  );
}

/** Dashed "Suggest a food style" tile. Tap to type a suggestion; it flips to a thank-you. */
function SuggestTile() {
  const [mode, setMode] = useState<'idle' | 'typing' | 'sent'>('idle');
  const [text, setText] = useState('');
  const spin = useRef(new Animated.Value(0)).current;
  const send = () => {
    if (!text.trim()) return;
    haptic.win();
    setMode('sent');
    // No server yet: the suggestion isn't sent anywhere. Kept as UI so the flow can be tried.
  };
  return (
    <Pressable
      onPress={() => {
        if (mode !== 'idle') return;
        haptic.tap();
        Animated.spring(spin, { toValue: 1, friction: 5, useNativeDriver: native }).start();
        setMode('typing');
      }}
      accessibilityRole="button"
      accessibilityLabel="Suggest a food style"
      style={styles.suggest}
    >
      {mode === 'sent' ? (
        <View style={{ flex: 1, justifyContent: 'flex-end', gap: 4 }}>
          <Ionicons name="checkmark" size={36} color={palette.ink} />
          <Text style={[type.heading, { color: palette.ink }]}>Thanks! {text.trim()} is on our list.</Text>
        </View>
      ) : (
        <>
          <Animated.View style={{ transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '135deg'] }) }], alignSelf: 'flex-start' }}>
            <Ionicons name="add" size={48} color={palette.ink} />
          </Animated.View>
          {mode === 'typing' ? (
            <View style={{ gap: 6 }}>
              <TextInput
                value={text}
                onChangeText={setText}
                autoFocus
                placeholder="e.g. Korean BBQ"
                placeholderTextColor={color.text.muted}
                onSubmitEditing={send}
                returnKeyType="send"
                maxLength={24}
                accessibilityLabel="Food style to suggest"
                style={[type.heading, { padding: 0, color: palette.ink, borderBottomWidth: 2, borderBottomColor: palette.ink }, { outlineStyle: 'none' } as object]}
              />
              <Text onPress={send} accessibilityRole="button" style={[type.label, { color: text.trim() ? color.text.accent : color.text.muted }]}>
                Send →
              </Text>
            </View>
          ) : (
            <Text style={[type.heading, { color: palette.ink }]}>Suggest a{'\n'}food style</Text>
          )}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderWidth: 2,
    borderColor: palette.ink,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  suggest: {
    height: 164,
    padding: 10,
    justifyContent: 'space-between',
    borderWidth: stroke.rule,
    borderStyle: 'dashed',
    borderColor: palette.ink,
  },
});
