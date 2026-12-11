import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { getCriteria, getRubric, resetRubricToDefault, saveRubric, setRubricArchived } from '../../src/db';
import { goBack } from '../../src/hooks';
import { Button, Card, colors, confirm, SectionTitle, showMessage, styles } from '../../src/ui';

type Draft = { key: string; id?: number; name: string; description: string; weight: number };

const MIN_WEIGHT = 1;
const MAX_WEIGHT = 5;
let nextKey = 0;
const newKey = () => `new-${nextKey++}`;

export default function RubricEditor() {
  const db = useSQLiteContext();
  const rubricId = Number(useLocalSearchParams<{ id: string }>().id);
  const [loaded, setLoaded] = useState(false);
  const [name, setName] = useState('');
  const [templateKey, setTemplateKey] = useState<string | null>(null);
  const [criteria, setCriteria] = useState<Draft[]>([]);
  const [dirty, setDirty] = useState(false);

  const load = useCallback(async () => {
    const rubric = await getRubric(db, rubricId);
    if (!rubric) return;
    const rows = await getCriteria(db, rubricId);
    setName(rubric.name);
    setTemplateKey(rubric.templateKey);
    setCriteria(rows.map((c) => ({ key: `id-${c.id}`, ...c })));
    setDirty(false);
    setLoaded(true);
  }, [db, rubricId]);

  useEffect(() => {
    load().catch(console.error);
  }, [load]);

  const totalWeight = criteria.reduce((sum, c) => sum + c.weight, 0);

  function update(key: string, patch: Partial<Draft>) {
    setCriteria((list) => list.map((c) => (c.key === key ? { ...c, ...patch } : c)));
    setDirty(true);
  }

  function move(index: number, delta: number) {
    setCriteria((list) => {
      const next = [...list];
      const [item] = next.splice(index, 1);
      next.splice(index + delta, 0, item);
      return next;
    });
    setDirty(true);
  }

  function remove(key: string) {
    setCriteria((list) => list.filter((c) => c.key !== key));
    setDirty(true);
  }

  function add() {
    setCriteria((list) => [...list, { key: newKey(), name: '', description: '', weight: 1 }]);
    setDirty(true);
  }

  async function save() {
    const trimmed = criteria.map((c) => ({ ...c, name: c.name.trim(), description: c.description.trim() }));
    if (!name.trim()) return showMessage('Missing name', 'Give this rubric a name.');
    if (trimmed.length === 0) return showMessage('No criteria', 'Add at least one criterion.');
    if (trimmed.some((c) => !c.name)) return showMessage('Missing criterion name', 'Every criterion needs a name.');
    await saveRubric(db, rubricId, name.trim(), trimmed);
    goBack('/rubrics');
  }

  async function reset() {
    const ok = await confirm(
      'Reset to default?',
      'This restores the original name, criteria, weights and descriptions. Past scores for matching criteria are kept.',
      'Reset',
    );
    if (!ok) return;
    await resetRubricToDefault(db, rubricId);
    await load();
  }

  async function archive() {
    const ok = await confirm(
      'Archive rubric?',
      'It will be hidden from rating and the leaderboard. Past ratings are kept, and you can restore it from the Rubrics tab.',
      'Archive',
    );
    if (!ok) return;
    await setRubricArchived(db, rubricId, true);
    goBack('/rubrics');
  }

  if (!loaded) return null;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: name.trim() || 'Edit rubric' }} />

      <SectionTitle>Dish</SectionTitle>
      <TextInput
        style={[styles.input, { fontSize: 18, fontWeight: '600' }]}
        value={name}
        onChangeText={(t) => {
          setName(t);
          setDirty(true);
        }}
        placeholder="e.g. Pho"
      />

      <SectionTitle>Criteria</SectionTitle>
      <Text style={styles.muted}>
        Scores are 1–10. Weight sets how much each criterion counts toward the overall score. Changes apply to past
        ratings too.
      </Text>

      {criteria.map((c, i) => (
        <Card key={c.key}>
          <TextInput
            style={[styles.input, { fontWeight: '600' }]}
            value={c.name}
            onChangeText={(t) => update(c.key, { name: t })}
            placeholder="Criterion name"
          />
          <TextInput
            style={[styles.input, { minHeight: 84, textAlignVertical: 'top' }]}
            value={c.description}
            onChangeText={(t) => update(c.key, { description: t })}
            placeholder="What does a 10 look like? (shown as a hint when rating)"
            multiline
          />
          <View style={[styles.row, { justifyContent: 'space-between' }]}>
            <View style={styles.row}>
              <Text style={styles.muted}>Weight</Text>
              <Stepper
                value={c.weight}
                onChange={(w) => update(c.key, { weight: w })}
              />
              <Text style={styles.muted}>
                {totalWeight > 0 ? `${Math.round((c.weight / totalWeight) * 100)}%` : ''}
              </Text>
            </View>
            <View style={styles.row}>
              <IconButton label="↑" disabled={i === 0} onPress={() => move(i, -1)} />
              <IconButton label="↓" disabled={i === criteria.length - 1} onPress={() => move(i, 1)} />
              <IconButton label="✕" onPress={() => remove(c.key)} />
            </View>
          </View>
        </Card>
      ))}

      <Button title="+ Add criterion" variant="secondary" onPress={add} />
      <Button title="Save" onPress={save} disabled={!dirty} />

      <SectionTitle>More</SectionTitle>
      {templateKey ? <Button title="Reset to default" variant="secondary" onPress={reset} /> : null}
      <Button title="Archive rubric" variant="danger" onPress={archive} />
    </ScrollView>
  );
}

function Stepper({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <View style={styles.row}>
      <IconButton label="−" disabled={value <= MIN_WEIGHT} onPress={() => onChange(value - 1)} />
      <Text style={[styles.title, { minWidth: 18, textAlign: 'center' }]}>{value}</Text>
      <IconButton label="+" disabled={value >= MAX_WEIGHT} onPress={() => onChange(value + 1)} />
    </View>
  );
}

function IconButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={{
        width: 32,
        height: 32,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.accentSoft,
        opacity: disabled ? 0.35 : 1,
      }}
    >
      <Text style={{ color: colors.accent, fontSize: 16, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}
