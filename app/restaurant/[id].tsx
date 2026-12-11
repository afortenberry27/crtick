import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { deleteRating, deleteRestaurant, loadRestaurantDetail } from '../../src/db';
import { goBack, useFocusQuery } from '../../src/hooks';
import {
  Button,
  Card,
  colors,
  confirm,
  EmptyState,
  formatScore,
  ScoreBadge,
  scoreColor,
  SectionTitle,
  styles,
} from '../../src/ui';

export default function RestaurantScreen() {
  const db = useSQLiteContext();
  const restaurantId = Number(useLocalSearchParams<{ id: string }>().id);
  const [data, reload] = useFocusQuery((db) => loadRestaurantDetail(db, restaurantId), [restaurantId]);

  if (data === undefined) return null;
  if (data === null) return <EmptyState title="Restaurant not found" />;
  const { restaurant, summaries, ratings } = data;

  async function removeRestaurant() {
    const ok = await confirm('Delete restaurant?', `This permanently deletes ${restaurant.name} and all its ratings.`);
    if (!ok) return;
    await deleteRestaurant(db, restaurantId);
    goBack('/');
  }

  async function removeRating(id: number) {
    const ok = await confirm('Delete rating?', 'This permanently deletes this rating.');
    if (!ok) return;
    await deleteRating(db, id);
    reload();
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: restaurant.name }} />
      <View style={{ gap: 2 }}>
        <Text style={styles.heading}>{restaurant.name}</Text>
        {restaurant.address ? <Text style={styles.muted}>{restaurant.address}</Text> : null}
      </View>

      <Button
        title="Rate a dish"
        onPress={() => router.push({ pathname: '/rate', params: { restaurantId: String(restaurantId) } })}
      />

      {summaries.length > 0 ? <SectionTitle>Scores</SectionTitle> : null}
      {summaries.map((s) => (
        <Pressable
          key={s.rubricId}
          onPress={() =>
            router.push({
              pathname: '/rate',
              params: { restaurantId: String(restaurantId), rubricId: String(s.rubricId) },
            })
          }
        >
          <Card>
            <View style={[styles.row, { justifyContent: 'space-between' }]}>
              <View>
                <Text style={styles.title}>{s.rubricName}</Text>
                <Text style={styles.muted}>
                  {s.count} {s.count === 1 ? 'rating' : 'ratings'} · tap to rate again
                </Text>
              </View>
              <ScoreBadge score={s.average} large />
            </View>
            {s.criteria.map((c) => (
              <View key={c.name} style={styles.row}>
                <Text style={[styles.text, { width: 130 }]} numberOfLines={1}>
                  {c.name}
                </Text>
                <View style={styles.barTrack}>
                  <View
                    style={[styles.barFill, { width: `${c.average * 10}%`, backgroundColor: scoreColor(c.average) }]}
                  />
                </View>
                <Text style={[styles.text, { width: 32, textAlign: 'right' }]}>{formatScore(c.average)}</Text>
              </View>
            ))}
          </Card>
        </Pressable>
      ))}

      <SectionTitle>History</SectionTitle>
      {ratings.length === 0 ? (
        <EmptyState title="No ratings yet" body="Tap “Rate a dish” after your visit." />
      ) : (
        ratings.map((r) => (
          <Card key={r.id}>
            <View style={[styles.row, { justifyContent: 'space-between' }]}>
              <View>
                <Text style={styles.title}>{r.rubricName}</Text>
                <Text style={styles.muted}>{new Date(r.visitedAt).toLocaleDateString()}</Text>
              </View>
              <ScoreBadge score={r.overall} />
            </View>
            {r.notes ? <Text style={styles.text}>{r.notes}</Text> : null}
            <Pressable onPress={() => removeRating(r.id)} style={{ alignSelf: 'flex-start' }}>
              <Text style={{ color: colors.bad, fontSize: 13 }}>Delete</Text>
            </Pressable>
          </Card>
        ))
      )}

      <Button title="Delete restaurant" variant="danger" onPress={removeRestaurant} style={{ marginTop: 16 }} />
    </ScrollView>
  );
}
