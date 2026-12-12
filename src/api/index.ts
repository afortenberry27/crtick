// Every call the app makes to the backend. Screens and the store use these, never supabase directly,
// so the contract lives in one place. Each function throws an ApiError on failure.
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import type { Criterion, Cuisine, Scores } from '../data';
import { supabase } from '../lib/supabase';
import type { FeedEntry, Profile, RankedEntry, Rating, RestaurantCard } from './types';

export * from './types';

export class ApiError extends Error {
  constructor(
    message: string,
    /** Postgres or auth error code, e.g. "23505" for a taken username. */
    public code?: string,
  ) {
    super(message);
  }
}

function check<R extends { data: unknown; error: { message: string; code?: string } | null }>(res: R): R['data'] {
  if (res.error) throw new ApiError(res.error.message, res.error.code);
  return res.data;
}

async function uid() {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new ApiError('Sign in first', 'not_signed_in');
  return id;
}

// ---- Sign in (email one-time code) ----------------------------------------

/** Emails a 6-digit code. Creates the account if it's new. */
export async function sendEmailCode(email: string) {
  check(await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } }));
}

export async function verifyEmailCode(email: string, code: string) {
  return check(await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' }));
}

export type OAuthProvider = 'apple' | 'google';

/** Where Apple/Google send people back. Add it to Supabase: Auth > URL Configuration > Redirect URLs. */
export const oauthRedirectUrl = () =>
  Platform.OS === 'web' ? `${window.location.origin}/` : Linking.createURL('auth/callback');

/**
 * Sign in with Apple or Google. Creates the account if it's new.
 * On web the page navigates away and comes back signed in, so this never resolves there.
 * In the app it opens a browser sheet and resolves once signed in, or with null if the person closed it.
 */
export async function signInWithProvider(provider: OAuthProvider) {
  const redirectTo = oauthRedirectUrl();
  if (Platform.OS === 'web') {
    check(await supabase.auth.signInWithOAuth({ provider, options: { redirectTo } }));
    return new Promise<never>(() => {});
  }
  const { url } = check(
    await supabase.auth.signInWithOAuth({ provider, options: { redirectTo, skipBrowserRedirect: true } }),
  );
  if (!url) throw new ApiError('Sign-in could not start', 'oauth_no_url');
  const result = await WebBrowser.openAuthSessionAsync(url, redirectTo);
  if (result.type !== 'success') return null;
  const params = new URL(result.url).searchParams;
  const error = params.get('error_description') ?? params.get('error');
  if (error) throw new ApiError(error, 'oauth_error');
  const code = params.get('code');
  if (!code) throw new ApiError('Sign-in did not finish', 'oauth_no_code');
  return check(await supabase.auth.exchangeCodeForSession(code));
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw new ApiError(error.message, error.code);
}

/** Permanently deletes the account and everything in it. */
export async function deleteAccount() {
  check(await supabase.rpc('delete_account'));
  await supabase.auth.signOut();
}

// ---- Profile and onboarding -------------------------------------------------

export async function getMyProfile(): Promise<Profile> {
  const id = await uid();
  return check(await supabase.from('profiles').select('*').eq('id', id).single()) as Profile;
}

export async function isUsernameAvailable(username: string): Promise<boolean> {
  return check(await supabase.rpc('username_available', { p_username: username })) as boolean;
}

/**
 * Finish onboarding. Every field is optional: leave one out to keep what the profile already has
 * (e.g. the name from Apple or Google), or pass '' to clear it.
 */
export async function completeOnboarding(
  input: { username?: string; displayName?: string; homeCity?: string; favoriteCuisines?: Cuisine[] } = {},
): Promise<Profile> {
  return check(
    await supabase.rpc('complete_onboarding', {
      p_username: input.username ?? null,
      p_display_name: input.displayName ?? null,
      p_home_city: input.homeCity ?? null,
      p_favorite_cuisines: input.favoriteCuisines ?? null,
    }),
  ) as Profile;
}

export async function updateProfile(
  patch: Partial<Pick<Profile, 'username' | 'display_name' | 'avatar_url' | 'home_city' | 'favorite_cuisines'>>,
) {
  const id = await uid();
  check(await supabase.from('profiles').update(patch).eq('id', id));
}

// ---- Rubrics ----------------------------------------------------------------

/** Your edited rubrics, by cuisine. A cuisine that's missing uses its default (see DEFAULT_RUBRICS). */
export async function getMyRubrics(): Promise<Partial<Record<Cuisine, Criterion[]>>> {
  const rows = check(await supabase.from('user_rubrics').select('cuisine, criteria')) as {
    cuisine: Cuisine;
    criteria: Criterion[];
  }[];
  return Object.fromEntries(rows.map((r) => [r.cuisine, r.criteria]));
}

export async function saveRubric(cuisine: Cuisine, criteria: Criterion[]) {
  const user_id = await uid();
  check(
    await supabase
      .from('user_rubrics')
      .upsert({ user_id, cuisine, criteria, updated_at: new Date().toISOString() }),
  );
}

/** "Reset to default": forget your edits for this cuisine. */
export async function resetRubric(cuisine: Cuisine) {
  const user_id = await uid();
  check(await supabase.from('user_rubrics').delete().eq('user_id', user_id).eq('cuisine', cuisine));
}

// ---- Restaurants ------------------------------------------------------------

export async function searchRestaurants(opts: { query?: string; cuisine?: Cuisine; limit?: number; offset?: number } = {}) {
  return check(
    await supabase.rpc('restaurant_cards', {
      p_query: opts.query?.trim() || null,
      p_cuisine: opts.cuisine ?? null,
      p_limit: opts.limit ?? 50,
      p_offset: opts.offset ?? 0,
    }),
  ) as RestaurantCard[];
}

export async function getRestaurants(ids: string[]) {
  if (!ids.length) return [];
  return check(await supabase.rpc('restaurant_cards', { p_ids: ids, p_limit: 100 })) as RestaurantCard[];
}

export async function getRestaurantBySlug(slug: string): Promise<RestaurantCard | null> {
  const row = check(await supabase.from('restaurants').select('id').eq('slug', slug).maybeSingle()) as { id: string } | null;
  if (!row) return null;
  return (await getRestaurants([row.id]))[0] ?? null;
}

/** Community average per criterion id at one place. */
export async function getCriterionAverages(restaurantId: string): Promise<Record<string, number>> {
  const rows = check(await supabase.rpc('restaurant_criteria', { p_restaurant_id: restaurantId })) as {
    criterion_id: string;
    avg_score: number;
  }[];
  return Object.fromEntries(rows.map((r) => [r.criterion_id, Number(r.avg_score)]));
}

// ---- Ratings and the ranked list --------------------------------------------

/** Save (or replace) your rating. The server computes `overall` from the rubric weights. */
export async function saveRating(input: { restaurantId: string; criteria: Criterion[]; scores: Scores; note?: string }) {
  const user_id = await uid();
  return check(
    await supabase
      .from('ratings')
      .upsert(
        { user_id, restaurant_id: input.restaurantId, criteria: input.criteria, scores: input.scores, note: input.note ?? null },
        { onConflict: 'user_id,restaurant_id' },
      )
      .select()
      .single(),
  ) as Rating;
}

export async function getMyRatings(): Promise<Rating[]> {
  const id = await uid();
  return check(await supabase.from('ratings').select('*').eq('user_id', id)) as Rating[];
}

/** A ranked list, best first. Defaults to yours. */
export async function getRankedList(userId?: string): Promise<RankedEntry[]> {
  const id = userId ?? (await uid());
  return check(
    await supabase.from('ranked_entries').select('restaurant_id, position, score').eq('user_id', id).order('position'),
  ) as RankedEntry[];
}

/**
 * Put a place at `index` (0 = best) in your list after the head-to-head comparisons.
 * Returns the 1-based rank and the score after it's fitted between its neighbours.
 */
export async function insertRanked(restaurantId: string, index: number, score: number) {
  const rows = check(
    await supabase.rpc('insert_ranked', { p_restaurant_id: restaurantId, p_index: index, p_score: score }),
  ) as { rank: number; score: number }[];
  return { rank: rows[0].rank, score: Number(rows[0].score) };
}

export async function removeRanked(restaurantId: string) {
  check(await supabase.rpc('remove_ranked', { p_restaurant_id: restaurantId }));
}

/** Record one head-to-head answer. */
export async function recordComparison(restaurantId: string, otherRestaurantId: string, preferredRestaurantId: string) {
  const user_id = await uid();
  check(
    await supabase.from('comparisons').insert({
      user_id,
      restaurant_id: restaurantId,
      other_restaurant_id: otherRestaurantId,
      preferred_restaurant_id: preferredRestaurantId,
    }),
  );
}

// ---- Want to go ---------------------------------------------------------------

export async function getWantToGo(): Promise<string[]> {
  const rows = check(
    await supabase.from('want_to_go').select('restaurant_id').order('created_at', { ascending: false }),
  ) as { restaurant_id: string }[];
  return rows.map((r) => r.restaurant_id);
}

export async function setWantToGo(restaurantId: string, saved: boolean) {
  const user_id = await uid();
  if (saved) {
    check(await supabase.from('want_to_go').upsert({ user_id, restaurant_id: restaurantId }));
  } else {
    check(await supabase.from('want_to_go').delete().eq('user_id', user_id).eq('restaurant_id', restaurantId));
  }
}

// ---- Friends and feed (later: the app has no social features yet) -------------

export async function follow(userId: string) {
  const follower_id = await uid();
  check(await supabase.from('follows').upsert({ follower_id, followee_id: userId }));
}

export async function unfollow(userId: string) {
  const follower_id = await uid();
  check(await supabase.from('follows').delete().eq('follower_id', follower_id).eq('followee_id', userId));
}

export async function getFollowing(): Promise<string[]> {
  const id = await uid();
  const rows = check(await supabase.from('follows').select('followee_id').eq('follower_id', id)) as { followee_id: string }[];
  return rows.map((r) => r.followee_id);
}

/** Ratings from people you follow, newest first. Pass the last item's created_at to load more. */
export async function getFeed(opts: { limit?: number; before?: string } = {}) {
  const rows = check(
    await supabase.rpc('feed', { p_limit: opts.limit ?? 30, p_before: opts.before ?? null }),
  ) as FeedEntry[];
  return rows.map((r) => ({ ...r, overall: Number(r.overall) }));
}
