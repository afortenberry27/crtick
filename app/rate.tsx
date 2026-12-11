import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { createRating, type Criterion, getCriteria, listRubrics, type Rubric } from '../src/db';
import { goBack } from '../src/hooks';
import { weightedScore } from '../src/score';
import { Button, Card, Chip, colors, ScoreBadge, scoreColor, SectionTitle, styles } from '../src/ui';

const SCORES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export default function RateScreen() {
  const db = useSQLiteContext();
  const params = useLocalSearchParams<{ restaurantId: string; rubricId?: string }>();
  const restaurantId = Number(params.restaurantId);

  const [restaurantName, setRestaurantName] = useState('');
  const [rubrics, setRubrics] = useState<Rubric[]>([]);
  const [rubricId, setRubricId] = useState<number | null>(params.rubricId ? Number(params.rubricId) : null);
  const [criteria, setCriteria] = useState<Criterion[]>([]);
  const [scores, setScores] = useState<Record<number, number>>({});
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const r = await db.getFirstAsync<{ name: string }>('SELECT name FROM restaurant WHERE id = ?', restaurantId);
      setRestaurantName(r?.name ?? '');
      const list = await listRubrics(db);
      setRubrics(list);
      setRubricId((current) => (current != null && list.some((x) => x.id === current) ? current : null));
    })().catch(console.error);
  }, [db, restaurantId]);

  useEffect(() => {
    setScores({});
    if (rubricId == null) return setCriteria([]);
    getCriteria(db, rubricId).then(setCriteria).catch(console.error);
  }, [db, rubricId]);

  const overall = useMemo(
    () => weightedScore(criteria.map((c) => ({ score: scores[c.id], weight: c.weight }))),
    [criteria, scores],
  );
  const complete = criteria.length > 0 && criteria.every((c) => scores[c.id] != null);

  async function save() {
    if (rubricId == null || !complete) return;
    setSaving(true);
    try {
      await createRating(db, restaurantId, rubricId, scores, notes.trim());
      goBack(`/restaurant/${restaurantId}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.heading}>{restaurantName}</Text>

      <SectionTitle>What did you have?</SectionTitle>
      <View style={styles.wrap}>
        {rubrics.map((r) => (
          <Chip key={r.id} label={r.name} selected={r.id === rubricId} onPress={() => setRubricId(r.id)} />
        ))}
      </View>

      {criteria.map((c) => (
        <Card key={c.id}>
          <View style={[styles.row, { justifyContent: 'space-between' }]}>
            <Text style={styles.title}>{c.name}</Text>
            <Text style={styles.muted}>×{c.weight}</Text>
          </View>
          {c.description ? <Text style={styles.muted}>{c.description}</Text> : null}
          <View style={[styles.row, { gap: 4 }]}>
            {SCORES.map((n) => {
              const selected = scores[c.id] === n;
              return (
                <Pressable
                  key={n}
                  accessibilityRole="button"
                  accessibilityLabel={`${c.name} ${n}`}
                  accessibilityState={{ selected }}
                  onPress={() => setScores((s) => ({ ...s, [c.id]: n }))}
                  style={{
                    flex: 1,
                    height: 34,
                    borderRadius: 8,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: selected ? scoreColor(n) : colors.bg,
                    borderWidth: 1,
                    borderColor: selected ? scoreColor(n) : colors.border,
                  }}
                >
                  <Text style={{ color: selected ? '#fff' : colors.text, fontWeight: selected ? '700' : '400' }}>
                    {n}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Card>
      ))}

      {rubricId != null ? (
        <>
          <TextInput
            style={[styles.input, { minHeight: 70, textAlignVertical: 'top' }]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Notes (what you ordered, what stood out)"
            multiline
          />
          <Card style={[styles.row, { justifyContent: 'space-between' }]}>
            <View>
              <Text style={styles.title}>Overall</Text>
              <Text style={styles.muted}>
                {complete
                  ? 'Weighted average of your scores'
                  : `${criteria.filter((c) => scores[c.id] != null).length} of ${criteria.length} scored`}
              </Text>
            </View>
            <ScoreBadge score={overall} large />
          </Card>
          <Button title="Save rating" onPress={save} disabled={!complete || saving} />
        </>
      ) : (
        <Text style={styles.muted}>Pick a dish to see its rubric.</Text>
      )}
    </ScrollView>
  );
}
