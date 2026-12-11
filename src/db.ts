import type { SQLiteDatabase } from 'expo-sqlite';
import { DEFAULT_RUBRICS } from './defaults';

// ---------- Types ----------

export type Rubric = {
  id: number;
  name: string;
  templateKey: string | null;
  archived: boolean;
  criterionCount: number;
};

export type Criterion = {
  id: number;
  rubricId: number;
  name: string;
  description: string;
  weight: number;
};

export type EditableCriterion = { id?: number; name: string; description: string; weight: number };

export type Restaurant = { id: number; name: string; address: string; notes: string };

export type RubricScore = { rubricId: number; rubricName: string; average: number | null; count: number };

export type RestaurantListItem = Restaurant & { scores: RubricScore[] };

export type RubricSummary = RubricScore & { criteria: { name: string; average: number }[] };

export type RatingRow = {
  id: number;
  rubricId: number;
  rubricName: string;
  visitedAt: string;
  notes: string;
  overall: number | null;
};

export type LeaderboardRow = { restaurantId: number; name: string; average: number; count: number };

// ---------- Schema & seeding ----------

export async function migrate(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;

  if (version < 1) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS rubric (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        template_key TEXT,
        sort_order INTEGER NOT NULL DEFAULT 0,
        archived INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS criterion (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        rubric_id INTEGER NOT NULL REFERENCES rubric(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        weight INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0,
        archived INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS restaurant (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        address TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT ''
      );
      CREATE TABLE IF NOT EXISTS rating (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        restaurant_id INTEGER NOT NULL REFERENCES restaurant(id) ON DELETE CASCADE,
        rubric_id INTEGER NOT NULL REFERENCES rubric(id),
        visited_at TEXT NOT NULL,
        notes TEXT NOT NULL DEFAULT ''
      );
      CREATE TABLE IF NOT EXISTS criterion_score (
        rating_id INTEGER NOT NULL REFERENCES rating(id) ON DELETE CASCADE,
        criterion_id INTEGER NOT NULL REFERENCES criterion(id),
        score INTEGER NOT NULL CHECK (score BETWEEN 1 AND 10),
        PRIMARY KEY (rating_id, criterion_id)
      );
      CREATE TABLE IF NOT EXISTS seeded_template (key TEXT PRIMARY KEY);

      -- A rating's overall score uses the rubric's *current* weights and only
      -- criteria that are still active, so rubric edits apply consistently.
      CREATE VIEW IF NOT EXISTS rating_overall AS
        SELECT r.id AS rating_id, r.restaurant_id, r.rubric_id, r.visited_at, r.notes,
               SUM(cs.score * c.weight) * 1.0 / SUM(c.weight) AS overall
        FROM rating r
        LEFT JOIN criterion_score cs ON cs.rating_id = r.id
        LEFT JOIN criterion c ON c.id = cs.criterion_id AND c.archived = 0
        GROUP BY r.id;

      PRAGMA user_version = 1;
    `);
  }

  await seedDefaults(db);
}

async function seedDefaults(db: SQLiteDatabase) {
  const seeded = new Set(
    (await db.getAllAsync<{ key: string }>('SELECT key FROM seeded_template')).map((r) => r.key),
  );
  for (const template of DEFAULT_RUBRICS) {
    if (seeded.has(template.key)) continue;
    await db.withTransactionAsync(async () => {
      const res = await db.runAsync(
        'INSERT INTO rubric (name, template_key, sort_order) VALUES (?, ?, (SELECT COALESCE(MAX(sort_order), -1) + 1 FROM rubric))',
        template.name,
        template.key,
      );
      for (const [i, c] of template.criteria.entries()) {
        await db.runAsync(
          'INSERT INTO criterion (rubric_id, name, description, weight, sort_order) VALUES (?, ?, ?, ?, ?)',
          res.lastInsertRowId,
          c.name,
          c.description,
          c.weight,
          i,
        );
      }
      await db.runAsync('INSERT INTO seeded_template (key) VALUES (?)', template.key);
    });
  }
}

// ---------- Rubrics ----------

export async function listRubrics(db: SQLiteDatabase, archived = false): Promise<Rubric[]> {
  const rows = await db.getAllAsync<Omit<Rubric, 'archived'> & { archived: number }>(
    `SELECT rb.id, rb.name, rb.template_key AS templateKey, rb.archived,
            (SELECT COUNT(*) FROM criterion c WHERE c.rubric_id = rb.id AND c.archived = 0) AS criterionCount
     FROM rubric rb WHERE rb.archived = ? ORDER BY rb.sort_order, rb.id`,
    archived ? 1 : 0,
  );
  return rows.map((r) => ({ ...r, archived: !!r.archived }));
}

export async function getRubric(db: SQLiteDatabase, id: number) {
  const r = await db.getFirstAsync<{ id: number; name: string; templateKey: string | null; archived: number }>(
    'SELECT id, name, template_key AS templateKey, archived FROM rubric WHERE id = ?',
    id,
  );
  return r ? { ...r, archived: !!r.archived } : null;
}

export function getCriteria(db: SQLiteDatabase, rubricId: number) {
  return db.getAllAsync<Criterion>(
    `SELECT id, rubric_id AS rubricId, name, description, weight
     FROM criterion WHERE rubric_id = ? AND archived = 0 ORDER BY sort_order, id`,
    rubricId,
  );
}

export async function createRubric(db: SQLiteDatabase, name: string) {
  const res = await db.runAsync(
    'INSERT INTO rubric (name, sort_order) VALUES (?, (SELECT COALESCE(MAX(sort_order), -1) + 1 FROM rubric))',
    name,
  );
  return res.lastInsertRowId;
}

/** Saves name and criteria. Removed criteria are deleted if never scored, otherwise archived. */
export async function saveRubric(db: SQLiteDatabase, rubricId: number, name: string, criteria: EditableCriterion[]) {
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE rubric SET name = ? WHERE id = ?', name, rubricId);
    const keep = new Set(criteria.filter((c) => c.id != null).map((c) => c.id));
    const active = await db.getAllAsync<{ id: number }>(
      'SELECT id FROM criterion WHERE rubric_id = ? AND archived = 0',
      rubricId,
    );
    for (const { id } of active) {
      if (keep.has(id)) continue;
      await db.runAsync(
        'DELETE FROM criterion WHERE id = ? AND NOT EXISTS (SELECT 1 FROM criterion_score WHERE criterion_id = ?)',
        id,
        id,
      );
      await db.runAsync('UPDATE criterion SET archived = 1 WHERE id = ?', id);
    }
    for (const [i, c] of criteria.entries()) {
      if (c.id != null) {
        await db.runAsync(
          'UPDATE criterion SET name = ?, description = ?, weight = ?, sort_order = ?, archived = 0 WHERE id = ?',
          c.name,
          c.description,
          c.weight,
          i,
          c.id,
        );
      } else {
        await db.runAsync(
          'INSERT INTO criterion (rubric_id, name, description, weight, sort_order) VALUES (?, ?, ?, ?, ?)',
          rubricId,
          c.name,
          c.description,
          c.weight,
          i,
        );
      }
    }
  });
}

/** Restores a seeded rubric's name and criteria. Criteria are matched by name so past scores are kept. */
export async function resetRubricToDefault(db: SQLiteDatabase, rubricId: number) {
  const rubric = await getRubric(db, rubricId);
  const template = DEFAULT_RUBRICS.find((t) => t.key === rubric?.templateKey);
  if (!template) throw new Error('This rubric has no default to reset to.');
  const existing = await db.getAllAsync<{ id: number; name: string }>(
    'SELECT id, name FROM criterion WHERE rubric_id = ? ORDER BY archived DESC',
    rubricId,
  );
  // Active criteria come last, so they win when an archived one shares a name.
  const byName = new Map(existing.map((c) => [c.name.trim().toLowerCase(), c.id]));
  await saveRubric(
    db,
    rubricId,
    template.name,
    template.criteria.map((c) => ({ ...c, id: byName.get(c.name.toLowerCase()) })),
  );
}

export async function setRubricArchived(db: SQLiteDatabase, rubricId: number, archived: boolean) {
  await db.runAsync('UPDATE rubric SET archived = ? WHERE id = ?', archived ? 1 : 0, rubricId);
}

// ---------- Restaurants ----------

const SCORE_COLUMNS = `rb.id AS rubricId, rb.name AS rubricName,
  AVG(ro.overall) AS average, COUNT(ro.overall) AS count`;

export async function listRestaurants(db: SQLiteDatabase): Promise<RestaurantListItem[]> {
  const restaurants = await db.getAllAsync<Restaurant>(
    'SELECT id, name, address, notes FROM restaurant ORDER BY name COLLATE NOCASE',
  );
  const scores = await db.getAllAsync<RubricScore & { restaurantId: number }>(
    `SELECT ro.restaurant_id AS restaurantId, ${SCORE_COLUMNS}
     FROM rating_overall ro JOIN rubric rb ON rb.id = ro.rubric_id
     GROUP BY ro.restaurant_id, rb.id ORDER BY average DESC`,
  );
  return restaurants.map((r) => ({ ...r, scores: scores.filter((s) => s.restaurantId === r.id) }));
}

export async function createRestaurant(db: SQLiteDatabase, name: string, address: string) {
  const res = await db.runAsync('INSERT INTO restaurant (name, address) VALUES (?, ?)', name, address);
  return res.lastInsertRowId;
}

export async function deleteRestaurant(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM restaurant WHERE id = ?', id);
}

export async function loadRestaurantDetail(db: SQLiteDatabase, id: number) {
  const restaurant = await db.getFirstAsync<Restaurant>(
    'SELECT id, name, address, notes FROM restaurant WHERE id = ?',
    id,
  );
  if (!restaurant) return null;

  const scores = await db.getAllAsync<RubricScore>(
    `SELECT ${SCORE_COLUMNS}
     FROM rating_overall ro JOIN rubric rb ON rb.id = ro.rubric_id
     WHERE ro.restaurant_id = ? GROUP BY rb.id ORDER BY average DESC`,
    id,
  );
  const criteria = await db.getAllAsync<{ rubricId: number; name: string; average: number }>(
    `SELECT c.rubric_id AS rubricId, c.name, AVG(cs.score) AS average
     FROM criterion_score cs
     JOIN rating r ON r.id = cs.rating_id
     JOIN criterion c ON c.id = cs.criterion_id
     WHERE r.restaurant_id = ? AND c.archived = 0
     GROUP BY c.id ORDER BY c.sort_order, c.id`,
    id,
  );
  const summaries: RubricSummary[] = scores.map((s) => ({
    ...s,
    criteria: criteria.filter((c) => c.rubricId === s.rubricId),
  }));

  const ratings = await db.getAllAsync<RatingRow>(
    `SELECT ro.rating_id AS id, ro.rubric_id AS rubricId, rb.name AS rubricName,
            ro.visited_at AS visitedAt, ro.notes, ro.overall
     FROM rating_overall ro JOIN rubric rb ON rb.id = ro.rubric_id
     WHERE ro.restaurant_id = ? ORDER BY ro.visited_at DESC, ro.rating_id DESC`,
    id,
  );

  return { restaurant, summaries, ratings };
}

// ---------- Ratings ----------

export async function createRating(
  db: SQLiteDatabase,
  restaurantId: number,
  rubricId: number,
  scores: Record<number, number>,
  notes: string,
) {
  let ratingId = 0;
  await db.withTransactionAsync(async () => {
    const res = await db.runAsync(
      'INSERT INTO rating (restaurant_id, rubric_id, visited_at, notes) VALUES (?, ?, ?, ?)',
      restaurantId,
      rubricId,
      new Date().toISOString(),
      notes,
    );
    ratingId = res.lastInsertRowId;
    for (const [criterionId, score] of Object.entries(scores)) {
      await db.runAsync(
        'INSERT INTO criterion_score (rating_id, criterion_id, score) VALUES (?, ?, ?)',
        ratingId,
        Number(criterionId),
        score,
      );
    }
  });
  return ratingId;
}

export async function deleteRating(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM rating WHERE id = ?', id);
}

export function leaderboard(db: SQLiteDatabase, rubricId: number) {
  return db.getAllAsync<LeaderboardRow>(
    `SELECT rs.id AS restaurantId, rs.name, AVG(ro.overall) AS average, COUNT(ro.overall) AS count
     FROM rating_overall ro JOIN restaurant rs ON rs.id = ro.restaurant_id
     WHERE ro.rubric_id = ? AND ro.overall IS NOT NULL
     GROUP BY rs.id ORDER BY average DESC, count DESC`,
    rubricId,
  );
}
