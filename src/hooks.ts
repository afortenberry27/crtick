import { useFocusEffect } from 'expo-router';
import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

/** Runs `load` whenever the screen gains focus, so data is fresh after edits elsewhere. */
export function useFocusQuery<T>(load: (db: SQLiteDatabase) => Promise<T>, deps: unknown[]) {
  const db = useSQLiteContext();
  const [data, setData] = useState<T>();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const reload = useCallback(() => {
    load(db).then(setData).catch(console.error);
  }, [db, ...deps]);
  useFocusEffect(reload);
  return [data, reload] as const;
}
