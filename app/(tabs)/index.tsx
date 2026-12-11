import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { createRestaurant, listRestaurants } from '../../src/db';
import { useFocusQuery } from '../../src/hooks';
import { Button, Card, EmptyState, formatScore, scoreColor, styles } from '../../src/ui';

export default function RestaurantsScreen() {
  const db = useSQLiteContext();
  const [rows] = useFocusQuery(listRestaurants, []);
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (rows ?? []).filter(
      (r) => !q || r.name.toLowerCase().includes(q) || r.address.toLowerCase().includes(q),
    );
  }, [rows, query]);

  async function add() {
    if (!name.trim()) return;
    const id = await createRestaurant(db, name.trim(), address.trim());
    setName('');
    setAddress('');
    setAdding(false);
    router.push(`/restaurant/${id}`);
  }

  const header = (
    <View style={{ gap: 10, marginBottom: 4 }}>
      <TextInput style={styles.input} value={query} onChangeText={setQuery} placeholder="Search restaurants" />
      {adding ? (
        <Card>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Restaurant name"
            autoFocus
            onSubmitEditing={add}
          />
          <TextInput style={styles.input} value={address} onChangeText={setAddress} placeholder="Address (optional)" />
          <View style={styles.row}>
            <Button title="Add" onPress={add} disabled={!name.trim()} style={{ flex: 1 }} />
            <Button title="Cancel" variant="secondary" onPress={() => setAdding(false)} style={{ flex: 1 }} />
          </View>
        </Card>
      ) : (
        <Button title="+ Add restaurant" onPress={() => setAdding(true)} />
      )}
    </View>
  );

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={filtered}
      keyExtractor={(r) => String(r.id)}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={header}
      ListEmptyComponent={
        rows ? (
          <EmptyState
            title={query ? 'No matches' : 'No restaurants yet'}
            body={query ? undefined : 'Add a place, then rate a dish there.'}
          />
        ) : undefined
      }
      renderItem={({ item }) => (
        <Pressable onPress={() => router.push(`/restaurant/${item.id}`)}>
          <Card>
            <Text style={styles.title}>{item.name}</Text>
            {item.address ? <Text style={styles.muted}>{item.address}</Text> : null}
            {item.scores.length > 0 ? (
              <View style={styles.wrap}>
                {item.scores.map((s) => (
                  <View key={s.rubricId} style={[styles.row, { gap: 4 }]}>
                    <Text style={styles.text}>{s.rubricName}</Text>
                    <Text style={{ fontWeight: '700', color: scoreColor(s.average) }}>{formatScore(s.average)}</Text>
                    <Text style={[styles.muted, { marginRight: 8 }]}>({s.count})</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={styles.muted}>No ratings yet</Text>
            )}
          </Card>
        </Pressable>
      )}
    />
  );
}
