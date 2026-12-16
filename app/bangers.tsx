import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { BangerRow, HeavyRule } from '../src/components/banger';
import { Button, Page, TopBar } from '../src/components/controls';
import { byId } from '../src/data';
import { FadeInUp } from '../src/motion';
import { useStore } from '../src/store';
import { color, grid, motion, type } from '../src/theme';

/** "My Bangers": the one thing you'd get at each place, newest first. Tap one for your notes. */
export default function MyBangers() {
  const { bangers } = useStore();
  const mine = Object.entries(bangers)
    .sort(([, a], [, b]) => b.at - a.at)
    .map(([id, banger]) => ({ r: byId(id), banger }))
    .filter((x) => x.r != null);

  return (
    <Page>
      <TopBar back="Home" onBack={() => (router.canGoBack() ? router.back() : router.replace('/feed'))} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: grid.margin, paddingTop: 8, paddingBottom: 24 }}>
        <View style={{ gap: 6 }}>
          <Text style={[type.displayM, { color: color.text.primary }]} accessibilityRole="header">
            My{'\n'}Bangers
          </Text>
          <Text style={[type.body, { color: color.text.muted }]}>The one thing you’d get at each place. Tap one for your notes.</Text>
          <HeavyRule />
        </View>
        {mine.length === 0 ? (
          <View style={{ gap: 16, paddingTop: 16 }}>
            <Text style={[type.body, { color: color.text.primary }]}>No Bangers yet. Pick a place on Home and tell us the one thing to get there.</Text>
            <Button title="Find a place" onPress={() => router.replace('/feed')} />
          </View>
        ) : (
          mine.map(({ r, banger }, i) => (
            <FadeInUp key={r!.id} delay={i * motion.stagger}>
              <BangerRow restaurant={r!} label={r!.name} banger={banger} pill="My Banger" onPress={() => router.push(`/notes/${r!.id}`)} />
            </FadeInUp>
          ))
        )}
      </ScrollView>
    </Page>
  );
}
