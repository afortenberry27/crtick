import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { BangerRow, HeavyRule } from '../../src/components/banger';
import { Label, Page } from '../../src/components/controls';
import { RESTAURANTS } from '../../src/data';
import { FadeInUp } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, grid, motion, type } from '../../src/theme';

/** Home · "Bangers near you": every nearby place, with your Banger there or a nudge to pick one. */
export default function Home() {
  const { bangers } = useStore();
  const places = [...RESTAURANTS].sort((a, b) => a.milesAway - b.milesAway);
  const mine = Object.keys(bangers).length;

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
