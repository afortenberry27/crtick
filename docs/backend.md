# Crtick backend

Crtick's backend is a Supabase project: Postgres for the data, Supabase Auth for accounts, and
row level security so the app can talk to the database directly without a server of our own.

## Why Supabase

- One hosted service covers accounts, the database and (later) photo storage, with a free tier.
- It's plain Postgres. The schema, constraints and ranking logic live in SQL that any Postgres
  host can run, so there's no lock-in to a proprietary data model.
- No API server to deploy or keep up. The few multi-step operations (ranking, onboarding, feed)
  are Postgres functions called with `supabase.rpc`.

## Setup

1. Apply `supabase/migrations/*.sql` in order. They include the shared starter catalog of 18 Chicago
   restaurants (a couple per food style) to rate until real place search exists. No account gets
   any ratings or lists.
   With the Supabase CLI: `supabase db push` then `psql ... -f supabase/seed.sql`, or paste them
   into the dashboard's SQL editor.
2. Auth > Providers > Email: keep it on. Auth > Email Templates > Magic Link: include `{{ .Token }}`
   so the email carries a 6-digit code (the app signs in with a code, which avoids deep links).
3. Apple and Google sign-in (Auth > Providers): turn on Google with an OAuth client ID and secret
   from Google Cloud, and Apple with a Services ID, team ID, key ID and .p8 key from an Apple
   Developer account. Then add the redirect URLs under Auth > URL Configuration: `crtick://auth/callback`
   for the app, `exp://**` while testing in Expo Go, and the web URLs (the Vercel domain and
   `http://localhost:8081/`).
4. Copy `.env.example` to `.env` with the project URL and anon key (Project settings > API).
   For the Vercel web build, add the same two variables in Vercel's project settings.

## Testing the schema

`supabase/tests/behaviour.sql` checks sign-up, onboarding, rubrics, scoring, ranking, the feed and
the security rules on a plain Postgres:

```sh
createdb crtick_test
psql -d crtick_test -v ON_ERROR_STOP=1 -f supabase/tests/supabase_stub.sql \
  -f supabase/migrations/20261212000000_init.sql -f supabase/seed.sql -f supabase/tests/behaviour.sql
```

It ends with `ALL TESTS PASSED`.

## Data model

| Table | What it holds | Who can see it |
|---|---|---|
| `profiles` | One per account: username, name, city, favourite food styles, `onboarded_at` | Members |
| `cuisines`, `default_criteria` | The 9 food styles and their default rubrics | Members (read-only) |
| `user_rubrics` | Your edited rubric per food style. No row = default; reset deletes the row | You |
| `restaurants` | Places, keyed in routes by `slug` (e.g. `au-cheval`). Members can add places | Members |
| `ratings` | One per person per place: rubric snapshot, scores 1–10, server-computed `overall` | Members |
| `ranked_entries` | Your ranked list, gapless 1-based positions, changed only via functions | Members |
| `comparisons` | Each head-to-head answer | You |
| `want_to_go` | Saved places | You |
| `follows` | Who follows whom | Members |

Signed-out visitors can read nothing.

## App contract

The app calls the backend only through `src/api/index.ts`. Wrap the app in `AuthProvider`
(`src/auth.tsx`) and route on it:

- no `session` → sign in: `signInWithProvider('apple' | 'google')`, or `sendEmailCode(email)` then
  `verifyEmailCode(email, code)`. A new Apple/Google account's profile starts with the name and photo
  the provider shares.
- `needsOnboarding` → onboarding screens. Check names with `isUsernameAvailable` and finish with
  `completeOnboarding({ username?, displayName?, homeCity?, favoriteCuisines? })`. Every field is
  optional; one left out keeps what the profile has.

A new account starts blank: no ratings, ranked list, want-to-go, rubric edits or follows. Every
rubric is the default until the person edits it. The app shouldn't show seeded lists to a signed-in user.
- otherwise → the tabs

| Store action today | Backend call |
|---|---|
| `rubrics`, `setCriteria`, `resetRubric` | `getMyRubrics`, `saveRubric`, `resetRubric` |
| `saveScores` | `saveRating({ restaurantId, criteria, scores })` (send the rubric used) |
| `insertRanked(id, index, score)` | `insertRanked(restaurantId, index, score)` → `{ rank, score }` |
| `list` | `getRankedList()` |
| `wantToGo`, `toggleSaved` | `getWantToGo`, `setWantToGo(id, saved)` |
| `RESTAURANTS`, `byId` | `searchRestaurants`, `getRestaurants(ids)`, `getRestaurantBySlug` |
| `communityScore` | `getCriterionAverages(restaurantId)` |
| — | `recordComparison`, `deleteAccount` |

Restaurant ids from the backend are UUIDs; use `slug` in routes. The starter places are in Chicago,
so the app's New York mock ids no longer exist on the server.

## Not done yet

- Social features (feed, follows, friend stats). The tables and `getFeed` / `follow` exist but
  the app doesn't use them yet.

- Real place data (search any restaurant): a Supabase Edge Function in front of a places API
  such as Google Places, which needs an API key.
- Native Sign in with Apple button on iOS (`expo-apple-authentication`). The browser flow works
  today; App Store review expects the native one in an iOS release.
- Profile photos (Supabase Storage bucket).
