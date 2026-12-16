import { router } from 'expo-router';
import { Image, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Label, Page } from '../../src/components/controls';
import { CountUp, FadeInUp, Float, haptic, SlapIn } from '../../src/motion';
import { RESTAURANTS } from '../../src/data';
import { useStore } from '../../src/store';
import { color, grid, palette, type } from '../../src/theme';

/** You're in. Counts what you set up, then opens Bangers near you. No Banger needed to get here. */
export default function Done() {
  const { pickedStyles, bangers, finishOnboarding } = useStore();
  const picks = Object.keys(bangers).length;
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const big = Math.min(132, width * 0.3);
  const rows = [
    { n: pickedStyles.length, label: pickedStyles.length === 1 ? 'food style' : 'food styles' },
    { n: picks, label: `${picks === 1 ? 'Banger' : 'Bangers'} so far. Add yours from You.` },
    { n: RESTAURANTS.length, label: 'Chicago spots to try' },
  ];

  return (
    <Page bg={palette.red}>
      <View style={{ paddingHorizontal: grid.margin, paddingTop: 16 }}>
        <Label>Secret Menu</Label>
      </View>
      <View style={{ flex: 1, paddingHorizontal: grid.margin, justifyContent: 'center' }}>
        <FadeInUp>
          <Text style={[type.displayXL, { fontSize: big, lineHeight: big * 0.82, letterSpacing: -big * 0.07, color: palette.ink }]}>You're{'\n'}in.</Text>
        </FadeInUp>
        <SlapIn delay={500} rotate={-10} style={{ alignSelf: 'flex-end', marginTop: -big * 0.55 }}>
          <Float amplitude={4}>
            <Image source={require('../../assets/stickers/certified-critic.png')} style={{ width: 170, height: 170 }} accessibilityLabel="Certified Critic stamp" />
          </Float>
        </SlapIn>
        <View style={{ borderTopWidth: 3, borderTopColor: palette.ink, marginTop: 8, paddingTop: 12, gap: 8 }}>
          {rows.map((r, i) => (
            <FadeInUp key={r.label} delay={700 + i * 110} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 20 }}>
              <CountUp value={r.n} decimals={0} delay={800 + i * 110} style={[type.numeral, { color: palette.ink, width: 40 }]} />
              <Text style={[type.heading, { color: palette.ink, flex: 1 }]}>{r.label}</Text>
            </FadeInUp>
          ))}
        </View>
      </View>
      <FadeInUp delay={1100} style={{ paddingHorizontal: grid.margin, paddingBottom: insets.bottom + 20, gap: 14 }}>
        <Button
          title="Open Bangers near you"
          variant="sticker"
          onPress={() => {
            haptic.win();
            finishOnboarding();
            router.replace('/home');
          }}
        />
        <Label color={color.text.primary}>The best thing to order, everywhere</Label>
      </FadeInUp>
    </Page>
  );
}
