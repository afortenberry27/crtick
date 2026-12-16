import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { BangerPill, Chip } from '../../src/components/bangerRow';
import { Button, Label, Page, Rule } from '../../src/components/controls';
import { RowRule } from '../../src/components/rows';
import { DishImage, FoodSticker } from '../../src/components/stickers';
import { byId, styleOf } from '../../src/data';
import { CountUp, FadeInUp, haptic } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, font, grid, hardShadow, motion, palette, type } from '../../src/theme';

/** You: your profile, "+ Add a Banger", your Bangers (tap one for your notes) and your food styles. */
export default function You() {
  const { bangers, pickedStyles, email, resetAll } = useStore();
  const [confirmReset, setConfirmReset] = useState(false);
  const mine = Object.entries(bangers)
    .map(([id, b]) => ({ r: byId(id), b }))
    .filter((x): x is { r: NonNullable<typeof x.r>; b: typeof x.b } => x.r != null)
    .sort((a, b) => b.b.at - a.b.at);
  const raw = (email?.split('@')[0] || 'you').replace(/[._]/g, ' ');
  const name = raw[0].toUpperCase() + raw.slice(1);
  const withNotes = mine.filter((x) => x.b.notes).length;

  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={{ paddingHorizontal: grid.margin, paddingTop: 14, gap: 12 }}>
          <Label color={color.text.muted}>Secret Menu</Label>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={[{ width: 64, height: 64, borderRadius: 32, backgroundColor: palette.mustard, borderWidth: 2, borderColor: palette.ink, alignItems: 'center', justifyContent: 'center' }, hardShadow(3)]}>
              <Text style={[type.numeral, { fontSize: 30, color: palette.ink }]}>{name[0]}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[type.displayM, { fontSize: 38, lineHeight: 38, color: color.text.primary }]} numberOfLines={1}>
                {name}
              </Text>
              <Label color={color.text.muted}>Chicago{email ? ` · ${email}` : ''}</Label>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: grid.gutter }}>
            {[
              [mine.length, mine.length === 1 ? 'Banger' : 'Bangers', palette.red, palette.cream],
              [pickedStyles.length, 'food styles', palette.ink, palette.cream],
              [withNotes, 'with notes', palette.mustard, palette.ink],
            ].map(([n, l, bg, fg], i) => (
              <View key={String(l)} style={{ flex: 1, backgroundColor: String(bg), padding: 10, height: 84, justifyContent: 'space-between' }}>
                <CountUp value={Number(n)} decimals={0} delay={120 + i * 80} style={[type.numeral, { fontSize: 32, color: String(fg) }]} />
                <Label color={String(fg)} style={{ fontSize: 10 }}>
                  {String(l)}
                </Label>
              </View>
            ))}
          </View>
          <Button title="+ Add a Banger" variant="sticker" icon="arrow-forward" onPress={() => router.push('/add')} />
        </View>

        <View style={{ paddingHorizontal: grid.margin, marginTop: 24 }}>
          <Label>My Bangers</Label>
          <Rule weight={3} style={{ marginTop: 6 }} />
        </View>
        {mine.length === 0 ? (
          <View style={{ margin: grid.margin, padding: 16, borderWidth: 2, borderStyle: 'dashed', borderColor: palette.ink, alignItems: 'center', gap: 6 }}>
            <FoodSticker cuisine="vietnamese" size={64} />
            <Text style={[type.heading, { color: color.text.primary }]}>No Bangers yet.</Text>
            <Text style={[type.bodySmall, { color: color.text.muted, textAlign: 'center' }]}>Ate somewhere good? Add the one thing you’d tell a friend to get.</Text>
          </View>
        ) : (
          mine.map(({ r, b }, i) => (
            <FadeInUp key={r.id} delay={Math.min(i, 8) * motion.stagger}>
              <Pressable
                onPress={() => {
                  haptic.tap();
                  router.push(`/notes/${r.id}`);
                }}
                accessibilityRole="button"
                accessibilityLabel={`${r.name}, your Banger: ${b.dish}`}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: grid.margin, paddingVertical: 12, transform: [{ scale: pressed ? 0.98 : 1 }] })}
              >
                <DishImage cuisine={r.cuisine} dish={b.dish} photo={b.photo} size={56} />
                <View style={{ flex: 1, gap: 3 }}>
                  <Label color={color.text.muted}>{r.name}</Label>
                  <Text style={[type.heading, { color: color.text.primary }]}>{b.dish}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <BangerPill text="My Banger" hot />
                    <Text style={[type.bodySmall, { fontFamily: font.bold, color: color.text.accent }]}>{b.notes || b.why ? 'Your notes →' : 'Add notes →'}</Text>
                  </View>
                </View>
              </Pressable>
              <View style={{ paddingHorizontal: grid.margin }}>
                <RowRule />
              </View>
            </FadeInUp>
          ))
        )}

        <View style={{ paddingHorizontal: grid.margin, marginTop: 24, gap: 8 }}>
          <Label>Your food styles</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {pickedStyles.map((c) => (
              <Chip key={c} label={styleOf(c).label} onPress={() => router.push(`/style/${c}`)} />
            ))}
            <Chip label="+ Edit" onPress={() => router.navigate('/styles')} />
          </View>
        </View>

        <View style={{ paddingHorizontal: grid.margin, marginTop: 28, gap: 4 }}>
          <Pressable
            onPress={() => {
              if (!confirmReset) {
                haptic.tap();
                setConfirmReset(true);
                return;
              }
              resetAll();
              router.replace('/');
            }}
            accessibilityRole="button"
            style={{ minHeight: 44, justifyContent: 'center' }}
          >
            <Label color={confirmReset ? color.text.accent : color.text.muted}>{confirmReset ? 'Tap again to erase everything on this device' : 'Start over'}</Label>
          </Pressable>
          {confirmReset && (
            <Pressable onPress={() => setConfirmReset(false)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
              <Label>Keep my data</Label>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </Page>
  );
}
