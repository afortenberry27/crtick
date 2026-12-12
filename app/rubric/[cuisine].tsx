import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  KeyboardAvoidingView,
  LayoutAnimation,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Label, Page, Rule, TopBar } from '../../src/components/controls';
import { FoodSticker } from '../../src/components/stickers';
import { CUISINES, type Criterion, type Cuisine, cuisineLabel, WEIGHT_LABEL } from '../../src/data';
import { FadeInUp, haptic, native } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, grid, palette, stroke, type } from '../../src/theme';

const animateLayout = () => LayoutAnimation.configureNext(LayoutAnimation.create(220, 'easeInEaseOut', 'opacity'));

function confirmReset(name: string): Promise<boolean> {
  const msg = `Your ${name} rubric goes back to the default criteria and weights. Scores you already gave are kept.`;
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`Reset ${name} rubric?\n\n${msg}`));
  return new Promise((resolve) =>
    Alert.alert(`Reset ${name} rubric?`, msg, [
      { text: 'Keep mine', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Reset', style: 'destructive', onPress: () => resolve(true) },
    ]),
  );
}

/**
 * Rubric editor. Changes save as you go. Rename a criterion or its hint inline, set how much it counts
 * (×1/×2/×3), move it up or down, remove it (with undo) or add a new one.
 */
export default function RubricEditor() {
  const { cuisine } = useLocalSearchParams<{ cuisine: Cuisine }>();
  const { rubrics, setCriteria, resetRubric, isRubricEdited } = useStore();
  const insets = useSafeAreaInsets();
  const valid = CUISINES.some((c) => c.key === cuisine);
  const criteria = valid ? rubrics[cuisine].criteria : [];
  const [focusId, setFocusId] = useState<string | null>(null);
  const [removed, setRemoved] = useState<{ item: Criterion; index: number } | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);

  // Undo bar disappears after a few seconds.
  useEffect(() => {
    if (!removed) return;
    const t = setTimeout(() => setRemoved(null), 5000);
    return () => clearTimeout(t);
  }, [removed]);

  if (!valid) {
    return (
      <Page>
        <TopBar />
        <Text style={[type.heading, { padding: grid.margin }]}>That rubric doesn't exist.</Text>
      </Page>
    );
  }

  const name = cuisineLabel(cuisine);
  const total = criteria.reduce((s, c) => s + c.weight, 0) || 1;
  const set = (next: Criterion[]) => setCriteria(cuisine, next);
  const update = (id: string, patch: Partial<Criterion>) => set(criteria.map((c) => (c.id === id ? { ...c, ...patch } : c)));

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= criteria.length) return;
    haptic.tap();
    animateLayout();
    const next = [...criteria];
    [next[i], next[j]] = [next[j], next[i]];
    set(next);
  };

  const remove = (i: number) => {
    if (criteria.length <= 1) return;
    haptic.thunk();
    animateLayout();
    setRemoved({ item: criteria[i], index: i });
    set(criteria.filter((_, k) => k !== i));
  };

  const undo = () => {
    if (!removed) return;
    animateLayout();
    const next = [...criteria];
    next.splice(Math.min(removed.index, next.length), 0, removed.item);
    set(next);
    setRemoved(null);
  };

  const add = () => {
    haptic.tap();
    animateLayout();
    const id = `c${Date.now().toString(36)}`;
    set([...criteria, { id, label: '', hint: '', weight: 1 }]);
    setFocusId(id);
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 250);
  };

  return (
    <Page>
      <TopBar
        right={isRubricEdited(cuisine) ? 'Reset to default' : undefined}
        onRight={async () => {
          if (await confirmReset(name)) {
            animateLayout();
            resetRubric(cuisine);
            setRemoved(null);
          }
        }}
      />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scroll} contentContainerStyle={{ paddingHorizontal: grid.margin, paddingBottom: insets.bottom + 100, gap: 12 }} keyboardShouldPersistTaps="handled">
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 6 }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Label color={color.text.accent}>Your rubric</Label>
              <Text style={[type.displayM, { color: color.text.primary }]}>{name}</Text>
            </View>
            <FoodSticker cuisine={cuisine} size={76} style={{ transform: [{ rotate: '8deg' }] }} />
          </View>
          <Text style={[type.bodySmall, { color: color.text.muted }]}>
            What matters for {name.toLowerCase()}? Changes save as you go and apply to every {name.toLowerCase()} place, including scores you've already given.
          </Text>
          <Rule weight={3} />

          {criteria.map((c, i) => (
            <CriterionCard
              key={c.id}
              c={c}
              share={c.weight / total}
              first={i === 0}
              last={i === criteria.length - 1}
              only={criteria.length === 1}
              autoFocus={focusId === c.id}
              onChange={(patch) => update(c.id, patch)}
              onUp={() => move(i, -1)}
              onDown={() => move(i, 1)}
              onRemove={() => remove(i)}
            />
          ))}

          <Pressable onPress={add} accessibilityRole="button" style={({ pressed }) => [styles.add, pressed && { backgroundColor: palette.stone }]}>
            <Ionicons name="add" size={22} color={palette.ink} />
            <Label>Add criterion</Label>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>

      {removed ? <UndoBar label={removed.item.label || 'Criterion'} onUndo={undo} bottom={insets.bottom + 16} /> : null}
    </Page>
  );
}

function CriterionCard({
  c,
  share,
  first,
  last,
  only,
  autoFocus,
  onChange,
  onUp,
  onDown,
  onRemove,
}: {
  c: Criterion;
  share: number;
  first: boolean;
  last: boolean;
  only: boolean;
  autoFocus: boolean;
  onChange: (patch: Partial<Criterion>) => void;
  onUp: () => void;
  onDown: () => void;
  onRemove: () => void;
}) {
  const bar = useRef(new Animated.Value(share)).current;
  useEffect(() => {
    Animated.spring(bar, { toValue: share, friction: 7, useNativeDriver: false }).start();
  }, [share, bar]);

  return (
    <FadeInUp distance={8}>
      <View style={styles.card}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <TextInput
              value={c.label}
              onChangeText={(label) => onChange({ label })}
              onBlur={() => !c.label.trim() && onChange({ label: 'Untitled' })}
              placeholder="Name, e.g. Broth"
              placeholderTextColor={color.text.muted}
              autoFocus={autoFocus}
              maxLength={28}
              accessibilityLabel="Criterion name"
              style={[type.heading, styles.input, { outlineStyle: 'none' } as object]}
            />
            <TextInput
              value={c.hint}
              onChangeText={(hint) => onChange({ hint })}
              placeholder="What to judge (optional)"
              placeholderTextColor={color.text.muted}
              maxLength={40}
              accessibilityLabel="Criterion hint"
              style={[type.bodySmall, styles.input, { color: color.text.muted, outlineStyle: 'none' } as object]}
            />
          </View>
          <IconBtn name="chevron-up" label="Move up" disabled={first} onPress={onUp} />
          <IconBtn name="chevron-down" label="Move down" disabled={last} onPress={onDown} />
          <IconBtn name="close" label="Remove" disabled={only} onPress={onRemove} />
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 }}>
          {[1, 2, 3].map((w) => {
            const on = c.weight === w;
            return (
              <Pressable
                key={w}
                onPress={() => {
                  haptic.tap();
                  onChange({ weight: w });
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={WEIGHT_LABEL[w]}
                style={[styles.chip, on && { backgroundColor: palette.ink }]}
              >
                <Text style={[type.label, { color: on ? palette.cream : palette.ink }]}>×{w}</Text>
              </Pressable>
            );
          })}
          <Text style={[type.bodySmall, { color: color.text.muted, marginLeft: 6, flex: 1 }]} numberOfLines={1}>
            {WEIGHT_LABEL[c.weight]}
          </Text>
          <Text style={[type.label, { color: color.text.primary }]}>{Math.round(share * 100)}%</Text>
        </View>
        <View style={{ height: 6, backgroundColor: color.border.subtle, marginTop: 8 }} accessibilityLabel={`${Math.round(share * 100)} percent of the score`}>
          <Animated.View
            style={{ height: 6, backgroundColor: palette.red, width: bar.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }}
          />
        </View>
      </View>
    </FadeInUp>
  );
}

function IconBtn({ name, label, disabled, onPress }: { name: keyof typeof Ionicons.glyphMap; label: string; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} hitSlop={6} accessibilityRole="button" accessibilityLabel={label} style={[styles.icon, disabled && { opacity: 0.25 }]}>
      <Ionicons name={name} size={18} color={palette.ink} />
    </Pressable>
  );
}

function UndoBar({ label, onUndo, bottom }: { label: string; onUndo: () => void; bottom: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: 1, friction: 7, useNativeDriver: native }).start();
  }, [v]);
  return (
    <Animated.View
      style={[
        styles.undo,
        { bottom, opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] },
      ]}
      accessibilityLiveRegion="polite"
    >
      <Text style={[type.body, { color: palette.cream, flex: 1 }]} numberOfLines={1}>
        Removed {label}
      </Text>
      <Pressable onPress={onUndo} hitSlop={10} accessibilityRole="button">
        <Label color={palette.mustard}>Undo</Label>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.paper,
    borderWidth: stroke.rule,
    borderColor: palette.ink,
    padding: 12,
  },
  input: { padding: 0, color: palette.ink, minHeight: 26 },
  icon: {
    width: 32,
    height: 32,
    borderWidth: 1.5,
    borderColor: palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    borderWidth: 1.5,
    borderColor: palette.ink,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 56,
    borderWidth: stroke.rule,
    borderStyle: 'dashed',
    borderColor: palette.ink,
  },
  undo: {
    position: 'absolute',
    left: grid.margin,
    right: grid.margin,
    backgroundColor: palette.ink,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
});

