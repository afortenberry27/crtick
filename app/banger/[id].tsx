import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Label, Page, Rule, TopBar } from '../../src/components/controls';
import { StepBar } from '../../src/components/StepBar';
import { byId, DISH_PHOTOS } from '../../src/data';
import { DishImage } from '../../src/components/stickers';
import { pickDishPhoto } from '../../src/photo';
import Ionicons from '@expo/vector-icons/Ionicons';
import { FadeInUp, haptic, SlapIn } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, font, grid, hardShadow, palette, type } from '../../src/theme';

/**
 * "What's the Banger here?" (Figma A1 · Pick it): the one dish you'd tell a friend to get.
 * In the rating flow it's step 2 of 3 (rate → Banger → compare); from a restaurant page it stands alone.
 */
export default function PickBanger() {
  const { id, score, onboarding, from } = useLocalSearchParams<{ id: string; score?: string; onboarding?: string; from?: string }>();
  const inRateFlow = from === 'rate';
  const fromAdd = from === 'add';
  const r = byId(id);
  const { bangers, setBanger } = useStore();
  const insets = useSafeAreaInsets();
  const current = r ? bangers[r.id] : undefined;
  const menu = r ? r.dishes : [];
  const [extra, setExtra] = useState<string[]>(() => (current && !menu.includes(current.dish) ? [current.dish] : []));
  const [pick, setPick] = useState<string | null>(current?.dish ?? null);
  const [why, setWhy] = useState(current?.why ?? '');
  const [photo, setPhoto] = useState<string | undefined>(current?.photo);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');

  if (!r) return <Page><TopBar /></Page>;

  const compareHref = () => {
    const q = new URLSearchParams({ score: score ?? '7', ...(onboarding ? { onboarding } : {}) });
    return `/compare/${r.id}?${q.toString()}`;
  };
  const next = () => {
    if (inRateFlow) router.replace(compareHref() as never);
    else router.back();
  };
  const addPhoto = async () => {
    const uri = await pickDishPhoto();
    if (uri) {
      haptic.win();
      setPhoto(uri);
    }
  };

  const addDish = () => {
    const d = draft.trim();
    if (!d) return setAdding(false);
    if (!menu.includes(d) && !extra.includes(d)) setExtra((x) => [...x, d]);
    setPick(d);
    setDraft('');
    setAdding(false);
    haptic.tap();
  };

  const dishes = [...menu, ...extra];

  return (
    <Page>
      <TopBar back={fromAdd ? 'Places' : r.name} right={<Label>{inRateFlow ? 'Step 2 of 3' : fromAdd ? 'Add a Banger · 2 of 2' : 'The Banger'}</Label>} />
      {inRateFlow && <StepBar step={2} of={3} />}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: grid.margin, paddingBottom: 24, gap: 16 }} keyboardShouldPersistTaps="handled">
          <FadeInUp distance={10}>
            <Text style={[type.displayM, { color: color.text.primary, marginTop: 10 }]}>What’s the{'\n'}Banger here?</Text>
            <Text style={[type.body, { color: color.text.muted, marginTop: 8 }]}>The one thing you’d tell a friend to get at {r.name}.</Text>
          </FadeInUp>

          <View accessibilityRole="radiogroup" accessibilityLabel="Dishes" style={{ gap: 8 }}>
            {dishes.map((d, i) => {
              const on = pick === d;
              return (
                <FadeInUp key={d} delay={i * 40} distance={6}>
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    onPress={() => {
                      haptic.tap();
                      setPick(d);
                    }}
                    style={[
                      {
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 12,
                        minHeight: 56,
                        paddingHorizontal: 14,
                        borderWidth: 2,
                        borderColor: palette.ink,
                        backgroundColor: on ? palette.mustard : color.surface.card,
                      },
                      on && hardShadow(4),
                    ]}
                  >
                    <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: palette.ink, alignItems: 'center', justifyContent: 'center' }}>
                      {on && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: palette.ink }} />}
                    </View>
                    <Text style={[type.heading, { flex: 1, color: color.text.primary }]}>{d}</Text>
                    {DISH_PHOTOS[d] && <DishImage cuisine={r.cuisine} dish={d} size={40} tilt={4} />}
                    {on && (
                      <SlapIn trigger={d} rotate={-6}>
                        <View style={{ backgroundColor: palette.red, borderWidth: 2, borderColor: palette.ink, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 }}>
                          <Text style={{ fontFamily: font.script, fontSize: 16, lineHeight: 22, color: palette.cream }}>Banger!</Text>
                        </View>
                      </SlapIn>
                    )}
                  </Pressable>
                </FadeInUp>
              );
            })}

            {adding ? (
              <View style={{ gap: 8 }}>
                <TextInput
                  value={draft}
                  onChangeText={setDraft}
                  autoFocus
                  placeholder="What did you get?"
                  placeholderTextColor={palette.grey}
                  accessibilityLabel="Dish name"
                  returnKeyType="done"
                  onSubmitEditing={addDish}
                  maxLength={60}
                  style={{ fontFamily: font.bold, fontSize: 20, color: color.text.primary, paddingVertical: 8, borderBottomWidth: 2, borderBottomColor: palette.ink }}
                />
                <Button title="Add dish" variant="secondary" onPress={addDish} disabled={!draft.trim()} icon="add" />
              </View>
            ) : (
              <Pressable onPress={() => setAdding(true)} accessibilityRole="button" style={{ minHeight: 48, justifyContent: 'center' }}>
                <Label color={color.text.accent}>+ Something else</Label>
              </Pressable>
            )}
          </View>

          <View style={{ gap: 8 }}>
            <Label>Why? · optional</Label>
            <TextInput
              value={why}
              onChangeText={setWhy}
              multiline
              maxLength={240}
              placeholder="What makes it the one to get?"
              placeholderTextColor={palette.grey}
              accessibilityLabel="Why it's the Banger"
              style={{ fontFamily: font.medium, fontSize: 15, color: color.text.primary, minHeight: 84, padding: 12, borderWidth: 2, borderColor: palette.ink, backgroundColor: color.surface.card, textAlignVertical: 'top' }}
            />
          </View>

          <View style={{ gap: 8 }}>
            <Label>Photo · optional</Label>
            {photo ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                <SlapIn trigger={photo} rotate={-4}>
                  <DishImage cuisine={r.cuisine} photo={photo} size={96} tilt={0} />
                </SlapIn>
                <View style={{ gap: 6 }}>
                  <Text style={[type.heading, { fontSize: 17, color: color.text.primary }]}>Looks good.</Text>
                  <Pressable onPress={addPhoto} accessibilityRole="button" hitSlop={8}>
                    <Label color={color.text.accent}>Change photo</Label>
                  </Pressable>
                  <Pressable onPress={() => setPhoto(undefined)} accessibilityRole="button" hitSlop={8}>
                    <Label color={color.text.muted}>Remove</Label>
                  </Pressable>
                </View>
              </View>
            ) : (
              <Pressable
                onPress={addPhoto}
                accessibilityRole="button"
                accessibilityLabel="Add a photo of it"
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderWidth: 2, borderStyle: 'dashed', borderColor: palette.ink, backgroundColor: color.surface.card, transform: [{ scale: pressed ? 0.98 : 1 }] })}
              >
                <View style={[{ width: 44, height: 44, borderRadius: 12, borderWidth: 2, borderColor: palette.ink, backgroundColor: palette.mustard, alignItems: 'center', justifyContent: 'center' }, hardShadow(3)]}>
                  <Ionicons name="camera" size={22} color={palette.ink} />
                </View>
                <View>
                  <Text style={[type.heading, { fontSize: 16, color: color.text.primary }]}>Add a photo of it</Text>
                  <Text style={[type.bodySmall, { color: color.text.muted }]}>Show everyone what to order</Text>
                </View>
              </Pressable>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={{ paddingHorizontal: grid.margin, paddingBottom: insets.bottom + 12, gap: 12 }}>
        <Rule weight={3} />
        <Button
          title={pick ? (inRateFlow ? 'That’s the Banger · next: compare' : 'That’s the Banger') : 'Pick one dish'}
          disabled={!pick}
          onPress={() => {
            if (!pick) return;
            haptic.win();
            const b = { ...(current ?? {}), dish: pick, why: why.trim() || undefined, photo, at: current?.at ?? Date.now() };
            setBanger(r.id, b);
            router.replace({ pathname: '/picked/[id]', params: { id: r.id, ...(from ? { from } : {}), ...(inRateFlow ? { next: compareHref() } : {}) } });
          }}
        />
        <Pressable onPress={next} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}>
          <Label>{inRateFlow ? 'Not sure yet · skip' : 'Cancel'}</Label>
        </Pressable>
      </View>
    </Page>
  );
}
