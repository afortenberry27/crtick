import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { BangerRow, HeavyRule } from '../../src/components/banger';
import { Button, Label, Page } from '../../src/components/controls';
import { byId, dishWord, RESTAURANTS } from '../../src/data';
import { FadeInUp } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, grid, motion, type } from '../../src/theme';

/** Home · "Bangers near you": every nearby place, with your Banger there or a nudge to pick one. */
export default function Home() {
  const { bangers } = useStore();
  const places = [...RESTAURANTS].sort((a, b) => a.milesAway - b.milesAway);
  const mine = Object.keys(bangers).length;
  // Face off your newest Banger that has a rival of the same food style.
  const newestFirst = Object.entries(bangers).sort(([, a], [, b]) => b.at - a.at);
  const contender = newestFirst
    .map(([id]) => byId(id))
    .find((r) => r && newestFirst.some(([other]) => other !== r.id && byId(other)?.cuisine === r.cuisine));

  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingHorizontal: grid.margin, paddingTop: 16, paddingBottom: 24 }}>
        <View style={{ gap: 10 }}>
          <Label color={color.text.muted}>Secret Menu</Label>
          <Text style={[type.displayM, { color: color.text.primary }]} accessibilityRole="header">
            Bangers{'\n'}near you
          </Text>
          <Text style={[type.body, { color: color.text.muted }]}>
            The one thing to get at every spot. Tap a place, then tell us what’s the “Banger”.
          </Text>
          {mine > 0 ? (
            <Pressable onPress={() => router.push('/bangers')} hitSlop={8} accessibilityRole="link" style={{ alignSelf: 'flex-start' }}>
              <Label color={color.text.accent}>My Bangers ({mine}) · your notes →</Label>
            </Pressable>
          ) : null}
          {contender ? (
            <Button
              title={`Face off: ${dishWord(contender.cuisine)}`}
              variant="sticker"
              onPress={() => router.push(`/faceoff/${contender.id}`)}
              style={{ marginTop: 4, marginRight: 4, marginBottom: 8 }}
            />
          ) : null}
          <HeavyRule />
        </View>
        {places.map((r, i) => (
          <FadeInUp key={r.id} delay={i * motion.stagger}>
            <BangerRow
              restaurant={r}
              label={`${r.name} · ${r.milesAway} mi`}
              banger={bangers[r.id]}
              pill="Your Banger"
              onPress={() => router.push(`/restaurant/${r.id}`)}
            />
          </FadeInUp>
        ))}
      </ScrollView>
    </Page>
  );
}
