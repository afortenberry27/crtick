import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  KeyboardAvoidingView,
  LayoutAnimation,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Label, Page } from '../../src/components/controls';
import { FoodSticker } from '../../src/components/stickers';
import {
  type Criterion,
  type Cuisine,
  cuisineLabel,
  defaultRubric,
  MAX_CRITERIA,
  MIN_CRITERIA,
  RUBRIC_NAMES,
  RUBRIC_ORDER,
  suggestionsFor,
} from '../../src/data';
import { haptic, native, usePop } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, grid, palette, stroke, type } from '../../src/theme';

const ROW_H = 66;

const animateLayout = () => LayoutAnimation.configureNext(LayoutAnimation.create(200, 'easeInEaseOut', 'opacity'));

function ask(title: string, message: string, ok: string, cancel: string): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  return new Promise((resolve) =>
    Alert.alert(title, message, [
      { text: cancel, style: 'cancel', onPress: () => resolve(false) },
      { text: ok, style: 'destructive', onPress: () => resolve(true) },
    ]),
  );
}

const same = (a: Criterion[], b: Criterion[]) => JSON.stringify(a) === JSON.stringify(b);

/**
 * "09 Edit rubric": a draft you save or cancel. Drag the handle to reorder, toggle ×1/×2, remove with ⊖,
 * add a suggestion with one tap or write a custom criterion in a sheet. Keeps 2 to 6 criteria.
 */
export default function RubricEditor() {
  const { cuisine } = useLocalSearchParams<{ cuisine: Cuisine }>();
  const valid = RUBRIC_ORDER.includes(cuisine);
  const { rubrics, setCriteria } = useStore();
  const insets = useSafeAreaInsets();
  const saved = valid ? rubrics[cuisine].criteria : [];
  const [draft, setDraft] = useState<Criterion[]>(saved);
  const [sheet, setSheet] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [justAdded, setJustAdded] = useState<string | null>(null);

  if (!valid) {
    return (
      <Page>
        <Text style={[type.heading, { padding: grid.margin }]}>That rubric doesn't exist.</Text>
      </Page>
    );
  }

  const name = RUBRIC_NAMES[cuisine];
  const lower = name.toLowerCase();
  const dirty = !same(draft, saved);
  const atMax = draft.length >= MAX_CRITERIA;
  const atMin = draft.length <= MIN_CRITERIA;
  const isDefault = same(draft, defaultRubric(cuisine).criteria);
  const suggestions = suggestionsFor(cuisine, draft);

  const add = (c: Criterion) => {
    if (atMax) return;
    haptic.tap();
    animateLayout();
    const id = draft.some((x) => x.id === c.id) ? `${c.id}-${Date.now().toString(36)}` : c.id;
    setDraft((d) => [...d, { ...c, id }]);
    setJustAdded(id);
  };

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/rubrics'));

  const save = () => {
    haptic.win();
    setCriteria(cuisine, draft);
    leave();
  };

  const cancel = async () => {
    if (dirty && !(await ask('Discard changes?', `Your edits to the ${lower} rubric won't be saved.`, 'Discard', 'Keep editing'))) return;
    leave();
  };

  return (
    <Page>
      <View style={styles.header}>
        <Pressable onPress={cancel} hitSlop={12} accessibilityRole="button">
          <Label>Cancel</Label>
        </Pressable>
        <Pressable onPress={save} hitSlop={12} disabled={!dirty} accessibilityRole="button" accessibilityState={{ disabled: !dirty }}>
          <Label color={dirty ? color.text.primary : color.text.muted}>Save</Label>
        </Pressable>
      </View>

      <ScrollView scrollEnabled={!dragging} contentContainerStyle={{ paddingBottom: insets.bottom + 24 }} keyboardShouldPersistTaps="handled">
        <View style={{ paddingHorizontal: grid.margin, flexDirection: 'row', alignItems: 'flex-start' }}>
          <View style={{ flex: 1, gap: 4, paddingTop: 6 }}>
            <Label color={color.text.accent}>Rubric · {cuisineLabel(cuisine)}</Label>
            <Text style={[type.displayM, { color: color.text.primary }]}>{name} rubric</Text>
            <Text style={[type.bodySmall, { color: color.text.muted, marginTop: 4 }]}>
              Used every time you rate a {lower} spot. Drag to reorder; ×2 counts double. Keep {MIN_CRITERIA} to {MAX_CRITERIA}.
            </Text>
          </View>
          <FoodSticker cuisine={cuisine} size={96} style={{ marginRight: -6, transform: [{ rotate: '6deg' }] }} />
        </View>

        <DragList
          items={draft}
          onReorder={setDraft}
          onDraggingChange={setDragging}
          renderRow={(c, lifted) => (
            <CriterionRow
              c={c}
              lifted={lifted}
              canRemove={!atMin}
              isNew={justAdded === c.id}
              onWeight={(weight) => setDraft((d) => d.map((x) => (x.id === c.id ? { ...x, weight } : x)))}
              onRemove={() => {
                haptic.thunk();
                animateLayout();
                setDraft((d) => d.filter((x) => x.id !== c.id));
              }}
            />
          )}
        />

        <View style={{ paddingHorizontal: grid.margin, marginTop: 18, gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Label>Suggested for {lower}</Label>
            <Pressable
              onPress={() => {
                haptic.tap();
                animateLayout();
                setDraft(defaultRubric(cuisine).criteria);
              }}
              disabled={isDefault}
              hitSlop={8}
              accessibilityRole="button"
            >
              <Label color={isDefault ? color.border.subtle : color.text.muted}>Reset to default</Label>
            </Pressable>
          </View>
          {atMax ? (
            <Text style={[type.bodySmall, { color: color.text.muted }]}>Rubrics keep up to {MAX_CRITERIA} criteria. Remove one to add another.</Text>
          ) : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, opacity: atMax ? 0.35 : 1 }}>
            {suggestions.map((s) => (
              <Pressable key={s.id} onPress={() => add(s)} disabled={atMax} accessibilityRole="button" accessibilityLabel={`Add ${s.label}`}>
                {({ pressed }) => (
                  <View style={[styles.chip, pressed && { backgroundColor: palette.ink }]}>
                    <Text style={[type.label, { color: pressed ? palette.cream : palette.ink }]}>+ {s.label}</Text>
                  </View>
                )}
              </Pressable>
            ))}
          </View>

          <View style={{ marginTop: 6, gap: 12 }}>
            <Button title="+ Custom criterion" variant="secondary" disabled={atMax} onPress={() => setSheet(true)} />
            <Button title={`Save ${lower} rubric`} disabled={!dirty} onPress={save} />
          </View>
        </View>
      </ScrollView>

      <AddCriterionSheet
        visible={sheet}
        rubricName={lower}
        onClose={() => setSheet(false)}
        onAdd={(label, hint, weight) => {
          setSheet(false);
          add({ id: `c${Date.now().toString(36)}`, label, hint, weight });
        }}
      />
    </Page>
  );
}

// ---------- Drag to reorder ----------

/**
 * A list whose rows you reorder by dragging the ≡ handle. The lifted row follows your finger; the
 * others slide out of its way; it drops into the gap on release.
 */
function DragList({
  items,
  onReorder,
  onDraggingChange,
  renderRow,
}: {
  items: Criterion[];
  onReorder: (next: Criterion[]) => void;
  onDraggingChange: (d: boolean) => void;
  renderRow: (c: Criterion, lifted: boolean) => React.ReactNode;
}) {
  const [from, setFrom] = useState<number | null>(null);
  const [to, setTo] = useState<number | null>(null);
  const dragY = useRef(new Animated.Value(0)).current;
  const lift = useRef(new Animated.Value(0)).current;
  const offsets = useRef(new Map<string, Animated.Value>()).current;
  const offsetFor = (id: string) => {
    let v = offsets.get(id);
    if (!v) {
      v = new Animated.Value(0);
      offsets.set(id, v);
    }
    return v;
  };

  // Slide the other rows to open a gap where the lifted row will land.
  useEffect(() => {
    items.forEach((c, i) => {
      let target = 0;
      if (from != null && to != null && i !== from) {
        if (from < i && i <= to) target = -ROW_H;
        if (to <= i && i < from) target = ROW_H;
      }
      Animated.spring(offsetFor(c.id), { toValue: target, friction: 9, tension: 160, useNativeDriver: native }).start();
    });
  }, [from, to, items]); // eslint-disable-line react-hooks/exhaustive-deps

  const latest = useRef({ items, to, onReorder, onDraggingChange });
  latest.current = { items, to, onReorder, onDraggingChange };

  const finish = (i: number) => {
    const { items: cur, to: target } = latest.current;
    const dest = target ?? i;
    const movedId = cur[i]?.id;
    Animated.parallel([
      Animated.spring(dragY, { toValue: (dest - i) * ROW_H, friction: 8, tension: 180, useNativeDriver: native }),
      Animated.timing(lift, { toValue: 0, duration: 160, useNativeDriver: native }),
    ]).start(() => {
      // Reorder the list as it is now, not as it was on release, so a tap during the drop isn't lost.
      const now = latest.current.items;
      const from = now.findIndex((x) => x.id === movedId);
      if (from >= 0 && dest !== from) {
        const next = [...now];
        const [moved] = next.splice(from, 1);
        next.splice(Math.min(dest, next.length), 0, moved);
        latest.current.onReorder(next);
      }
      offsets.forEach((v) => v.setValue(0));
      dragY.setValue(0);
      setFrom(null);
      setTo(null);
      latest.current.onDraggingChange(false);
    });
  };

  const responders = useMemo(
    () =>
      items.map((_, i) =>
        PanResponder.create({
          onStartShouldSetPanResponder: () => true,
          onMoveShouldSetPanResponder: () => true,
          onPanResponderTerminationRequest: () => false,
          onPanResponderGrant: () => {
            haptic.thunk();
            dragY.setValue(0);
            setFrom(i);
            setTo(i);
            latest.current.onDraggingChange(true);
            Animated.spring(lift, { toValue: 1, friction: 6, useNativeDriver: native }).start();
          },
          onPanResponderMove: (_e, g) => {
            dragY.setValue(g.dy);
            const n = latest.current.items.length;
            const next = Math.max(0, Math.min(n - 1, i + Math.round(g.dy / ROW_H)));
            if (next !== latest.current.to) {
              haptic.tap();
              latest.current.to = next;
              setTo(next);
            }
          },
          onPanResponderRelease: () => finish(i),
          onPanResponderTerminate: () => finish(i),
        }),
      ),
    [items.length], // eslint-disable-line react-hooks/exhaustive-deps
  );

  return (
    <View style={{ marginTop: 14 }}>
      {items.map((c, i) => {
        const lifted = from === i;
        return (
          <Animated.View
            key={c.id}
            style={{
              height: ROW_H,
              zIndex: lifted ? 10 : 0,
              transform: lifted
                ? [
                    { translateY: dragY },
                    { scale: lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] }) },
                    { rotate: lift.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-1deg'] }) },
                  ]
                : [{ translateY: offsetFor(c.id) }],
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', height: '100%' }}>
              <View
                {...responders[i]?.panHandlers}
                style={[styles.handle, Platform.OS === 'web' && ({ cursor: 'grab', touchAction: 'none' } as object)]}
                accessibilityRole="adjustable"
                accessibilityLabel={`Reorder ${c.label}`}
                accessibilityActions={[
                  { name: 'increment', label: 'Move down' },
                  { name: 'decrement', label: 'Move up' },
                ]}
                onAccessibilityAction={(e) => {
                  const j = e.nativeEvent.actionName === 'increment' ? i + 1 : i - 1;
                  if (j < 0 || j >= items.length) return;
                  const next = [...items];
                  [next[i], next[j]] = [next[j], next[i]];
                  onReorder(next);
                }}
              >
                <Ionicons name="reorder-three" size={26} color={palette.ink} />
              </View>
              <View style={{ flex: 1, height: '100%' }}>{renderRow(c, lifted)}</View>
            </View>
          </Animated.View>
        );
      })}
    </View>
  );
}

function CriterionRow({
  c,
  lifted,
  canRemove,
  isNew,
  onWeight,
  onRemove,
}: {
  c: Criterion;
  lifted: boolean;
  canRemove: boolean;
  isNew: boolean;
  onWeight: (w: 1 | 2) => void;
  onRemove: () => void;
}) {
  const [scale, pop] = usePop(1.06);
  useEffect(() => {
    if (isNew) pop();
  }, [isNew]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Animated.View style={{ flex: 1, transform: [{ scale }] }}>
      {lifted ? <View style={styles.liftShadow} /> : null}
      <View style={[styles.row, lifted ? styles.rowLifted : styles.rowRule]}>
        <View style={{ flex: 1 }}>
          <Text style={[type.heading, { color: color.text.primary }]} numberOfLines={1}>
            {c.label}
          </Text>
          <Text style={[type.bodySmall, { color: lifted ? palette.ink : color.text.muted }]} numberOfLines={1}>
            {c.hint || ' '}
          </Text>
        </View>
        <WeightToggle value={c.weight} onChange={onWeight} />
        <Pressable
          onPress={onRemove}
          disabled={!canRemove}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Remove ${c.label}`}
          style={{ opacity: canRemove ? 1 : 0.25 }}
        >
          <Ionicons name="remove-circle-outline" size={26} color={palette.ink} />
        </Pressable>
      </View>
    </Animated.View>
  );
}

/** ×1 / ×2 toggle; the black block slides to the chosen side. */
function WeightToggle({ value, onChange, wide }: { value: 1 | 2; onChange: (w: 1 | 2) => void; wide?: boolean }) {
  const x = useRef(new Animated.Value(value - 1)).current;
  useEffect(() => {
    Animated.spring(x, { toValue: value - 1, friction: 7, tension: 200, useNativeDriver: native }).start();
  }, [value, x]);
  const w = wide ? 34 : 32;
  return (
    <View style={[styles.toggle, { width: w * 2 + 3 }]} accessibilityRole="radiogroup">
      <Animated.View style={[styles.toggleKnob, { width: w, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, w] }) }] }]} />
      {([1, 2] as const).map((n) => (
        <Pressable
          key={n}
          onPress={() => {
            haptic.tap();
            onChange(n);
          }}
          style={{ width: w, height: '100%', alignItems: 'center', justifyContent: 'center' }}
          accessibilityRole="radio"
          accessibilityState={{ checked: value === n }}
          accessibilityLabel={n === 2 ? 'Counts double' : 'Counts once'}
        >
          <Text style={[type.label, { fontSize: 10, color: value === n ? palette.cream : color.text.muted }]}>×{n}</Text>
        </Pressable>
      ))}
    </View>
  );
}

// ---------- Add criterion sheet ----------

/** "10 Add criterion": a bottom sheet that slides up over a dimmed editor. */
function AddCriterionSheet({
  visible,
  rubricName,
  onClose,
  onAdd,
}: {
  visible: boolean;
  rubricName: string;
  onClose: () => void;
  onAdd: (label: string, hint: string, weight: 1 | 2) => void;
}) {
  const insets = useSafeAreaInsets();
  const [label, setLabel] = useState('');
  const [hint, setHint] = useState('');
  const [weight, setWeight] = useState<1 | 2>(1);
  const [mounted, setMounted] = useState(visible);
  const v = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      setLabel('');
      setHint('');
      setWeight(1);
      Animated.spring(v, { toValue: 1, friction: 9, tension: 80, useNativeDriver: native }).start();
    } else if (mounted) {
      Animated.timing(v, { toValue: 0, duration: 200, useNativeDriver: native }).start(() => setMounted(false));
    }
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const ok = label.trim().length > 0;

  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(17,16,16,0.55)', opacity: v }]}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close" />
      </Animated.View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }} pointerEvents="box-none">
        <Animated.View
          style={[
            styles.sheet,
            { paddingBottom: insets.bottom + 16, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [520, 0] }) }] },
          ]}
        >
          <View style={styles.grabber} />
          <Label color={color.text.accent}>Add to {rubricName} rubric</Label>
          <Text style={[type.displayM, { fontSize: 38, lineHeight: 40, color: color.text.primary, marginBottom: 8 }]}>New criterion</Text>

          <Field label="Name" value={label} onChangeText={setLabel} placeholder="e.g. Slurpability" autoFocus />
          <Field label="What to judge (optional)" value={hint} onChangeText={setHint} placeholder="e.g. Easy to slurp, no splash" />
          <View style={[styles.fieldRow, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14 }]}>
            <Label color={color.text.muted}>Weight</Label>
            <WeightToggle value={weight} onChange={setWeight} wide />
          </View>
          <Text style={[type.bodySmall, { color: color.text.muted, marginTop: 12 }]}>
            Scored 1–10 like the others. Only changes your {rubricName} rubric.
          </Text>
          <View style={{ marginTop: 20 }}>
            <Button
              title="Add criterion"
              disabled={!ok}
              onPress={() => {
                haptic.thunk();
                onAdd(label.trim(), hint.trim(), weight);
              }}
            />
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  autoFocus,
}: {
  label: string;
  value: string;
  onChangeText: (s: string) => void;
  placeholder: string;
  autoFocus?: boolean;
}) {
  return (
    <View style={[styles.fieldRow, { paddingVertical: 10, gap: 4 }]}>
      <Label color={color.text.muted}>{label}</Label>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={color.text.muted}
        autoFocus={autoFocus}
        maxLength={label === 'Name' ? 24 : 40}
        accessibilityLabel={label}
        style={[type.heading, { padding: 0, color: color.text.primary }, { outlineStyle: 'none' } as object]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 44,
    paddingHorizontal: grid.margin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  handle: { width: grid.margin + 30, paddingLeft: grid.margin, height: '100%', justifyContent: 'center' },
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingRight: grid.margin,
  },
  rowRule: { borderBottomWidth: 1.5, borderBottomColor: palette.ink, backgroundColor: color.surface.canvas },
  rowLifted: {
    backgroundColor: palette.mustard,
    borderWidth: stroke.rule,
    borderColor: palette.ink,
    marginLeft: -grid.margin - 30,
    paddingLeft: grid.margin + 30,
    marginRight: grid.margin - 6,
    paddingRight: 10,
    marginVertical: 2,
  },
  liftShadow: {
    position: 'absolute',
    top: 6,
    bottom: -2,
    left: -grid.margin - 26,
    right: grid.margin - 10,
    backgroundColor: palette.ink,
  },
  toggle: {
    height: 30,
    flexDirection: 'row',
    borderWidth: 1.5,
    borderColor: palette.ink,
    backgroundColor: color.surface.canvas,
  },
  toggleKnob: { position: 'absolute', top: 0, bottom: 0, left: 0, backgroundColor: palette.ink },
  chip: {
    borderWidth: 2,
    borderColor: palette.ink,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
    backgroundColor: palette.paper,
  },
  sheet: {
    backgroundColor: color.surface.canvas,
    paddingHorizontal: grid.margin,
    paddingTop: 10,
    borderTopWidth: 3,
    borderTopColor: palette.ink,
  },
  grabber: { alignSelf: 'center', width: 40, height: 4, backgroundColor: palette.stone, marginBottom: 14 },
  fieldRow: { borderBottomWidth: 2, borderBottomColor: palette.ink },
});
