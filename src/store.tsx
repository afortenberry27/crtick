import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  byId,
  type Criterion,
  type Cuisine,
  defaultRubric,
  type Rubric,
  RUBRIC_ORDER,
  type Scores,
} from './data';

export type ListEntry = { id: string; score: number };

/** Where a just-ranked place landed, so the Lists tab can celebrate it. */
export type LastRanked = { id: string; rank: number; at: number } | null;

type Rubrics = Record<Cuisine, Rubric>;

/** Your Banger at a place: the one dish you'd tell a friend to get there. */
export type Banger = {
  dish: string;
  why?: string;
  at: number;
  /** Your own notes on the place: who you went with, what else you had, what to try next time. */
  notes?: string;
  again?: 'yes' | 'maybe' | 'no';
  /** Your photo of the dish (a local or data URI). */
  photo?: string;
};

type Persisted = {
  v: 1;
  list: ListEntry[];
  wantToGo: string[];
  myScores: Record<string, Scores>;
  rubrics: Rubrics;
  onboarded: boolean;
  pickedStyles: Cuisine[];
  email: string | null;
  bangers?: Record<string, Banger>;
  bangerRanks?: Record<string, string[]>;
};

// v4: the Banger-first flow (Dec 16). Everyone goes through the new onboarding once.
const STORAGE_KEY = 'crtick:v4';

const defaultRubrics = (): Rubrics =>
  Object.fromEntries(RUBRIC_ORDER.map((c) => [c, defaultRubric(c)])) as Rubrics;

type Store = {
  ready: boolean;
  onboarded: boolean;
  finishOnboarding: () => void;
  /** Food styles picked in onboarding, in pick order. */
  pickedStyles: Cuisine[];
  setPickedStyles: (s: Cuisine[]) => void;
  email: string | null;
  setEmail: (e: string | null) => void;
  /** Wipe everything on this device and go back to the welcome screen. */
  resetAll: () => void;
  list: ListEntry[];
  wantToGo: string[];
  myScores: Record<string, Scores>;
  rubrics: Rubrics;
  bangers: Record<string, Banger>;
  setBanger: (id: string, b: Banger | null) => void;
  /** Your ranking of Bangers that are the same dish in the same food style, keyed "cuisine:dish kind", best first. */
  bangerRanks: Record<string, string[]>;
  setBangerRank: (key: string, ids: string[]) => void;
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
  const [list, setList] = useState<ListEntry[]>([]);
  const [wantToGo, setWantToGo] = useState<string[]>([]);
  const [myScores, setMyScores] = useState<Record<string, Scores>>({});
  const [bangers, setBangers] = useState<Record<string, Banger>>({});
  const [bangerRanks, setBangerRanks] = useState<Record<string, string[]>>({});
  const [rubrics, setRubrics] = useState<Rubrics>(defaultRubrics);
  const [lastRanked, setLastRanked] = useState<LastRanked>(null);
  const [onboarded, setOnboarded] = useState(false);
  const [pickedStyles, setPickedStyles] = useState<Cuisine[]>([]);
  const [email, setEmail] = useState<string | null>(null);

  // Load once, then save on every change. Data lives on the device; there's no account yet.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const p = JSON.parse(raw) as Persisted;
        if (p.v !== 1) return;
        // Drop places that no longer exist (the New York starters were swapped for Chicago ones).
        setList(p.list.filter((e) => byId(e.id)));
        setWantToGo(p.wantToGo.filter((id) => byId(id)));
        setMyScores(p.myScores);
        // Cuisines added in a later app version get their default rubric.
        setRubrics({ ...defaultRubrics(), ...p.rubrics });
        setOnboarded(!!p.onboarded);
        setPickedStyles(p.pickedStyles ?? []);
        setEmail(p.email ?? null);
        setBangerRanks(p.bangerRanks ?? {});
        setBangers(Object.fromEntries(Object.entries(p.bangers ?? {}).filter(([k]) => byId(k))));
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
    const data: Persisted = { v: 1, list, wantToGo, myScores, rubrics, onboarded, pickedStyles, email, bangers, bangerRanks };
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch(() => {});
  }, [ready, list, wantToGo, myScores, rubrics, onboarded, pickedStyles, email, bangers, bangerRanks]);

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

  const resetRubric = useCallback((cuisine: Cuisine) => setRubrics((r) => ({ ...r, [cuisine]: defaultRubric(cuisine) })), []);

  const value = useMemo<Store>(
    () => ({
      ready,
      onboarded,
      finishOnboarding: () => setOnboarded(true),
      pickedStyles,
      setPickedStyles,
      email,
      setEmail,
      resetAll: () => {
        setList([]);
        setWantToGo([]);
        setMyScores({});
        setBangers({});
        setBangerRanks({});
        setRubrics(defaultRubrics());
        setLastRanked(null);
        setPickedStyles([]);
        setEmail(null);
        setOnboarded(false);
      },
      list,
      wantToGo,
      myScores,
      rubrics,
      bangers,
      setBanger: (id, b) =>
        setBangers((m) => {
          const next = { ...m };
          if (b) next[id] = b;
          else delete next[id];
          return next;
        }),
      bangerRanks,
      setBangerRank: (key, ids) => setBangerRanks((m) => ({ ...m, [key]: ids })),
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
    }),
    [ready, onboarded, pickedStyles, email, list, wantToGo, myScores, rubrics, bangers, bangerRanks, lastRanked, toggleSaved, saveScores, insertRanked, setCriteria, resetRubric],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
