// Shapes returned by the Crtick backend (supabase/migrations). Keep in step with the SQL.
import type { Criterion, Cuisine, Scores } from '../data';

export type Profile = {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  home_city: string | null;
  favorite_cuisines: Cuisine[];
  /** Null until onboarding is finished. */
  onboarded_at: string | null;
  created_at: string;
};

export type Price = '$' | '$$' | '$$$' | '$$$$';

/** A restaurant with community and friend stats (restaurant_cards). */
export type RestaurantCard = {
  id: string;
  /** Short id used in routes, e.g. "lilia". */
  slug: string;
  name: string;
  cuisine: Cuisine;
  cuisine_label: string | null;
  neighborhood: string | null;
  city: string | null;
  price: Price | null;
  lat: number | null;
  lng: number | null;
  /** Community average, null until someone rates it. */
  score: number | null;
  ratings: number;
  friends_rated: number;
  friends_avg: number | null;
};

export type Rating = {
  id: string;
  user_id: string;
  restaurant_id: string;
  /** The rubric used when rating, kept as it was then. */
  criteria: Criterion[];
  scores: Scores;
  overall: number;
  note: string | null;
  created_at: string;
  updated_at: string;
};

export type RankedEntry = { restaurant_id: string; position: number; score: number };

export type FeedEntry = {
  rating_id: string;
  created_at: string;
  user_id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  restaurant_id: string;
  restaurant_slug: string;
  restaurant_name: string;
  overall: number;
  /** The rater's rank for this place, or null if it isn't on their list. */
  rank: number | null;
  /** Top three criteria in the rater's own words: [label, score]. */
  highlights: [string, number][];
};

export type PersonSuggestion = {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  home_city: string | null;
  ratings: number;
};
