import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BoxField, DishOption } from '../../src/components/banger';
import { Button, Label, Page, TopBar } from '../../src/components/controls';
import { byId } from '../../src/data';
import { haptic } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, grid, palette, type } from '../../src/theme';

/** "What's the Banger here?": pick the one dish you'd tell a friend to get, and why. */
export default function PickBanger() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = byId(id);
  const { bangers, setBanger, rankBanger } = useStore();
  const insets = useSafeAreaInsets();
  const current = r ? bangers[r.id] : undefined;
  const custom = current && r && !r.dishes.includes(current.dish) ? current.dish : '';
  const [dish, setDish] = useState(current?.dish ?? '');
  const [other, setOther] = useState(custom);
  const [typingOther, setTypingOther] = useState(!!custom);
  const [why, setWhy] = useState(current?.why ?? '');

  if (!r) {
    return (
      <Page>
        <TopBar />
        <Text style={[type.heading, { padding: grid.margin }]}>We couldn't find that place.</Text>
      </Page>
    );
  }

  const rivals = Object.keys(bangers).filter((x) => x !== r.id && byId(x)?.cuisine === r.cuisine);
  const pick = (typingOther ? other : dish).trim();

  const save = () => {
    haptic.thunk();
    setBanger(r.id, pick, why.trim());
    if (rivals.length > 0) {
      router.replace(`/faceoff/${r.id}`);
    } else {
      rankBanger(r.cuisine, r.id, 0);
      router.replace({ pathname: '/ranking/[cuisine]', params: { cuisine: r.cuisine, just: r.id } });
    }
  };

  return (
    <Page>
      <TopBar back={r.name} right={rivals.length > 0 ? <Label>Step 1 of 2</Label> : undefined} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: grid.margin, paddingTop: 8, paddingBottom: insets.bottom + 24, gap: 10 }}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={[type.displayM, { color: color.text.primary }]} accessibilityRole="header">
            What’s the{'\n'}Banger here?
          </Text>
          <Text style={[type.body, { color: color.text.muted }]}>The one thing you’d tell a friend to get at {r.name}.</Text>
          <View style={{ gap: 10 }} accessibilityRole="radiogroup">
            {r.dishes.map((d) => (
              <DishOption
                key={d}
                dish={d}
                selected={!typingOther && dish === d}
                onPress={() => {
                  setTypingOther(false);
                  setDish(d);
                }}
              />
            ))}
            {typingOther ? (
              <DishOption dish={other.trim() || 'Something else'} selected onPress={() => {}} />
            ) : null}
          </View>
          {typingOther ? (
            <TextInput
              value={other}
              onChangeText={setOther}
              placeholder="Name the dish"
              placeholderTextColor={color.text.muted}
              autoFocus={!custom}
              accessibilityLabel="Another dish"
              style={[type.heading, { backgroundColor: palette.paper, borderWidth: 2, borderColor: palette.ink, padding: 12, color: palette.ink }, { outlineStyle: 'none' } as object]}
            />
          ) : (
            <Pressable onPress={() => setTypingOther(true)} hitSlop={8} accessibilityRole="button" style={{ alignSelf: 'flex-start' }}>
              <Label color={color.text.accent}>+ Something else</Label>
            </Pressable>
          )}
          <Label>Why? · optional</Label>
          <BoxField value={why} onChangeText={setWhy} placeholder="What makes it the one?" height={84} label="Why it's the Banger" />
          <Button title="That’s the Banger" disabled={!pick} onPress={save} style={{ marginTop: 4 }} />
          <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace(`/restaurant/${r.id}`))} hitSlop={8} accessibilityRole="button" style={{ alignSelf: 'flex-start' }}>
            <Label>Not sure yet · skip</Label>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </Page>
  );
}
