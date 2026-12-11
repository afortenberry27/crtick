import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { createRubric, listRubrics, setRubricArchived } from '../../src/db';
import { useFocusQuery } from '../../src/hooks';
import { Button, Card, colors, SectionTitle, styles } from '../../src/ui';

export default function RubricsScreen() {
  const db = useSQLiteContext();
  const [data, reload] = useFocusQuery(
    async (db) => ({ active: await listRubrics(db), archived: await listRubrics(db, true) }),
    [],
  );

  async function addRubric() {
    const id = await createRubric(db, 'New rubric');
    router.push(`/rubric/${id}`);
  }

  async function restore(id: number) {
    await setRubricArchived(db, id, false);
    reload();
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.muted}>
        Each dish type has its own criteria and weights. Defaults are fully editable.
      </Text>
      {data?.active.map((r) => (
        <Pressable key={r.id} onPress={() => router.push(`/rubric/${r.id}`)}>
          <Card style={[styles.row, { justifyContent: 'space-between' }]}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.title}>{r.name}</Text>
              <Text style={styles.muted}>
                {r.criterionCount} {r.criterionCount === 1 ? 'criterion' : 'criteria'}
                {r.templateKey ? ' · default' : ''}
              </Text>
            </View>
            <Text style={{ color: colors.muted, fontSize: 20 }}>›</Text>
          </Card>
        </Pressable>
      ))}
      <Button title="+ New rubric" onPress={addRubric} />

      {data && data.archived.length > 0 ? (
        <>
          <SectionTitle>Archived</SectionTitle>
          {data.archived.map((r) => (
            <Card key={r.id} style={[styles.row, { justifyContent: 'space-between' }]}>
              <Text style={[styles.text, { color: colors.muted }]}>{r.name}</Text>
              <Button title="Restore" variant="secondary" onPress={() => restore(r.id)} />
            </Card>
          ))}
        </>
      ) : null}
    </ScrollView>
  );
}
