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

export const CUISINES: { key: Cuisine; label: string; tile: 'red' | 'ink' | 'mustard' | 'pink' | 'teal' | 'stone'; places: number }[] = [
  { key: 'italian', label: 'Italian', tile: 'red', places: 128 },
  { key: 'vietnamese', label: 'Pho', tile: 'ink', places: 41 },
  { key: 'mexican', label: 'Mexican', tile: 'mustard', places: 91 },
  { key: 'bakery', label: 'Bakery', tile: 'pink', places: 57 },
  { key: 'ramen', label: 'Ramen', tile: 'teal', places: 38 },
  { key: 'burgers', label: 'Burgers', tile: 'stone', places: 64 },
  { key: 'sushi', label: 'Sushi', tile: 'red', places: 49 },
  { key: 'indian', label: 'Indian', tile: 'mustard', places: 33 },
  { key: 'chinese', label: 'Chinese', tile: 'ink', places: 72 },
];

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
  /** 1 = normal, 2 = counts double, 3 = counts triple. */
  weight: number;
};

export type Rubric = { cuisine: Cuisine; criteria: Criterion[] };

/** Scores you gave, keyed by criterion id (1–10). */
export type Scores = Record<string, number>;

const c = (id: string, label: string, hint: string, weight = 1): Criterion => ({ id, label, hint, weight });
const service = c('service', 'Service', 'Pace, care, knowledge');
const value = c('value', 'Value', 'Worth what you paid');

/**
 * Default rubric per food style. Different foods care about different things (broth for pho, rice for
 * sushi), so each starts with its own criteria. They're copied into your data on first launch and you
 * can rename, reweight, reorder, add or remove criteria; "Reset to default" brings these back.
 */
export const DEFAULT_RUBRICS: Record<Cuisine, Criterion[]> = {
  italian: [
    c('sauce', 'Sauce', 'Bright, balanced, clings', 2),
    c('pasta', 'Pasta & crust', 'Al dente bite, good char', 2),
    c('ingredients', 'Ingredients', 'Fresh, well-sourced'),
    service,
    value,
  ],
  ramen: [
    c('broth', 'Broth', 'Rich, layered, seasoned', 3),
    c('noodles', 'Noodles', 'Springy, holds up', 2),
    c('toppings', 'Toppings', 'Chashu, egg, garnish', 2),
    c('balance', 'Balance', 'Nothing overpowers'),
    value,
  ],
  mexican: [
    c('protein', 'Protein', 'Seasoned, tender, the star', 3),
    c('tortilla', 'Tortilla', 'Fresh, warm, pliable', 2),
    c('salsa', 'Salsa', 'Real heat and acidity', 2),
    c('freshness', 'Freshness', 'Crisp onion, cilantro'),
    value,
  ],
  bakery: [
    c('flavour', 'Flavour', 'Butter, sweetness, depth', 2),
    c('texture', 'Texture', 'Flake, crumb, crunch', 2),
    c('freshness', 'Freshness', 'Baked today, not tired', 2),
    value,
  ],
  burgers: [
    c('patty', 'Patty', 'Sear, seasoning, doneness', 3),
    c('bun', 'Bun', 'Soft, sturdy, toasted', 2),
    c('toppings', 'Toppings & sauce', 'Complements the patty', 2),
    c('juiciness', 'Juiciness', 'Rich, not greasy'),
    value,
  ],
  sushi: [
    c('fish', 'Fish', 'Fresh, clean, well cut', 3),
    c('rice', 'Rice', 'Seasoned, body temperature', 3),
    c('variety', 'Variety', 'Range of the selection'),
    c('presentation', 'Presentation', 'Care in assembly'),
    value,
  ],
  indian: [
    c('spice', 'Spice & depth', 'Layered, not just hot', 3),
    c('bread', 'Bread & rice', 'Naan, dosa, biryani', 2),
    c('texture', 'Texture', 'Crunch, tenderness'),
    service,
    value,
  ],
  chinese: [
    c('flavour', 'Flavour', 'Seasoning, wok hei', 3),
    c('texture', 'Texture', 'Dumpling skins, crisp', 2),
    c('temperature', 'Temperature', 'Served as intended'),
    service,
    value,
  ],
  vietnamese: [
    c('broth', 'Broth depth', 'Savory, long-simmered', 3),
    c('aroma', 'Broth aroma', 'Anise, charred onion, clear', 2),
    c('noodles', 'Noodles', 'Tender, not clumped', 2),
    c('meat', 'Meat', 'Rare steak, brisket, tendon', 2),
    c('herbs', 'Herbs & garnish', 'Basil, sprouts, lime'),
    value,
  ],
};

export const defaultRubric = (cuisine: Cuisine): Rubric => ({
  cuisine,
  criteria: DEFAULT_RUBRICS[cuisine].map((x) => ({ ...x })),
});

export const WEIGHT_LABEL: Record<number, string> = { 1: 'Normal', 2: 'Counts double', 3: 'Counts triple' };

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
  /** Dishes people pick as the Banger here, most picked first. */
  dishes: string[];
};

export const RESTAURANTS: Restaurant[] = [
  { id: 'lilia', name: 'Lilia', cuisine: 'italian', neighborhood: 'Williamsburg', price: '$$$', score: 9.4, ratings: 312, friendsRated: 41, friendsAvg: 9.1, milesAway: 0.2, dishes: ['Mafaldini', 'Sheep\'s milk agnolotti', 'Cacio e pepe fritelle'] },
  { id: 'via-carota', name: 'Via Carota', cuisine: 'italian', neighborhood: 'West Village', price: '$$$', score: 8.7, ratings: 284, friendsRated: 33, friendsAvg: 8.8, milesAway: 2.1, dishes: ['Insalata verde', 'Cacio e pepe', 'Svizzerina'] },
  { id: 'dhamaka', name: 'Dhamaka', cuisine: 'indian', neighborhood: 'Lower East Side', price: '$$$', score: 9.1, ratings: 198, friendsRated: 22, friendsAvg: 9.0, milesAway: 1.6, dishes: ['Goat neck biryani', 'Rabbit kaleji', 'Doodh puri'] },
  { id: 'pho-grand', name: 'Pho Grand', cuisine: 'vietnamese', neighborhood: 'Chinatown', price: '$', score: 8.7, ratings: 156, friendsRated: 19, friendsAvg: 8.7, milesAway: 0.4, dishes: ['Pho tái', 'Pho đặc biệt', 'Bánh xèo'] },
  { id: 'los-tacos', name: 'Los Tacos No. 1', cuisine: 'mexican', neighborhood: 'Chelsea', price: '$', score: 8.6, ratings: 402, friendsRated: 28, friendsAvg: 8.5, milesAway: 1.2, dishes: ['Adobada taco', 'Carne asada taco', 'Nopal quesadilla'] },
  { id: 'russ', name: 'Russ & Daughters', cuisine: 'bakery', cuisineLabel: 'Deli', neighborhood: 'Lower East Side', price: '$$', score: 8.0, ratings: 221, friendsRated: 15, friendsAvg: 8.1, milesAway: 1.5, dishes: ['Classic bagel & lox', 'Super Heebster', 'Chocolate babka'] },
  { id: 'ivan', name: 'Ivan Ramen', cuisine: 'ramen', neighborhood: 'Lower East Side', price: '$$', score: 8.5, ratings: 177, friendsRated: 12, friendsAvg: 8.4, milesAway: 1.4, dishes: ['Triple pork triple garlic mazemen', 'Shio ramen', 'Pork meatballs'] },
  { id: 'ippudo', name: 'Ippudo', cuisine: 'ramen', neighborhood: 'East Village', price: '$$', score: 8.3, ratings: 254, friendsRated: 14, friendsAvg: 8.2, milesAway: 1.3, dishes: ['Akamaru modern', 'Shiromaru classic', 'Pork buns'] },
  { id: 'nami-nori', name: 'Nami Nori', cuisine: 'sushi', neighborhood: 'West Village', price: '$$', score: 8.5, ratings: 143, friendsRated: 17, friendsAvg: 8.6, milesAway: 2.3, dishes: ['Spicy scallop temaki', 'Toro scallion temaki', 'Salmon tartare'] },
  { id: 'jg-burger', name: 'Smashed', cuisine: 'burgers', neighborhood: 'Lower East Side', price: '$', score: 8.1, ratings: 96, friendsRated: 9, friendsAvg: 7.9, milesAway: 1.7, dishes: ['Double smash', 'Bacon smash', 'Cheese fries'] },
  { id: 'nom-wah', name: 'Nom Wah Tea Parlor', cuisine: 'chinese', neighborhood: 'Chinatown', price: '$', score: 8.2, ratings: 365, friendsRated: 24, friendsAvg: 8.3, milesAway: 0.5, dishes: ['Original egg roll', 'Shrimp har gow', 'Turnip cake'] },
  { id: 'librae', name: 'Librae Bakery', cuisine: 'bakery', neighborhood: 'East Village', price: '$', score: 8.7, ratings: 88, friendsRated: 11, friendsAvg: 8.9, milesAway: 1.1, dishes: ['Date & halva croissant', 'Za\'atar croissant', 'Cardamom bun'] },
  { id: 'cafe-china', name: 'Cafe China', cuisine: 'chinese', neighborhood: 'Midtown', price: '$$', score: 7.7, ratings: 120, friendsRated: 6, friendsAvg: 7.6, milesAway: 3.0, dishes: ['Dan dan noodles', 'Tea-smoked duck', 'Chongqing chicken'] },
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
  { id: 'f1', who: 'Maya R.', verb: 'ranked #1', ago: '2h', restaurantId: 'lilia', highlights: [['Sauce', 10], ['Pasta', 9], ['Service', 9]], score: 9.4 },
  { id: 'f2', who: 'Jon K.', verb: 'rated', ago: '5h', restaurantId: 'via-carota', highlights: [['Sauce', 9], ['Pasta', 8], ['Value', 8]], score: 8.7 },
  { id: 'f3', who: 'Ade O.', verb: 'rated', ago: '6h', restaurantId: 'dhamaka', highlights: [['Spice', 10], ['Bread', 8], ['Service', 9]], score: 9.1 },
  { id: 'f4', who: 'Sam T.', verb: 'rated', ago: '1d', restaurantId: 'los-tacos', highlights: [['Protein', 9], ['Tortilla', 9], ['Salsa', 7]], score: 8.5 },
  { id: 'f5', who: 'Priya S.', verb: 'rated', ago: '1d', restaurantId: 'pho-grand', highlights: [['Broth', 10], ['Noodles', 8], ['Herbs', 9]], score: 9.0 },
  { id: 'f6', who: 'Leo M.', verb: 'rated', ago: '2d', restaurantId: 'nom-wah', highlights: [['Flavour', 9], ['Texture', 8], ['Value', 9]], score: 8.4 },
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

/** "Would you go back?" on your notes. */
export type GoBack = 'yes' | 'maybe' | 'no';

export const GO_BACK_LABEL: Record<GoBack, string> = { yes: 'Go back', maybe: 'Maybe', no: 'Once was enough' };

/** Your Banger at a place: the one thing you'd tell a friend to get there. */
export type Banger = { dish: string; why: string; at: number };

export type PlaceNotes = { text: string; goBack: GoBack | null };

/**
 * The word for a food style in "#1 of 2 ramen" and "ramen vs ramen". Bangers only go head to head within
 * one food style, so this follows the cuisine, not a place's own label (a deli still ranks with bakeries).
 */
export const dishWord = (c: Cuisine) => (CUISINES.find((x) => x.key === c)?.label ?? cuisineLabel(c)).toLowerCase();
