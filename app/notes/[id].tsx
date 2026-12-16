import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BoxField, GoBackChip, Shadowed } from '../../src/components/banger';
import { Button, Label, Page, TopBar } from '../../src/components/controls';
import { FoodSticker } from '../../src/components/stickers';
import { byId, cuisineLabel, GO_BACK_LABEL, type GoBack } from '../../src/data';
import { haptic } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, font, grid, palette, type } from '../../src/theme';

const day = (t: number) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/** "Your notes": private notes on a place, plus whether you'd go back. */
export default function Notes() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = byId(id);
  const { bangers, notes, saveNotes } = useStore();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState(notes[id]?.text ?? '');
  const [goBack, setGoBack] = useState<GoBack | null>(notes[id]?.goBack ?? null);

  if (!r) {
    return (
      <Page>
        <TopBar />
        <Text style={[type.heading, { padding: grid.margin }]}>We couldn't find that place.</Text>
      </Page>
    );
  }
  const banger = bangers[r.id];
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/bangers'));

  return (
    <Page>
      <TopBar back="My Bangers" onBack={leave} right={<Label>Your notes</Label>} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: grid.margin, paddingTop: 8, paddingBottom: insets.bottom + 24, gap: 14 }}
          keyboardShouldPersistTaps="handled"
        >
          <Label color={color.text.accent}>
            {r.cuisineLabel ?? cuisineLabel(r.cuisine)} · {r.neighborhood}
            {banger ? ` · ${day(banger.at)}` : ''}
          </Label>
          <Text style={[type.displayM, { fontSize: 40, lineHeight: 37, letterSpacing: -1.6, color: color.text.primary }]} accessibilityRole="header">
            {r.name}
          </Text>
          {banger ? (
            <Shadowed>
              <View style={{ backgroundColor: palette.mustard, borderWidth: 2, borderColor: palette.ink, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <FoodSticker cuisine={r.cuisine} size={52} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontFamily: font.script, fontSize: 18, lineHeight: 24, color: palette.red }}>Your Banger</Text>
                  <Text style={[type.heading, { color: palette.ink }]}>{banger.dish}</Text>
                  {banger.why ? <Text style={[type.bodySmall, { color: palette.ink }]}>“{banger.why}”</Text> : null}
                </View>
              </View>
            </Shadowed>
          ) : null}
          <Label>Your notes</Label>
          <BoxField value={text} onChangeText={setText} placeholder="Who you went with, what to try next time…" height={120} label="Your notes" />
          <Label>Would you go back?</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} accessibilityRole="radiogroup">
            {(Object.keys(GO_BACK_LABEL) as GoBack[]).map((k) => (
              <GoBackChip key={k} label={GO_BACK_LABEL[k]} on={goBack === k} onPress={() => setGoBack(goBack === k ? null : k)} />
            ))}
          </View>
          <Button
            title="Save notes"
            onPress={() => {
              haptic.thunk();
              saveNotes(r.id, text.trim(), goBack);
              leave();
            }}
          />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Pressable onPress={() => router.push(`/banger/${r.id}`)} hitSlop={10} accessibilityRole="button">
              <Label>{banger ? 'Change the Banger' : 'Pick the Banger'}</Label>
            </Pressable>
            <Pressable onPress={() => router.push(`/restaurant/${r.id}`)} hitSlop={10} accessibilityRole="button">
              <Label>See {r.name}</Label>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Page>
  );
}
