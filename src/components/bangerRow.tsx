import { router } from 'expo-router';
import { useRef } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import { crowdBanger, type Restaurant } from '../data';
import { haptic, native, prefersReducedMotion } from '../motion';
import { useStore } from '../store';
import { color, font, grid, palette, type } from '../theme';
import { Label } from './controls';
import { RowRule } from './rows';
import { DishImage } from './stickers';

/** Small Shrikhand pill: "Banger", "Your Banger", "My Banger". */
export function BangerPill({ text = 'Banger', hot }: { text?: string; hot?: boolean }) {
  return (
    <View style={{ backgroundColor: hot ? palette.red : palette.mustard, borderWidth: 2, borderColor: palette.ink, borderRadius: 999, paddingHorizontal: 9, transform: [{ rotate: '-4deg' }] }}>
      <Text style={{ fontFamily: font.script, fontSize: 13, lineHeight: 19, color: hot ? palette.cream : palette.ink }}>{text}</Text>
    </View>
  );
}

/**
 * A place in "Bangers near you": the crowd's Banger with its photo or sticker, the share who say get it,
 * and your own pick when it differs. The picture tilts and pops when you press the row.
 */
export function BangerRow({ r, rank, onPress }: { r: Restaurant; rank?: number; onPress?: () => void }) {
  const { bangers } = useStore();
  const mine = bangers[r.id];
  const crowd = crowdBanger(r, mine?.dish);
  const tilt = useRef(new Animated.Value(0)).current;
  const to = (v: number) => {
    if (prefersReducedMotion()) return;
    Animated.spring(tilt, { toValue: v, friction: 4, tension: 260, useNativeDriver: native }).start();
  };
  return (
    <View>
      <Pressable
        onPressIn={() => to(1)}
        onPressOut={() => to(0)}
        onPress={() => {
          haptic.tap();
          if (onPress) onPress();
          else router.push(`/restaurant/${r.id}`);
        }}
        accessibilityRole="button"
        accessibilityLabel={`${r.name}. The Banger: ${crowd.dish}, ${crowd.pct}% say get it${mine ? `. Your Banger: ${mine.dish}` : ''}`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: grid.margin, paddingVertical: 12, backgroundColor: color.surface.canvas }}
      >
        {rank != null && (
          <Text style={[type.numeral, { fontSize: 24, width: 32, color: rank === 1 ? color.text.accent : color.text.primary }]}>{String(rank).padStart(2, '0')}</Text>
        )}
        <Animated.View
          style={{
            transform: [
              { rotate: tilt.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-10deg'] }) },
              { scale: tilt.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) },
            ],
          }}
        >
          <DishImage cuisine={r.cuisine} dish={crowd.dish} photo={mine?.dish === crowd.dish ? mine.photo : undefined} size={60} />
        </Animated.View>
        <View style={{ flex: 1, gap: 3 }}>
          <Label color={color.text.muted}>
            {r.name} · {r.milesAway.toFixed(1)} mi
          </Label>
          <Text style={[type.heading, { color: color.text.primary }]} numberOfLines={2}>
            {crowd.dish}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <BangerPill hot={crowd.pct >= 60} />
            <Text style={[type.bodySmall, { fontFamily: font.bold, color: color.text.primary }]}>{crowd.pct}% say get it</Text>
            {mine && <Text style={[type.bodySmall, { fontFamily: font.bold, color: color.text.accent }]}>You: {mine.dish}</Text>}
          </View>
        </View>
      </Pressable>
      <View style={{ paddingHorizontal: grid.margin }}>
        <RowRule />
      </View>
    </View>
  );
}

/** Filter chip: outline pill, ink when on. */
export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityState={{ selected: !!on }}
      style={{ borderWidth: 2, borderColor: palette.ink, borderRadius: 999, paddingHorizontal: 12, minHeight: 34, justifyContent: 'center', backgroundColor: on ? palette.ink : 'transparent' }}
    >
      <Label color={on ? palette.cream : palette.ink}>{label}</Label>
    </Pressable>
  );
}
