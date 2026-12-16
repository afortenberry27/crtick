// Components from the Figma page "2 · Components" used by the Secret Menu · the Banger flow:
// Banger pill, Banger row, Banger card, Dish option, Head-to-head card, Rank row, Go back chip.
import { type ReactNode } from 'react';
import { Pressable, type StyleProp, StyleSheet, Text, TextInput, View, type ViewStyle } from 'react-native';
import { type Banger, type Cuisine, cuisineLabel, type Restaurant } from '../data';
import { haptic } from '../motion';
import { color, font, palette, type } from '../theme';
import { Button, Label, PressScale } from './controls';
import { FoodSticker } from './stickers';

/** Ink block offset under its child: the "Sticker/Hard shadow" effect (4,4) or "small" (2,2). */
export function Shadowed({
  offset = 4,
  radius = 0,
  style,
  children,
}: {
  offset?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  return (
    <View style={style}>
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: palette.ink, borderRadius: radius, transform: [{ translateX: offset }, { translateY: offset }] },
        ]}
      />
      {children}
    </View>
  );
}

/** "Banger pill": red Shrikhand pill. "Banger!" on a picked dish, "Your Banger" on Home, "My Banger" in My Bangers. */
export function BangerPill({ label, style }: { label: string; style?: StyleProp<ViewStyle> }) {
  return (
    <Shadowed offset={2} radius={999} style={[{ alignSelf: 'flex-start' }, style]}>
      <View style={styles.pill}>
        <Text style={styles.pillText}>{label}</Text>
      </View>
    </Shadowed>
  );
}

/**
 * "Banger row": food sticker, a label line, then either your Banger with its pill or the place line and
 * "Vote for the Banger →".
 */
export function BangerRow({
  restaurant: r,
  label,
  banger,
  pill,
  onPress,
}: {
  restaurant: Restaurant;
  label: string;
  banger?: Banger;
  pill: string;
  onPress: () => void;
}) {
  return (
    <PressScale
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      accessibilityLabel={banger ? `${r.name}, ${pill}: ${banger.dish}` : `${r.name}, vote for the Banger`}
    >
      <View style={styles.row}>
        <FoodSticker cuisine={r.cuisine} size={48} />
        <View style={{ flex: 1, gap: 2 }}>
          <Label color={color.text.muted} style={{ includeFontPadding: false }}>
            {label}
          </Label>
          {banger ? (
            <>
              <Text style={[type.heading, { color: color.text.primary }]} numberOfLines={1}>
                {banger.dish}
              </Text>
              <BangerPill label={pill} style={{ marginTop: 2 }} />
            </>
          ) : (
            <>
              <Text style={[type.bodySmall, { color: color.text.muted }]} numberOfLines={1}>
                {r.cuisineLabel ?? cuisineLabel(r.cuisine)} · {r.neighborhood}
              </Text>
              <Label color={color.text.accent}>Vote for the Banger →</Label>
            </>
          )}
        </View>
      </View>
    </PressScale>
  );
}

/**
 * "Banger card" on a place page. Empty asks you to vote; Picked shows your dish, why, and your
 * same-dish standing with a way into the face-off.
 */
export function BangerCard({
  placeName,
  banger,
  standing,
  onVote,
  onChange,
  onFaceOff,
}: {
  placeName: string;
  banger?: Banger;
  /** e.g. "#1 of 2 ramen". */
  standing?: string;
  onVote: () => void;
  onChange: () => void;
  onFaceOff?: () => void;
}) {
  if (!banger) {
    return (
      <Shadowed>
        <View style={[styles.card, { backgroundColor: palette.paper }]}>
          <Text style={styles.cardTitle}>The Banger</Text>
          <Text style={[type.body, { color: color.text.muted }]}>The one thing to get at {placeName}. Had something great here?</Text>
          <Button title="Vote for the Banger" variant="sticker" onPress={onVote} style={{ marginTop: 6, marginRight: 4, marginBottom: 4 }} />
        </View>
      </Shadowed>
    );
  }
  return (
    <Shadowed>
      <View style={[styles.card, { backgroundColor: palette.mustard }]}>
        <View style={styles.between}>
          <Text style={styles.cardTitle}>The Banger</Text>
          <Pressable onPress={onChange} hitSlop={12} accessibilityRole="button" accessibilityLabel="Change the Banger">
            <Label>Change</Label>
          </Pressable>
        </View>
        <Text style={[type.displayM, { fontSize: 36, lineHeight: 36, letterSpacing: -1.44, color: palette.ink }]}>{banger.dish}</Text>
        {banger.why ? <Text style={[type.body, { color: palette.ink }]}>“{banger.why}”</Text> : null}
        {standing ? (
          <View style={styles.between}>
            <Label>{standing}</Label>
            {onFaceOff ? (
              <Pressable onPress={onFaceOff} hitSlop={12} accessibilityRole="button">
                <Label color={color.text.accent}>Face off →</Label>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>
    </Shadowed>
  );
}

/** "Dish option": one dish in "What's the Banger here?". Selected = mustard, hard shadow, Banger! pill. */
export function DishOption({ dish, selected, onPress }: { dish: string; selected: boolean; onPress: () => void }) {
  const face = (
    <View style={[styles.option, { backgroundColor: selected ? palette.mustard : palette.paper }]}>
      <View style={styles.radio}>{selected ? <View style={styles.radioDot} /> : null}</View>
      <Text style={[type.heading, { flex: 1, color: palette.ink }]}>{dish}</Text>
      {selected ? <BangerPill label="Banger!" style={{ transform: [{ rotate: '-6deg' }] }} /> : null}
    </View>
  );
  return (
    <Pressable
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={dish}
    >
      {selected ? <Shadowed>{face}</Shadowed> : face}
    </Pressable>
  );
}

/** "Head-to-head card": a place's Banger in "Which Banger wins?". Yours is mustard, theirs is pink. */
export function HeadToHeadCard({
  place,
  dish,
  cuisine,
  side,
  onPress,
}: {
  place: string;
  dish: string;
  cuisine: Cuisine;
  side: 'you' | 'them';
  onPress: () => void;
}) {
  return (
    <PressScale onPress={onPress} accessibilityLabel={`${dish} at ${place} wins`}>
      <Shadowed>
        <View style={[styles.h2h, { backgroundColor: side === 'you' ? palette.mustard : palette.pink }]}>
          <View style={[styles.between, { alignItems: 'flex-start' }]}>
            <Label>{place}</Label>
            <FoodSticker cuisine={cuisine} size={64} />
          </View>
          <Text style={[type.displayM, { fontSize: 34, lineHeight: 34, letterSpacing: -1.36, color: palette.ink }]} numberOfLines={2}>
            {dish}
          </Text>
        </View>
      </Shadowed>
    </PressScale>
  );
}

/** The ink "or" badge between the two head-to-head cards. */
export function OrBadge({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.or, style]} accessible={false}>
      <Text style={{ fontFamily: font.script, fontSize: 20, lineHeight: 26, color: palette.cream }}>or</Text>
    </View>
  );
}

/** "Rank row": one line of a same-dish Banger ranking. The top number is red. */
export function RankRow({ rank, dish, place, top }: { rank: number; dish: string; place: string; top?: boolean }) {
  return (
    <View style={[styles.rankRow]} accessibilityLabel={`Number ${rank}, ${dish}, ${place}`}>
      <Text style={[type.numeral, { width: 44, color: top ? color.text.accent : color.text.primary }]}>{String(rank).padStart(2, '0')}</Text>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[type.heading, { color: color.text.primary }]}>{dish}</Text>
        <Label color={color.text.muted}>{place}</Label>
      </View>
    </View>
  );
}

/** "Go back chip": a "Would you go back?" choice. On = red with a small hard shadow. */
export function GoBackChip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const face = (
    <View style={[styles.chip, { backgroundColor: on ? palette.red : palette.paper }]}>
      <Text style={{ fontFamily: font.script, fontSize: 16, lineHeight: 22, color: on ? palette.cream : palette.ink }}>{label}</Text>
    </View>
  );
  return (
    <Pressable
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      accessibilityRole="radio"
      accessibilityState={{ selected: on }}
    >
      {on ? (
        <Shadowed offset={2} radius={999}>
          {face}
        </Shadowed>
      ) : (
        face
      )}
    </Pressable>
  );
}

/** Paper text box with an ink outline: the "Why field" and "Notes field". */
export function BoxField({
  value,
  onChangeText,
  placeholder,
  height,
  label,
}: {
  value: string;
  onChangeText: (s: string) => void;
  placeholder: string;
  height: number;
  label: string;
}) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={color.text.muted}
      multiline
      textAlignVertical="top"
      accessibilityLabel={label}
      style={[type.body, styles.field, { height, color: palette.ink }]}
    />
  );
}

/** Thick ink rule under a page header. */
export function HeavyRule({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: 3, backgroundColor: palette.ink }, style]} />;
}

const styles = StyleSheet.create({
  pill: {
    backgroundColor: palette.red,
    borderWidth: 2,
    borderColor: palette.ink,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingTop: 1,
    paddingBottom: 3,
  },
  pillText: { fontFamily: font.script, fontSize: 15, lineHeight: 20, color: palette.cream },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: palette.ink,
    backgroundColor: color.surface.canvas,
  },
  card: { borderWidth: 2, borderColor: palette.ink, padding: 14, gap: 6 },
  cardTitle: { fontFamily: font.script, fontSize: 22, lineHeight: 28, color: palette.red },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderWidth: 2, borderColor: palette.ink },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: palette.ink },
  h2h: { height: 170, padding: 14, borderWidth: 2, borderColor: palette.ink, justifyContent: 'space-between' },
  or: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 10,
    borderBottomWidth: 1.5,
    borderBottomColor: palette.ink,
  },
  chip: {
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: palette.ink,
    justifyContent: 'center',
  },
  field: {
    backgroundColor: palette.paper,
    borderWidth: 2,
    borderColor: palette.ink,
    padding: 10,
    outlineStyle: 'none',
  } as object,
});
