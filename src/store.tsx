import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  type Banger,
  CUISINES,
  type Criterion,
  type Cuisine,
  defaultRubric,
  type GoBack,
  MY_LIST_SEED,
  type PlaceNotes,
  type Rubric,
  type Scores,
  WANT_TO_GO_SEED,
} from './data';

export type ListEntry = { id: string; score: number };

/** Where a just-ranked place landed, so the Lists tab can celebrate it. */
export type LastRanked = { id: string; rank: number; at: number } | null;

type Rubrics = Record<Cuisine, Rubric>;

type Persisted = {
  v: 1;
  list: ListEntry[];
  wantToGo: string[];
  myScores: Record<string, Scores>;
  rubrics: Rubrics;
  onboarded: boolean;
  /** Added with the Banger flow; older saves don't have them. */
  bangers?: Record<string, Banger>;
  notes?: Record<string, PlaceNotes>;
  bangerRanks?: Partial<Record<Cuisine, string[]>>;
};

const STORAGE_KEY = 'crtick:v1';

const defaultRubrics = (): Rubrics =>
  Object.fromEntries(CUISINES.map((c) => [c.key, defaultRubric(c.key)])) as Rubrics;

type Store = {
  ready: boolean;
  onboarded: boolean;
  finishOnboarding: () => void;
  list: ListEntry[];
  wantToGo: string[];
  myScores: Record<string, Scores>;
  rubrics: Rubrics;
  lastRanked: LastRanked;
  isSaved: (id: string) => boolean;
  toggleSaved: (id: string) => void;
  saveScores: (id: string, scores: Scores) => void;
  /** Insert a place at `index` in your ranked list (0 = best). */
  insertRanked: (id: string, index: number, score: number) => void;
  clearLastRanked: () => void;
  setCriteria: (cuisine: Cuisine, criteria: Criterion[]) => void;
  resetRubric: (cuisine: Cuisine) => void;
  isRubricEdited: (cuisine: Cuisine) => boolean;
  /** Your Banger per place id. */
  bangers: Record<string, Banger>;
  setBanger: (id: string, dish: string, why: string) => void;
  notes: Record<string, PlaceNotes>;
  saveNotes: (id: string, text: string, goBack: GoBack | null) => void;
  /** Your same-food-style Banger ranking, best first, as place ids. */
  bangerRanks: Partial<Record<Cuisine, string[]>>;
  /** Put a place's Banger at `index` (0 = best) in its food style's ranking. */
  rankBanger: (cuisine: Cuisine, id: string, index: number) => void;
};

const Ctx = createContext<Store | null>(null);

/**
 * Keep the list's scores monotonic: a place you ranked above another never shows a lower score.
 * Your rubric score is kept when it fits between its neighbours, otherwise it's nudged to the nearest one.
 */
function fitScore(list: ListEntry[], index: number, score: number) {
  const above = list[index - 1]?.score ?? 10;
  const below = list[index]?.score ?? 0;
  return Math.round(Math.min(above, Math.max(below, score)) * 10) / 10;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [list, setList] = useState<ListEntry[]>(MY_LIST_SEED);
  const [wantToGo, setWantToGo] = useState<string[]>(WANT_TO_GO_SEED);
  const [myScores, setMyScores] = useState<Record<string, Scores>>({});
  const [rubrics, setRubrics] = useState<Rubrics>(defaultRubrics);
  const [lastRanked, setLastRanked] = useState<LastRanked>(null);
  const [onboarded, setOnboarded] = useState(false);
  const [bangers, setBangers] = useState<Record<string, Banger>>({});
  const [notes, setNotes] = useState<Record<string, PlaceNotes>>({});
  const [bangerRanks, setBangerRanks] = useState<Partial<Record<Cuisine, string[]>>>({});

  // Load once, then save on every change. Data lives on the device; there's no account yet.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const p = JSON.parse(raw) as Persisted;
        if (p.v !== 1) return;
        setList(p.list);
        setWantToGo(p.wantToGo);
        setMyScores(p.myScores);
        // Cuisines added in a later app version get their default rubric.
        setRubrics({ ...defaultRubrics(), ...p.rubrics });
        setOnboarded(!!p.onboarded);
        setBangers(p.bangers ?? {});
        setNotes(p.notes ?? {});
        setBangerRanks(p.bangerRanks ?? {});
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const skipFirstSave = useRef(true);
  useEffect(() => {
    if (!ready) return;
    if (skipFirstSave.current) {
      skipFirstSave.current = false;
      return;
    }
    const data: Persisted = { v: 1, list, wantToGo, myScores, rubrics, onboarded, bangers, notes, bangerRanks };
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch(() => {});
  }, [ready, list, wantToGo, myScores, rubrics, onboarded, bangers, notes, bangerRanks]);

  const toggleSaved = useCallback(
    (id: string) => setWantToGo((w) => (w.includes(id) ? w.filter((x) => x !== id) : [id, ...w])),
    [],
  );

  const saveScores = useCallback((id: string, scores: Scores) => setMyScores((m) => ({ ...m, [id]: scores })), []);

  const insertRanked = useCallback((id: string, index: number, score: number) => {
    setList((prev) => {
      const without = prev.filter((e) => e.id !== id);
      const i = Math.max(0, Math.min(index, without.length));
      const next = [...without];
      next.splice(i, 0, { id, score: fitScore(without, i, score) });
      return next;
    });
    setWantToGo((w) => w.filter((x) => x !== id));
    setLastRanked({ id, rank: index + 1, at: Date.now() });
  }, []);

  const setCriteria = useCallback(
    (cuisine: Cuisine, criteria: Criterion[]) => setRubrics((r) => ({ ...r, [cuisine]: { cuisine, criteria } })),
    [],
  );

  const setBanger = useCallback(
    (id: string, dish: string, why: string) => setBangers((b) => ({ ...b, [id]: { dish, why, at: Date.now() } })),
    [],
  );

  const saveNotes = useCallback(
    (id: string, text: string, goBack: GoBack | null) => setNotes((n) => ({ ...n, [id]: { text, goBack } })),
    [],
  );

  const rankBanger = useCallback((cuisine: Cuisine, id: string, index: number) => {
    setBangerRanks((r) => {
      const without = (r[cuisine] ?? []).filter((x) => x !== id);
      const next = [...without];
      next.splice(Math.max(0, Math.min(index, without.length)), 0, id);
      return { ...r, [cuisine]: next };
    });
  }, []);

  const resetRubric = useCallback((cuisine: Cuisine) => setRubrics((r) => ({ ...r, [cuisine]: defaultRubric(cuisine) })), []);

  const value = useMemo<Store>(
    () => ({
      ready,
      onboarded,
      finishOnboarding: () => setOnboarded(true),
      list,
      wantToGo,
      myScores,
      rubrics,
      lastRanked,
      isSaved: (id) => wantToGo.includes(id),
      toggleSaved,
      saveScores,
      insertRanked,
      clearLastRanked: () => setLastRanked(null),
      setCriteria,
      resetRubric,
      isRubricEdited: (cuisine) =>
        JSON.stringify(rubrics[cuisine].criteria) !== JSON.stringify(defaultRubric(cuisine).criteria),
      bangers,
      setBanger,
      notes,
      saveNotes,
      bangerRanks,
      rankBanger,
    }),
    [
      ready,
      onboarded,
      list,
      wantToGo,
      myScores,
      rubrics,
      lastRanked,
      toggleSaved,
      saveScores,
      insertRanked,
      setCriteria,
      resetRubric,
      bangers,
      setBanger,
      notes,
      saveNotes,
      bangerRanks,
      rankBanger,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
