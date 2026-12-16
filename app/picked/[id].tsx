import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Label, Page } from '../../src/components/controls';
import { DishImage, Starburst } from '../../src/components/stickers';
import { rivalsOf } from '../../src/bangerRank';
import { byId, crowdBanger, DISH_PHOTOS, dishKind, totalVotes } from '../../src/data';
import { Float, SlapIn, Spin } from '../../src/motion';
import { useStore } from '../../src/store';
import { grid, palette, type } from '../../src/theme';

/** "Your Banger!": the pick lands, how it compares with the crowd, then rank it against the same dish elsewhere. */
export default function Picked() {
  const { id, from, next } = useLocalSearchParams<{ id: string; from?: string; next?: string }>();
  const r = byId(id);
  const { bangers } = useStore();
  const insets = useSafeAreaInsets();
  const mine = r ? bangers[r.id] : undefined;
  if (!r || !mine) return <Page bg={palette.red}>{null}</Page>;

  const crowd = crowdBanger(r, mine.dish);
  const total = totalVotes(r, mine.dish);
  const kind = dishKind(mine.dish);
  const rivals = rivalsOf(r.id, bangers).length;
  const after = next ?? (from === 'add' ? '/you' : `/restaurant/${r.id}`);
  const size = mine.dish.length > 14 ? 38 : 52;

  return (
    <Page bg={palette.red}>
      <View style={{ flex: 1, paddingHorizontal: grid.margin, paddingTop: 12, paddingBottom: insets.bottom + 16 }}>
        <Label color={palette.cream}>{r.name}</Label>
        <View style={{ alignItems: 'center', marginTop: 8 }}>
          <SlapIn rotate={-8}>
            <Starburst label={'Your\nBanger!'} size={190} fill="mustard" spin={(shape) => <Spin duration={18000}>{shape}</Spin>} />
          </SlapIn>
          <SlapIn delay={250} rotate={-4} style={{ marginTop: -30 }}>
            <Float amplitude={6}>
              <DishImage cuisine={r.cuisine} dish={mine.dish} photo={mine.photo} size={mine.photo || DISH_PHOTOS[mine.dish] ? 170 : 150} tilt={0} />
            </Float>
          </SlapIn>
        </View>
        <Text style={[type.displayM, { fontSize: size, lineHeight: size * 0.95, color: palette.ink, textAlign: 'center', marginTop: 12 }]}>{mine.dish}</Text>
        <Text style={[type.body, { fontFamily: type.heading.fontFamily, color: palette.ink, textAlign: 'center', marginTop: 6 }]}>
          {crowd.pct}% of {total} people say get {crowd.dish} here.{crowd.dish === mine.dish ? ' You agree with the crowd.' : ' You’re going against the crowd.'}
        </Text>
        <View style={{ flex: 1 }} />
        {rivals > 0 ? (
          <>
            <Button title={`Rank it vs other ${kind}`} variant="sticker" onPress={() => router.replace({ pathname: '/showdown/[id]', params: { id: r.id, next: after } })} />
            <Pressable onPress={() => router.replace(after as never)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
              <Label>{next ? 'Skip' : from === 'add' ? 'Skip, back to You' : `Skip, see ${r.name}`}</Label>
            </Pressable>
          </>
        ) : (
          <>
            <Button title={next ? 'Continue' : from === 'add' ? 'Back to You' : `See ${r.name}`} variant="sticker" onPress={() => router.replace(after as never)} />
            <Text style={[type.bodySmall, { color: palette.ink, marginTop: 10 }]}>No other {kind} spots yet, so nothing to rank it against.</Text>
          </>
        )}
      </View>
    </Page>
  );
}
