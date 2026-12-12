// Local mock data. Replace with a real API later; screens only read through src/store.tsx.

export type Cuisine =
  | 'italian'
  | 'ramen'
  | 'mexican'
  | 'bakery'
  | 'burgers'
  | 'sushi'
  | 'indian'
  | 'chinese'
  | 'vietnamese';

/** Food styles, in "Most rated" order ("12 Food styles"). `places` is the mock city-wide count. */
export const CUISINES: { key: Cuisine; label: string; tile: 'red' | 'ink' | 'mustard' | 'pink' | 'teal' | 'stone'; places: number }[] = [
  { key: 'italian', label: 'Italian', tile: 'red', places: 128 },
  { key: 'mexican', label: 'Mexican', tile: 'mustard', places: 91 },
  { key: 'burgers', label: 'Burgers', tile: 'ink', places: 73 },
  { key: 'chinese', label: 'Chinese', tile: 'pink', places: 66 },
  { key: 'ramen', label: 'Ramen', tile: 'stone', places: 64 },
  { key: 'bakery', label: 'Bakery', tile: 'red', places: 57 },
  { key: 'indian', label: 'Indian', tile: 'ink', places: 52 },
  { key: 'sushi', label: 'Sushi', tile: 'mustard', places: 48 },
  { key: 'vietnamese', label: 'Pho', tile: 'pink', places: 41 },
];

export const styleOf = (c: Cuisine) => CUISINES.find((x) => x.key === c)!;

export const cuisineLabel = (c: Cuisine) =>
  ({
    italian: 'Italian',
    ramen: 'Ramen',
    mexican: 'Mexican',
    bakery: 'Bakery',
    burgers: 'Burgers',
    sushi: 'Sushi',
    indian: 'Indian',
    chinese: 'Chinese',
    vietnamese: 'Vietnamese',
  })[c];

export type Criterion = {
  id: string;
  label: string;
  hint: string;
  /** 1 = normal, 2 = counts double. */
  weight: 1 | 2;
};

export type Rubric = { cuisine: Cuisine; criteria: Criterion[] };

/** Scores you gave, keyed by criterion id (1–10). */
export type Scores = Record<string, number>;

/** A rubric keeps 2 to 6 criteria. */
export const MIN_CRITERIA = 2;
export const MAX_CRITERIA = 6;

const c = (id: string, label: string, hint: string, weight: 1 | 2 = 1): Criterion => ({ id, label, hint, weight });

/** Rubrics are named for the food you judge, not the cuisine: Pho, not Vietnamese. In this order on the Rubrics screen. */
export const RUBRIC_NAMES: Record<Cuisine, string> = {
  vietnamese: 'Pho',
  italian: 'Pizza',
  ramen: 'Ramen',
  mexican: 'Tacos',
  burgers: 'Burgers',
  sushi: 'Sushi',
  bakery: 'Bakery',
  indian: 'Curry',
  chinese: 'Dumplings',
};

export const RUBRIC_ORDER = Object.keys(RUBRIC_NAMES) as Cuisine[];

/**
 * Default rubric per food style ("3 · Screens", 08 Rubrics). Different foods care about different
 * things, so each starts with its own criteria; the first one counts double. They're copied into your
 * data on first launch and you can edit them; "Reset to default" brings these back.
 */
export const DEFAULT_RUBRICS: Record<Cuisine, Criterion[]> = {
  vietnamese: [
    c('broth', 'Broth', 'Depth, clarity, aroma', 2),
    c('noodles', 'Noodles', 'Bite, not mushy'),
    c('herbs', 'Herbs & garnish', 'Basil, lime, chili, sprouts'),
    c('beef', 'Beef & toppings', 'Tender, generous'),
  ],
  italian: [
    c('crust', 'Crust', 'Char, chew, structure', 2),
    c('sauce', 'Sauce', 'Bright, balanced'),
    c('cheese', 'Cheese', 'Melt, stretch, not greasy'),
    c('toppings', 'Toppings', 'Fresh, well-sourced'),
  ],
  ramen: [
    c('broth', 'Broth', 'Rich, layered, seasoned', 2),
    c('noodles', 'Noodles', 'Springy, holds up'),
    c('chashu', 'Chashu', 'Tender, well-rendered'),
    c('egg', 'Egg', 'Jammy, marinated'),
  ],
  mexican: [
    c('filling', 'Filling', 'Seasoned, tender, the star', 2),
    c('tortilla', 'Tortilla', 'Fresh, warm, pliable'),
    c('salsa', 'Salsa', 'Real heat and acidity'),
    c('value', 'Value', 'Worth what you paid'),
  ],
  burgers: [
    c('patty', 'Patty', 'Sear, seasoning, doneness', 2),
    c('bun', 'Bun', 'Soft, sturdy, toasted'),
    c('toppings', 'Toppings', 'Complements the patty'),
    c('fries', 'Fries', 'Crisp, hot, salted'),
  ],
  sushi: [
    c('fish', 'Fish', 'Fresh, clean, well chosen', 2),
    c('rice', 'Rice', 'Seasoned, body temperature'),
    c('knife', 'Knife work', 'Clean cuts, right size'),
    c('freshness', 'Freshness', 'Nothing tired'),
  ],
  bakery: [
    c('flake', 'Flake', 'Layers, shatter, crumb', 2),
    c('butter', 'Butter', 'Rich, real butter flavour'),
    c('sweetness', 'Sweetness', 'Balanced, not cloying'),
    c('freshness', 'Freshness', 'Baked today'),
  ],
  indian: [
    c('spice', 'Spice & depth', 'Layered, not just hot', 2),
    c('sauce', 'Sauce', 'Rich, well reduced'),
    c('bread', 'Bread & rice', 'Naan, dosa, biryani'),
    c('value', 'Value', 'Worth what you paid'),
  ],
  chinese: [
    c('filling', 'Filling', 'Juicy, seasoned', 2),
    c('wrapper', 'Wrapper', 'Thin, pleated, not gummy'),
    c('dip', 'Dipping sauce', 'Vinegar, chili, balance'),
    c('value', 'Value', 'Worth what you paid'),
  ],
};

/** One-tap suggestions on the edit screen ("Suggested for pho"). Shown only if not already in the rubric. */
const COMMON_SUGGESTIONS: Criterion[] = [
  c('spice', 'Spice', 'Heat that builds'),
  c('portion', 'Portion', 'Leaves you full'),
  c('value', 'Value', 'Worth what you paid'),
  c('service', 'Service', 'Pace, care, knowledge'),
  c('wait', 'Wait time', 'How long it took'),
  c('temperature', 'Temperature', 'Served as intended'),
];

export function suggestionsFor(cuisine: Cuisine, current: Criterion[]): Criterion[] {
  const pool = [...DEFAULT_RUBRICS[cuisine], ...COMMON_SUGGESTIONS];
  const seen = new Set(current.map((x) => x.label.toLowerCase()));
  const ids = new Set(current.map((x) => x.id));
  const out: Criterion[] = [];
  for (const s of pool) {
    if (seen.has(s.label.toLowerCase()) || ids.has(s.id)) continue;
    seen.add(s.label.toLowerCase());
    out.push({ ...s, weight: 1 });
  }
  return out;
}

export const defaultRubric = (cuisine: Cuisine): Rubric => ({
  cuisine,
  criteria: DEFAULT_RUBRICS[cuisine].map((x) => ({ ...x })),
});

/** "Broth counts double" / "Broth and Crust count double" / "Every criterion counts the same". */
export function weightNote(criteria: Criterion[]) {
  const doubled = criteria.filter((x) => x.weight === 2).map((x) => x.label);
  if (doubled.length === 0) return 'Every criterion counts the same';
  if (doubled.length === 1) return `${doubled[0]} counts double`;
  return `${doubled.slice(0, -1).join(', ')} and ${doubled[doubled.length - 1]} count double`;
}

/** "Broth ×2 · Noodles · Herbs · Beef" — first word of each, for compact summaries. */
export const rubricSummary = (criteria: Criterion[]) =>
  criteria.map((x) => `${x.label.split(/[ &]/)[0]}${x.weight === 2 ? ' ×2' : ''}`).join(' · ');

export type Restaurant = {
  id: string;
  name: string;
  cuisine: Cuisine;
  /** Shown instead of the cuisine name, e.g. "Deli". */
  cuisineLabel?: string;
  neighborhood: string;
  price: '$' | '$$' | '$$$' | '$$$$';
  /** Community Crtick score. */
  score: number;
  ratings: number;
  friendsRated: number;
  friendsAvg: number;
  milesAway: number;
};

export const RESTAURANTS: Restaurant[] = [
  { id: 'lilia', name: 'Lilia', cuisine: 'italian', neighborhood: 'Williamsburg', price: '$$$', score: 9.4, ratings: 312, friendsRated: 41, friendsAvg: 9.1, milesAway: 0.2 },
  { id: 'via-carota', name: 'Via Carota', cuisine: 'italian', neighborhood: 'West Village', price: '$$$', score: 8.7, ratings: 284, friendsRated: 33, friendsAvg: 8.8, milesAway: 2.1 },
  { id: 'dhamaka', name: 'Dhamaka', cuisine: 'indian', neighborhood: 'Lower East Side', price: '$$$', score: 9.1, ratings: 198, friendsRated: 22, friendsAvg: 9.0, milesAway: 1.6 },
  { id: 'pho-grand', name: 'Pho Grand', cuisine: 'vietnamese', neighborhood: 'Chinatown', price: '$', score: 8.7, ratings: 156, friendsRated: 19, friendsAvg: 8.7, milesAway: 0.4 },
  { id: 'los-tacos', name: 'Los Tacos No. 1', cuisine: 'mexican', neighborhood: 'Chelsea', price: '$', score: 8.6, ratings: 402, friendsRated: 28, friendsAvg: 8.5, milesAway: 1.2 },
  { id: 'russ', name: 'Russ & Daughters', cuisine: 'bakery', cuisineLabel: 'Deli', neighborhood: 'Lower East Side', price: '$$', score: 8.0, ratings: 221, friendsRated: 15, friendsAvg: 8.1, milesAway: 1.5 },
  { id: 'ivan', name: 'Ivan Ramen', cuisine: 'ramen', neighborhood: 'Lower East Side', price: '$$', score: 8.5, ratings: 177, friendsRated: 12, friendsAvg: 8.4, milesAway: 1.4 },
  { id: 'nami-nori', name: 'Nami Nori', cuisine: 'sushi', neighborhood: 'West Village', price: '$$', score: 8.5, ratings: 143, friendsRated: 17, friendsAvg: 8.6, milesAway: 2.3 },
  { id: 'jg-burger', name: 'Smashed', cuisine: 'burgers', neighborhood: 'Lower East Side', price: '$', score: 8.1, ratings: 96, friendsRated: 9, friendsAvg: 7.9, milesAway: 1.7 },
  { id: 'nom-wah', name: 'Nom Wah Tea Parlor', cuisine: 'chinese', neighborhood: 'Chinatown', price: '$', score: 8.2, ratings: 365, friendsRated: 24, friendsAvg: 8.3, milesAway: 0.5 },
  { id: 'librae', name: 'Librae Bakery', cuisine: 'bakery', neighborhood: 'East Village', price: '$', score: 8.7, ratings: 88, friendsRated: 11, friendsAvg: 8.9, milesAway: 1.1 },
  { id: 'hanoi-house', name: 'Hanoi House', cuisine: 'vietnamese', neighborhood: 'East Village', price: '$$', score: 8.4, ratings: 132, friendsRated: 9, friendsAvg: 8.5, milesAway: 1.3 },
  { id: 'pho-bang', name: 'Pho Bang', cuisine: 'vietnamese', neighborhood: 'Chinatown', price: '$', score: 8.1, ratings: 210, friendsRated: 7, friendsAvg: 8.0, milesAway: 0.6 },
  { id: 'saigon-shack', name: 'Saigon Shack', cuisine: 'vietnamese', neighborhood: 'Greenwich Village', price: '$', score: 7.6, ratings: 174, friendsRated: 5, friendsAvg: 7.4, milesAway: 1.9 },
  { id: 'lucali', name: 'Lucali', cuisine: 'italian', neighborhood: 'Carroll Gardens', price: '$$', score: 9.2, ratings: 356, friendsRated: 26, friendsAvg: 9.0, milesAway: 3.4 },
  { id: 'la-esquina', name: 'La Esquina', cuisine: 'mexican', neighborhood: 'SoHo', price: '$$', score: 7.9, ratings: 241, friendsRated: 10, friendsAvg: 7.8, milesAway: 0.9 },
  { id: 'cafe-china', name: 'Cafe China', cuisine: 'chinese', neighborhood: 'Midtown', price: '$$', score: 7.7, ratings: 120, friendsRated: 6, friendsAvg: 7.6, milesAway: 3.0 },
];

export const byId = (id: string) => RESTAURANTS.find((r) => r.id === id);

/** Weighted average on a 1–10 scale over the criteria you scored. */
export function rubricScore(criteria: Criterion[], s: Scores): number | null {
  let sum = 0;
  let weights = 0;
  for (const cr of criteria) {
    const v = s[cr.id];
    if (v == null) continue;
    sum += v * cr.weight;
    weights += cr.weight;
  }
  return weights ? Math.round((sum / weights) * 10) / 10 : null;
}

/**
 * Mock community average for one criterion at a restaurant: stable, close to the restaurant's score.
 * Stands in for an API until there is one.
 */
export function communityScore(r: Restaurant, criterionId: string) {
  let h = 0;
  for (const ch of r.id + criterionId) h = (h * 31 + ch.charCodeAt(0)) | 0;
  const jitter = ((Math.abs(h) % 13) - 7) / 10; // -0.7..+0.5, so most bars sit around the overall score
  return Math.round(Math.min(9.9, Math.max(1, r.score + jitter)) * 10) / 10;
}

export type Tier = 'Banger' | 'Solid' | 'Mid' | 'Flop';

export function tierFor(score: number): Tier {
  if (score >= 9) return 'Banger';
  if (score >= 7.5) return 'Solid';
  if (score >= 5.5) return 'Mid';
  return 'Flop';
}

export type FeedItem = {
  id: string;
  who: string;
  verb: 'ranked #1' | 'rated';
  ago: string;
  restaurantId: string;
  /** The friend's top criteria, as they named them in their own rubric. */
  highlights: [string, number][];
  score: number;
};

export const FEED: FeedItem[] = [
  { id: 'f1', who: 'Maya R.', verb: 'ranked #1', ago: '2h', restaurantId: 'lilia', highlights: [['Crust', 10], ['Sauce', 9], ['Cheese', 9]], score: 9.4 },
  { id: 'f2', who: 'Jon K.', verb: 'rated', ago: '5h', restaurantId: 'via-carota', highlights: [['Crust', 9], ['Sauce', 8], ['Toppings', 8]], score: 8.7 },
  { id: 'f3', who: 'Ade O.', verb: 'rated', ago: '6h', restaurantId: 'dhamaka', highlights: [['Spice', 10], ['Sauce', 9], ['Bread', 8]], score: 9.1 },
  { id: 'f4', who: 'Sam T.', verb: 'rated', ago: '1d', restaurantId: 'los-tacos', highlights: [['Filling', 9], ['Tortilla', 9], ['Salsa', 7]], score: 8.5 },
  { id: 'f5', who: 'Priya S.', verb: 'rated', ago: '1d', restaurantId: 'pho-grand', highlights: [['Broth', 10], ['Noodles', 8], ['Herbs', 9]], score: 9.0 },
  { id: 'f6', who: 'Leo M.', verb: 'rated', ago: '2d', restaurantId: 'nom-wah', highlights: [['Filling', 9], ['Wrapper', 8], ['Value', 9]], score: 8.4 },
];

/** Your own ranked list, best first, with the score you gave. Seed data. */
export const MY_LIST_SEED: { id: string; score: number }[] = [
  { id: 'lilia', score: 9.4 },
  { id: 'via-carota', score: 9.1 },
  { id: 'dhamaka', score: 8.9 },
  { id: 'pho-grand', score: 8.6 },
  { id: 'los-tacos', score: 8.5 },
  { id: 'russ', score: 8.0 },
];

export const WANT_TO_GO_SEED = ['ivan', 'nami-nori', 'librae'];

export const RECS = ['nom-wah', 'ivan', 'librae', 'nami-nori'];
