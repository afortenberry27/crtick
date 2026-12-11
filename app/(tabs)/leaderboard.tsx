import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { leaderboard, type LeaderboardRow, listRubrics } from '../../src/db';
import { useFocusQuery } from '../../src/hooks';
import { Card, Chip, colors, EmptyState, ScoreBadge, styles } from '../../src/ui';

export default function LeaderboardScreen() {
  const db = useSQLiteContext();
  const [rubrics] = useFocusQuery(listRubrics, []);
  const [rubricId, setRubricId] = useState<number | null>(null);
  const [rows, setRows] = useState<LeaderboardRow[]>([]);

  // Default to the first rubric, and fall back if the selected one was archived.
  useEffect(() => {
    if (!rubrics) return;
    if (rubricId == null || !rubrics.some((r) => r.id === rubricId)) setRubricId(rubrics[0]?.id ?? null);
  }, [rubrics, rubricId]);

  useEffect(() => {
    if (rubricId == null) return setRows([]);
    leaderboard(db, rubricId).then(setRows).catch(console.error);
  }, [db, rubricId, rubrics]);

  const rubricName = rubrics?.find((r) => r.id === rubricId)?.name ?? '';

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {rubrics?.map((r) => (
          <Chip key={r.id} label={r.name} selected={r.id === rubricId} onPress={() => setRubricId(r.id)} />
        ))}
      </ScrollView>

      {rows.length === 0 ? (
        <EmptyState title={`No ${rubricName.toLowerCase()} ratings yet`} body="Rate a dish to see rankings here." />
      ) : (
        rows.map((r, i) => (
          <Pressable key={r.restaurantId} onPress={() => router.push(`/restaurant/${r.restaurantId}`)}>
            <Card style={styles.row}>
              <Text style={{ width: 32, fontSize: 18, fontWeight: '700', color: i < 3 ? colors.accent : colors.muted }}>
                #{i + 1}
              </Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{r.name}</Text>
                <Text style={styles.muted}>
                  {r.count} {r.count === 1 ? 'rating' : 'ratings'}
                </Text>
              </View>
              <ScoreBadge score={r.average} large />
            </Card>
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}
