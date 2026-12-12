import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Label, Page, TopBar } from '../../src/components/controls';
import { StepBar } from '../../src/components/StepBar';
import { FoodSticker } from '../../src/components/stickers';
import { type Cuisine, MIN_PICKED_STYLES, styleOf } from '../../src/data';
import { FadeInUp, haptic, usePop } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, grid, palette, type } from '../../src/theme';

/** Grid order from "O2 Pick food styles". */
const ORDER: Cuisine[] = ['italian', 'vietnamese', 'ramen', 'mexican', 'burgers', 'sushi', 'bakery', 'indian', 'chinese'];

const PICKED_BG: Record<string, { bg: string; fg: string }> = {
  red: { bg: palette.red, fg: palette.ink },
  pink: { bg: palette.pink, fg: palette.ink },
  mustard: { bg: palette.mustard, fg: palette.ink },
  ink: { bg: palette.ink, fg: palette.cream },
  stone: { bg: palette.teal, fg: palette.cream },
  teal: { bg: palette.teal, fg: palette.cream },
};

/** O2 · Pick food styles: at least 3, each gets its own rubric. */
export default function PickStyles() {
  const { pickedStyles, setPickedStyles } = useStore();
  const insets = useSafeAreaInsets();
  const [picked, setPicked] = useState<Cuisine[]>(pickedStyles);
  const enough = picked.length >= MIN_PICKED_STYLES;

  const toggle = (c: Cuisine) => {
    haptic.tap();
    setPicked((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c]));
  };

  return (
    <Page>
      <TopBar back="Back" right={<Label>Step 2 of 4</Label>} />
      <StepBar step={2} of={4} />
      <ScrollView contentContainerStyle={{ padding: grid.margin, paddingBottom: insets.bottom + 24, gap: 14 }}>
        <FadeInUp>
          <Text style={[type.displayM, { color: color.text.primary, marginTop: 8 }]}>What do you{'\n'}eat most?</Text>
        </FadeInUp>
        <Text style={[type.body, { color: color.text.muted }]}>Pick at least {MIN_PICKED_STYLES}. Each one gets its own rubric.</Text>

        <View style={styles.grid}>
          {ORDER.map((c, i) => (
            <FadeInUp key={c} delay={80 + i * 40} style={styles.cell}>
              <Tile cuisine={c} picked={picked.includes(c)} onPress={() => toggle(c)} />
            </FadeInUp>
          ))}
        </View>

        <View style={{ gap: 4, marginTop: 4 }}>
          <Label>{picked.length} picked</Label>
          <Text style={[type.bodySmall, { color: color.text.muted }]}>
            {enough ? 'Change any time in Food styles' : `Pick ${MIN_PICKED_STYLES - picked.length} more to continue`}
          </Text>
        </View>

        <Button
          title="Continue"
          disabled={!enough}
          style={{ marginTop: 8 }}
          onPress={() => {
            setPickedStyles(picked);
            router.push('/onboarding/rubric');
          }}
        />
      </ScrollView>
    </Page>
  );
}

function Tile({ cuisine, picked, onPress }: { cuisine: Cuisine; picked: boolean; onPress: () => void }) {
  const s = styleOf(cuisine);
  const [scale, pop] = usePop(1.08);
  const c = picked ? PICKED_BG[s.tile] : { bg: palette.stone, fg: palette.ink };
  return (
    <Pressable
      onPress={() => {
        pop();
        onPress();
      }}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: picked }}
      accessibilityLabel={s.label}
      style={{ flex: 1 }}
    >
      <Animated.View style={[styles.tile, { backgroundColor: c.bg, transform: [{ scale }] }]}>
        <Label color={picked ? c.fg : color.text.muted} style={{ fontSize: 8 }}>
          {picked ? 'Picked' : 'Tap to pick'}
        </Label>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', opacity: picked ? 1 : 0.85 }}>
          <FoodSticker cuisine={cuisine} size={64} />
        </View>
        <Text style={[type.heading, { fontSize: 18, lineHeight: 20, color: c.fg }]} numberOfLines={1}>
          {s.label}
        </Text>
        {picked && (
          <View style={styles.check}>
            <Ionicons name="checkmark" size={14} color={palette.mustard} />
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: grid.gutter },
  cell: { width: '31.6%', aspectRatio: 1 },
  tile: { flex: 1, borderWidth: 2, borderColor: palette.ink, padding: 6 },
  check: {
    position: 'absolute',
    right: -8,
    top: -8,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
