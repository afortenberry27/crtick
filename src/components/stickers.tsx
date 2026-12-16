// Sticker layer: food illustrations, tier pills, starbursts, the No.1 stamp. At most 2 tilted stickers per screen.
import { Image, type ImageStyle, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { type Cuisine, DISH_PHOTOS, type Tier } from '../data';
import { color, font, hardShadow, palette, stroke } from '../theme';

const FOOD = {
  italian: require('../../assets/food/italian.png'),
  ramen: require('../../assets/food/ramen.png'),
  mexican: require('../../assets/food/mexican.png'),
  bakery: require('../../assets/food/bakery.png'),
  burgers: require('../../assets/food/burgers.png'),
  sushi: require('../../assets/food/sushi.png'),
  indian: require('../../assets/food/indian.png'),
  chinese: require('../../assets/food/chinese.png'),
  vietnamese: require('../../assets/food/vietnamese.png'),
} satisfies Record<Cuisine, number>;

export function FoodSticker({ cuisine, size = 48, style }: { cuisine: Cuisine; size?: number; style?: StyleProp<ImageStyle> }) {
  return (
    <Image
      source={FOOD[cuisine]}
      style={[{ width: size, height: size }, style]}
      resizeMode="contain"
      accessibilityIgnoresInvertColors
      accessible={false}
    />
  );
}

const TIER_STYLE: Record<Tier, { bg: string; fg: string }> = {
  Banger: { bg: palette.red, fg: palette.cream },
  Solid: { bg: palette.mustard, fg: palette.ink },
  Mid: { bg: palette.stone, fg: palette.ink },
  Flop: { bg: palette.pink, fg: palette.ink },
};

/** "Sticker/Score tier": Shrikhand on a pill, ink outline, hard shadow. */
export function TierSticker({ tier, size = 'md', style }: { tier: Tier; size?: 'sm' | 'md'; style?: StyleProp<ViewStyle> }) {
  const s = TIER_STYLE[tier];
  const fs = size === 'sm' ? 18 : 24;
  return (
    <View style={[{ alignSelf: 'flex-start' }, style]} accessibilityLabel={`${tier} tier`}>
      <View style={[styles.pill, styles.pillShadow]} />
      <View style={[styles.pill, { backgroundColor: s.bg, paddingHorizontal: fs * 0.75, paddingVertical: fs * 0.2 }]}>
        <Text style={{ fontFamily: font.script, fontSize: fs, lineHeight: fs * 1.25, color: s.fg }}>{tier}!</Text>
      </View>
    </View>
  );
}

function starPoints(cx: number, cy: number, outer: number, inner: number, points: number) {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI * i) / points - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
}

/** "Sticker/Starburst": spiky badge with a hard shadow and a Shrikhand label. */
export function Starburst({
  label,
  size = 104,
  fill = 'pink',
  spin,
  style,
}: {
  label: string;
  size?: number;
  fill?: 'pink' | 'mustard' | 'red';
  /** Optional wrapper around the shape only, so the label stays upright while the burst turns. */
  spin?: (shape: React.ReactNode) => React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const bg = palette[fill];
  const fg = fill === 'red' ? palette.cream : palette.ink;
  const r = size / 2 - 5;
  const shape = (
    <Svg width={size} height={size}>
      <Polygon points={starPoints(size / 2 + 3, size / 2 + 3, r, r * 0.78, 18)} fill={palette.ink} />
      <Polygon
        points={starPoints(size / 2, size / 2, r, r * 0.78, 18)}
        fill={bg}
        stroke={palette.ink}
        strokeWidth={stroke.rule}
        strokeLinejoin="round"
      />
    </Svg>
  );
  return (
    <View style={[{ width: size, height: size }, style]} accessibilityLabel={label.replace('\n', ' ')}>
      {spin ? spin(shape) : shape}
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ fontFamily: font.script, fontSize: size * 0.17, lineHeight: size * 0.2, color: fg, textAlign: 'center', transform: [{ rotate: '-10deg' }] }}>
          {label}
        </Text>
      </View>
    </View>
  );
}

/** "Sticker/Stamp": the Certified No.1 seal. */
export function Stamp({ size = 110, style }: { size?: number; style?: StyleProp<ImageStyle> }) {
  return (
    <Image
      source={require('../../assets/stickers/stamp.png')}
      style={[{ width: size, height: size }, style]}
      accessibilityLabel="Certified No.1"
    />
  );
}

/** Small pink "Edited" pill, Bungee type. */
export function EditedPill() {
  return (
    <View style={{ backgroundColor: palette.pink, borderWidth: 2, borderColor: palette.ink, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
      <Text style={{ fontFamily: font.badge, fontSize: 10, letterSpacing: 0.6, color: palette.ink }}>EDITED</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    borderRadius: 999,
    borderWidth: stroke.sticker,
    borderColor: color.border.strong,
  },
  pillShadow: {
    ...StyleSheet.absoluteFill,
    backgroundColor: palette.ink,
    transform: [{ translateX: 3 }, { translateY: 3 }],
  },
});

/**
 * The picture for a dish: your own photo if you added one, else a sample dish photo, else the food sticker.
 * Photos sit in an ink-bordered, slightly tilted frame with a hard shadow, so they read like stickers too.
 */
export function DishImage({
  cuisine,
  dish,
  photo,
  size = 56,
  tilt = -3,
  style,
}: {
  cuisine: Cuisine;
  dish?: string;
  photo?: string;
  size?: number;
  tilt?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const src = photo ? { uri: photo } : dish ? DISH_PHOTOS[dish] : undefined;
  if (!src) return <FoodSticker cuisine={cuisine} size={size} style={style as StyleProp<ImageStyle>} />;
  const r = Math.max(8, Math.round(size * 0.18));
  return (
    <View
      style={[
        { width: size, height: size, transform: [{ rotate: `${tilt}deg` }] },
        { borderRadius: r, borderWidth: 2, borderColor: palette.ink, backgroundColor: palette.cream, overflow: 'hidden' },
        hardShadow(size > 90 ? 5 : 3),
        style,
      ]}
    >
      <Image source={src} style={{ width: '100%', height: '100%' }} resizeMode="cover" accessibilityIgnoresInvertColors accessibilityLabel={dish ?? 'Dish photo'} />
    </View>
  );
}
