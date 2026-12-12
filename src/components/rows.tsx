import { router } from 'expo-router';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { byId, cuisineLabel, type Cuisine, type FeedItem, type Restaurant } from '../data';
import { haptic, useWiggle } from '../motion';
import { color, grid, palette, stroke, type } from '../theme';
import { Label, PressScale } from './controls';
import { FoodSticker } from './stickers';

export const placeLine = (r: Restaurant) => `${r.cuisineLabel ?? cuisineLabel(r.cuisine)} · ${r.neighborhood}`;

const open = (id: string) => {
  haptic.tap();
  router.push(`/restaurant/${id}`);
};

/** "List row": big rank numeral, name + subline, score. #1 and highlighted rows go red. */
export function ListRow({
  rank,
  restaurant,
  score,
  sub,
  red,
  rankLabel,
}: {
  rank?: number;
  restaurant: Restaurant;
  score: number;
  sub?: string;
  red?: boolean;
  rankLabel?: string;
}) {
  const accent = red ? color.text.accent : color.text.primary;
  return (
    <PressScale onPress={() => open(restaurant.id)} accessibilityLabel={`${rank ? `Number ${rank}, ` : ''}${restaurant.name}, ${score.toFixed(1)}`}>
      <View style={styles.listRow}>
        {rankLabel != null || rank != null ? (
          <Text style={[type.numeral, { width: 56, color: accent }]}>{rankLabel ?? String(rank).padStart(2, '0')}</Text>
        ) : null}
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[type.heading, { color: color.text.primary }]} numberOfLines={1}>
            {restaurant.name}
          </Text>
          <Text style={[type.bodySmall, { color: color.text.muted }]} numberOfLines={1}>
            {sub ?? placeLine(restaurant)}
          </Text>
        </View>
        <Text style={[type.numeral, { color: accent }]}>{score.toFixed(1)}</Text>
      </View>
    </PressScale>
  );
}

/** "Feed item": food sticker, who did what, name, their top criteria, big score. */
export function FeedRow({ item }: { item: FeedItem }) {
  const r = byId(item.restaurantId);
  if (!r) return null;
  const red = item.score >= 9;
  return (
    <PressScale onPress={() => open(r.id)} accessibilityLabel={`${item.who} ${item.verb} ${r.name}, ${item.score}`}>
      <View style={styles.feedRow}>
        <FoodSticker cuisine={r.cuisine} size={44} />
        <View style={{ flex: 1, gap: 3 }}>
          <Label color={color.text.muted} style={{ fontSize: 10 }}>
            {item.who} {item.verb} · {item.ago}
          </Label>
          <Text style={[type.heading, { color: color.text.primary }]} numberOfLines={1}>
            {r.name}
          </Text>
          <Text style={[type.bodySmall, { color: color.text.muted }]} numberOfLines={1}>
            {item.highlights.map(([k, v]) => `${k} ${v}`).join(' · ')}
          </Text>
        </View>
        <Text style={[type.numeral, { fontSize: 36, lineHeight: 38, color: red ? color.text.accent : color.text.primary }]}>
          {item.score.toFixed(1)}
        </Text>
      </View>
    </PressScale>
  );
}

const TILE_BG = {
  red: { bg: palette.red, fg: palette.ink, sub: palette.ink },
  ink: { bg: palette.ink, fg: palette.cream, sub: palette.cream },
  mustard: { bg: palette.mustard, fg: palette.ink, sub: palette.ink },
  pink: { bg: palette.pink, fg: palette.ink, sub: palette.ink },
  teal: { bg: palette.teal, fg: palette.cream, sub: palette.cream },
  stone: { bg: palette.stone, fg: palette.ink, sub: palette.ink },
} as const;

/** "Cuisine tile": colour block, place count, sticker that wiggles when you tap the tile. */
export function CuisineTile({
  cuisine,
  label,
  places,
  tile,
  onPress,
}: {
  cuisine: Cuisine;
  label: string;
  places: number;
  tile: keyof typeof TILE_BG;
  onPress: () => void;
}) {
  const [w, wiggle] = useWiggle();
  const c = TILE_BG[tile];
  return (
    <Pressable
      style={{ flex: 1 }}
      onPress={() => {
        haptic.tap();
        wiggle();
        setTimeout(onPress, 220);
      }}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${places} places`}
    >
      {({ pressed }) => (
        <View style={[styles.tile, { backgroundColor: c.bg, transform: [{ translateY: pressed ? 2 : 0 }] }]}>
          <Label color={c.sub} style={{ fontSize: 10 }}>
            {places} places
          </Label>
          <Animated.View
            style={{
              position: 'absolute',
              right: 6,
              top: 22,
              transform: [{ rotate: w.interpolate({ inputRange: [-1, 1], outputRange: ['-14deg', '14deg'] }) }],
            }}
          >
            <FoodSticker cuisine={cuisine} size={92} />
          </Animated.View>
          <Text style={[type.heading, { fontFamily: type.displayM.fontFamily, fontSize: 26, letterSpacing: -1, color: c.fg }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function RowRule() {
  return <View style={{ height: 1.5, backgroundColor: color.border.strong }} />;
}

const styles = StyleSheet.create({
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: grid.margin,
    backgroundColor: color.surface.canvas,
  },
  feedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: grid.margin,
    backgroundColor: color.surface.canvas,
  },
  tile: {
    height: 164,
    padding: 10,
    justifyContent: 'space-between',
    borderWidth: stroke.rule,
    borderColor: palette.ink,
    overflow: 'hidden',
  },
});

