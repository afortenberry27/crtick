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
  /** Starter menu suggestions for picking a Banger. You can always add your own dish. */
  dishes: string[];
  /** Sample crowd picks per dish, same order as `dishes`. Made up until the backend has social. */
  votes: number[];
  /** Why the crowd's Banger is the one to get. */
  blurb: string;
  neighborhood: string;
  price: '$' | '$$' | '$$$' | '$$$$';
  milesAway: number;
};

// Chicago starter places. Same slugs as the backend seed (supabase/migrations/20261215000000_chicago_starter_restaurants.sql).
export const RESTAURANTS: Restaurant[] = [
  { id: 'monteverde', name: 'Monteverde', cuisine: 'italian', neighborhood: 'West Loop', price: '$$$', milesAway: 1.2, dishes: ['Cacio whey pepe', 'Wagyu meatballs', 'Ragù alla Napoletana', 'Burrata'], votes: [16, 5, 3, 1], blurb: 'Whey instead of water, so it’s extra creamy. Order two.' },
  { id: 'osteria-langhe', name: 'Osteria Langhe', cuisine: 'italian', neighborhood: 'Logan Square', price: '$$$', milesAway: 4.1, dishes: ['Plin', 'Tajarin', 'Vitello tonnato', 'Hazelnut cake'], votes: [14, 6, 2, 1], blurb: 'Tiny pinched ravioli in butter and sage.' },
  { id: 'pho-777', name: 'Pho 777', cuisine: 'vietnamese', neighborhood: 'Uptown', price: '$', milesAway: 6.8, dishes: ['Pho tái', 'Pho đặc biệt', 'Bún bò Huế', 'Spring rolls'], votes: [19, 9, 3, 1], blurb: 'Rare beef, deep clean broth. Ask for extra basil.' },
  { id: 'carnitas-uruapan', name: 'Carnitas Uruapan', cuisine: 'mexican', neighborhood: 'Pilsen', price: '$', milesAway: 3.2, dishes: ['Carnitas by the pound', 'Chicharrón', 'Carnitas taco'], votes: [12, 4, 7], blurb: 'Get a pound, tortillas and salsa. Eat it right there.' },
  { id: 'taqueria-chingon', name: 'Taqueria Chingón', cuisine: 'mexican', neighborhood: 'Bucktown', price: '$', milesAway: 3.5, dishes: ['Al pastor taco', 'Carne asada taco', 'Elote'], votes: [15, 6, 3], blurb: 'Off the trompo with pineapple on top.' },
  { id: 'frontera-grill', name: 'Frontera Grill', cuisine: 'mexican', neighborhood: 'River North', price: '$$$', milesAway: 0.6, dishes: ['Mole poblano', 'Carne asada a la Oaxaqueña', 'Guacamole'], votes: [11, 5, 4], blurb: 'Dark, smoky, a little sweet. The reason to go.' },
  { id: 'loaf-lounge', name: 'Loaf Lounge', cuisine: 'bakery', neighborhood: 'Avondale', price: '$', milesAway: 5.4, dishes: ['Morning bun', 'Sourdough loaf', 'Chocolate croissant'], votes: [18, 4, 3], blurb: 'Sticky, cardamom-y, gone by 10.' },
  { id: 'hendrickx', name: 'Hendrickx Belgian Bread Crafter', cuisine: 'bakery', neighborhood: 'Streeterville', price: '$', milesAway: 0.9, dishes: ['Croissant', 'Liège waffle', 'Sourdough boule'], votes: [13, 5, 2], blurb: 'Shatters everywhere. Worth it.' },
  { id: 'ramen-san', name: 'Ramen-san', cuisine: 'ramen', neighborhood: 'River North', price: '$$', milesAway: 0.5, dishes: ['Tonkotsu ramen', 'Spicy miso ramen', 'Fried chicken buns'], votes: [12, 8, 2], blurb: 'Creamy pork broth, soft egg, late-night classic.' },
  { id: 'strings-ramen', name: 'Strings Ramen', cuisine: 'ramen', neighborhood: 'Chinatown', price: '$$', milesAway: 2.4, dishes: ['Hell ramen', 'Tonkotsu ramen', 'Gyoza'], votes: [14, 9, 3], blurb: 'Pick your heat level. Level 3 is plenty.' },
  { id: 'au-cheval', name: 'Au Cheval', cuisine: 'burgers', neighborhood: 'West Loop', price: '$$', milesAway: 1.4, dishes: ['Double cheeseburger', 'Fried bologna sandwich', 'Hash browns'], votes: [17, 3, 6], blurb: 'Add the egg and bacon. Expect a wait.' },
  { id: 'small-cheval', name: 'Small Cheval', cuisine: 'burgers', neighborhood: 'Wicker Park', price: '$', milesAway: 2.9, dishes: ['Cheeseburger', 'Fries', 'Milkshake'], votes: [10, 6, 2], blurb: 'Same patty, no wait, a patio.' },
  { id: 'kyoten', name: 'Kyōten', cuisine: 'sushi', neighborhood: 'Logan Square', price: '$$$$', milesAway: 4.3, dishes: ['Omakase', 'Uni nigiri', 'Otoro nigiri'], votes: [11, 6, 4], blurb: 'Book weeks ahead. Every piece is a moment.' },
  { id: 'sushi-san', name: 'Sushi-san', cuisine: 'sushi', neighborhood: 'River North', price: '$$$', milesAway: 0.4, dishes: ['Hand rolls', 'Spicy tuna roll', 'Salmon nigiri'], votes: [13, 7, 3], blurb: 'Crisp nori, warm rice, eaten in two bites.' },
  { id: 'superkhana', name: 'Superkhana International', cuisine: 'indian', neighborhood: 'Logan Square', price: '$$', milesAway: 4.0, dishes: ['Butter chicken calzone', 'Gobi Manchurian', 'Chili cheese toast'], votes: [15, 6, 2], blurb: 'Sounds silly, tastes perfect.' },
  { id: 'ghareeb-nawaz', name: 'Ghareeb Nawaz', cuisine: 'indian', cuisineLabel: 'Indian & Pakistani', neighborhood: 'West Ridge', price: '$', milesAway: 9.1, dishes: ['Chicken biryani', 'Chili chicken paratha', 'Mango lassi'], votes: [16, 5, 3], blurb: 'Huge plate, tiny price.' },
  { id: 'qing-xiang-yuan', name: 'Qing Xiang Yuan Dumplings', cuisine: 'chinese', neighborhood: 'Chinatown', price: '$', milesAway: 2.3, dishes: ['Lamb & coriander dumplings', 'Pork & chive dumplings', 'Pan-fried buns'], votes: [14, 8, 5], blurb: 'Juicy, herby, order a double.' },
  { id: 'minghin', name: 'MingHin Cuisine', cuisine: 'chinese', neighborhood: 'Chinatown', price: '$$', milesAway: 2.2, dishes: ['Har gow', 'Egg tarts', 'Salt & pepper shrimp'], votes: [12, 9, 4], blurb: 'Translucent wrappers, snappy shrimp.' },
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


export type Tier = 'Banger' | 'Solid' | 'Mid' | 'Flop';

export function tierFor(score: number): Tier {
  if (score >= 9) return 'Banger';
  if (score >= 7.5) return 'Solid';
  if (score >= 5.5) return 'Mid';
  return 'Flop';
}

/** Picked during onboarding ("What do you eat most?"). At least this many. */
export const MIN_PICKED_STYLES = 3;

/**
 * What kind of dish this is, so a Banger only goes head to head with the same dish (pho vs pho, never pho vs spring rolls).
 * Dishes you type yourself fall back to their own name, so "Hot honey pie" only meets another "Hot honey pie".
 */
const DISH_KINDS: [RegExp, string][] = [
  [/\bpho\b/i, 'pho'],
  [/ramen|mazemen|paitan|tonkotsu/i, 'ramen'],
  [/taco|al pastor/i, 'taco'],
  [/burger/i, 'burger'],
  [/croissant/i, 'croissant'],
  [/sourdough|loaf|boule|bread/i, 'bread'],
  [/morning bun|cardamom bun|cinnamon (bun|roll)|sticky bun/i, 'sweet bun'],
  [/dumpling|har gow|gyoza|pan-fried buns|xiao long/i, 'dumplings'],
  [/\bbao\b|\bbuns?\b/i, 'bao'],
  [/nigiri|omakase/i, 'nigiri'],
  [/\broll/i, 'rolls'],
  [/biryani/i, 'biryani'],
  [/cacio|plin|tajarin|ragù|ragu|pasta|spaghetti|mafaldini|rigatoni|tagliatelle|pappardelle/i, 'pasta'],
  [/pizza|\bpie\b/i, 'pizza'],
  [/carnitas/i, 'carnitas'],
  [/carne asada/i, 'carne asada'],
];

export function dishKind(dish: string): string {
  const d = dish.trim();
  for (const [re, kind] of DISH_KINDS) if (re.test(d)) return kind;
  return d.toLowerCase();
}

/** Sample dish photos (AI-generated stand-ins). Dishes without one keep the food sticker. */
export const DISH_PHOTOS: Record<string, number> = {
  'Cacio whey pepe': require('../assets/photos/cacio-e-pepe.jpg'),
  'Pho tái': require('../assets/photos/pho.jpg'),
  'Pho đặc biệt': require('../assets/photos/pho-dac-biet.jpg'),
  'Al pastor taco': require('../assets/photos/al-pastor-tacos.jpg'),
  'Tonkotsu ramen': require('../assets/photos/tonkotsu-ramen.jpg'),
  'Hell ramen': require('../assets/photos/hell-ramen.jpg'),
  Croissant: require('../assets/photos/croissant.jpg'),
  'Double cheeseburger': require('../assets/photos/double-cheeseburger.jpg'),
  'Otoro nigiri': require('../assets/photos/nigiri.jpg'),
  'Uni nigiri': require('../assets/photos/nigiri.jpg'),
  'Morning bun': require('../assets/photos/cardamom-bun.jpg'),
  Plin: require('../assets/photos/mafaldini.jpg'),
};

export type DishVote = { dish: string; votes: number; pct: number };

/** Dishes at a place with their share of picks, most picked first. Your own pick counts as one more vote. */
export function dishVotes(r: Restaurant, yours?: string): DishVote[] {
  const rows = r.dishes.map((dish, i) => ({ dish, votes: (r.votes[i] ?? 1) + (dish === yours ? 1 : 0) }));
  if (yours && !r.dishes.includes(yours)) rows.push({ dish: yours, votes: 1 });
  const total = rows.reduce((s, x) => s + x.votes, 0) || 1;
  return rows.map((x) => ({ ...x, pct: Math.round((x.votes / total) * 100) })).sort((a, b) => b.votes - a.votes);
}

/** The crowd's Banger: the most picked dish. */
export const crowdBanger = (r: Restaurant, yours?: string) => dishVotes(r, yours)[0];

export const totalVotes = (r: Restaurant, yours?: string) => dishVotes(r, yours).reduce((s, x) => s + x.votes, 0);
