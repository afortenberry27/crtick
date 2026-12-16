import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Label, Page, Rule, TopBar } from '../../src/components/controls';
import { DishImage } from '../../src/components/stickers';
import { byId, cuisineLabel } from '../../src/data';
import { haptic } from '../../src/motion';
import { type Banger, useStore } from '../../src/store';
import { color, font, grid, hardShadow, palette, type } from '../../src/theme';

const AGAIN: { key: NonNullable<Banger['again']>; label: string }[] = [
  { key: 'yes', label: 'Go back' },
  { key: 'maybe', label: 'Maybe' },
  { key: 'no', label: 'Once was enough' },
];

/** Your notes on a place, reached from My Bangers. */
export default function Notes() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = byId(id);
  const { bangers, setBanger } = useStore();
  const insets = useSafeAreaInsets();
  const b = r ? bangers[r.id] : undefined;
  const [notes, setNotes] = useState(b?.notes ?? '');
  const [again, setAgain] = useState<Banger['again']>(b?.again);

  if (!r || !b) {
    return (
      <Page>
        <TopBar back="Back" />
        <Text style={[type.heading, { padding: grid.margin }]}>No Banger here yet.</Text>
      </Page>
    );
  }

  const date = new Date(b.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

  return (
    <Page>
      <TopBar back="Back" right={<Label>Your notes</Label>} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: grid.margin, paddingBottom: 24, gap: 14 }} keyboardShouldPersistTaps="handled">
          <View style={{ gap: 4 }}>
            <Label color={color.text.accent}>
              {r.cuisineLabel ?? cuisineLabel(r.cuisine)} · {r.neighborhood} · {date}
            </Label>
            <Text style={[type.displayM, { color: color.text.primary }]}>{r.name}</Text>
          </View>

          <View style={[{ flexDirection: 'row', gap: 12, alignItems: 'center', borderWidth: 2, borderColor: palette.ink, backgroundColor: palette.mustard, padding: 12 }, hardShadow(4)]}>
            <DishImage cuisine={r.cuisine} dish={b.dish} photo={b.photo} size={56} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: font.script, fontSize: 18, lineHeight: 24, color: palette.red }}>Your Banger</Text>
              <Text style={[type.heading, { color: color.text.primary }]}>{b.dish}</Text>
              {b.why ? <Text style={[type.bodySmall, { color: color.text.primary }]}>“{b.why}”</Text> : null}
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <Label>Your notes</Label>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              multiline
              maxLength={1000}
              placeholder="Who you went with, what else you had, what to try next time."
              placeholderTextColor={palette.grey}
              accessibilityLabel="Your notes"
              style={{ fontFamily: font.medium, fontSize: 15, color: color.text.primary, minHeight: 120, padding: 12, borderWidth: 2, borderColor: palette.ink, backgroundColor: color.surface.card, textAlignVertical: 'top' }}
            />
          </View>

          <View style={{ gap: 8 }}>
            <Label>Would you go back?</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} accessibilityRole="radiogroup">
              {AGAIN.map((a) => {
                const on = again === a.key;
                return (
                  <Pressable
                    key={a.key}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    onPress={() => {
                      haptic.tap();
                      setAgain(on ? undefined : a.key);
                    }}
                    style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderWidth: 2, borderColor: palette.ink, borderRadius: 999, backgroundColor: on ? palette.red : color.surface.card }}
                  >
                    <Text style={{ fontFamily: font.script, fontSize: 16, lineHeight: 22, color: on ? palette.cream : palette.ink }}>{a.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={{ paddingHorizontal: grid.margin, paddingBottom: insets.bottom + 12, gap: 8 }}>
        <Rule weight={3} />
        <Button
          title="Save notes"
          onPress={() => {
            haptic.win();
            setBanger(r.id, { ...b, notes: notes.trim() || undefined, again });
            router.back();
          }}
        />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Pressable onPress={() => router.push(`/banger/${r.id}`)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
            <Label>Change the Banger</Label>
          </Pressable>
          <Pressable onPress={() => router.push(`/restaurant/${r.id}`)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
            <Label>See {r.name}</Label>
          </Pressable>
        </View>
      </View>
    </Page>
  );
}
