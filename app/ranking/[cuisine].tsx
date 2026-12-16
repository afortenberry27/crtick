import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { HeavyRule, RankRow } from '../../src/components/banger';
import { Button, Label, Page, TopBar } from '../../src/components/controls';
import { byId, type Cuisine, dishWord } from '../../src/data';
import { FadeInUp } from '../../src/motion';
import { useStore } from '../../src/store';
import { color, grid, motion, type } from '../../src/theme';

/** Your same-dish Banger ranking, e.g. "#1 of 2 ramen", one per spot. */
export default function Ranking() {
  const { cuisine, just } = useLocalSearchParams<{ cuisine: Cuisine; just?: string }>();
  const { bangers, bangerRanks } = useStore();
  const word = dishWord(cuisine);
  const ids = (bangerRanks[cuisine] ?? []).filter((x) => bangers[x] && byId(x));
  const at = just ? ids.indexOf(just) : -1;
  const Word = word.charAt(0).toUpperCase() + word.slice(1);

  return (
    <Page>
      <TopBar back={null} right={<Label>{Word} Bangers</Label>} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: grid.margin, paddingTop: 8, paddingBottom: 24, gap: 4 }}>
        <Text style={[type.displayM, { color: color.text.primary }]} accessibilityRole="header">
          {at >= 0 ? `#${at + 1} of ${ids.length}` : 'Your'}
          {'\n'}
          <Text style={{ color: color.text.accent }}>{word}</Text>
        </Text>
        <Text style={[type.body, { color: color.text.muted }]}>Your ranking of the best {word} around, one per spot.</Text>
        <HeavyRule />
        {ids.map((x, i) => (
          <FadeInUp key={x} delay={i * motion.stagger} distance={6}>
            <RankRow rank={i + 1} dish={bangers[x].dish} place={`${byId(x)!.name}${x === just ? ' · just ranked' : ''}`} top={i === 0} />
          </FadeInUp>
        ))}
        <View style={{ height: 4 }} />
        <Button title="Continue" onPress={() => router.replace(just ? `/restaurant/${just}` : '/feed')} />
      </ScrollView>
    </Page>
  );
}
