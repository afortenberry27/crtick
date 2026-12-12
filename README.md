# Crtick

Rate what you eat. Rank where you go. A restaurant rating app for iPhone, Android and the web, built with Expo (React Native).

The look comes from the Figma file "crtick" (v2): a Swiss foundation (6-column grid, Inter Black set flush left, flat ink, cream and signal red) with a vintage sticker layer on top (Shrikhand and Bungee type, starbursts, Banger/Solid/Mid/Flop tier stickers, hard shadows).

## What's in it

- **Welcome**: the wordmark drops in letter by letter and the two hero stickers float.
- **Feed**: what friends rated, each with their top criteria.
- **Restaurant**: Crtick score, your rank, friends, and a bar for each criterion in the rubric for that food.
- **Rate, step 1 (rubric)**: score each criterion from 1 to 10. Your score and tier sticker update as you tap.
- **Rate, step 2 (head to head)**: "Which did you prefer?" Each answer halves the range, so a list of n places takes about log2(n+1) comparisons. You can also skip, or pick "about the same".
- **Lists**: your ranked list (the place you just ranked flashes), want to go, and recs.
- **Search**: browse by cuisine or search by name, neighborhood or cuisine.
- **You**: your stats and your rubrics.

### Rubrics you can edit

Different foods care about different things, so each cuisine has its own default rubric. Pho starts with broth depth, broth aroma, noodles, meat, herbs and value, and sushi starts with fish, rice, variety, presentation and value. In **You → Your rubrics**, or **Edit rubric** on a place or while rating, you can:

- rename a criterion and its hint
- set how much it counts (×1, ×2, ×3) and see its share of the score
- move criteria up or down
- remove one (with undo) or add a new one
- reset to the default

Changes save as you go and apply to every place of that cuisine. The defaults live in `src/data.ts` (`DEFAULT_RUBRICS`).

### Micro-interactions

All of them use React Native's `Animated` API, so they run on iOS, Android and the web without extra native setup. Entrances respect the system's reduce-motion setting.

- Buttons press down into their hard shadow, and the arrow nudges forward.
- The tab bar's red rule slides to the new tab and squashes on the way.
- Stickers slap on: they drop in large, overshoot and settle at their tilt. The tier sticker slaps again whenever your tier changes.
- Scores count up, and rubric bars fill one after another.
- The rubric cell you tap pops, with haptics on phones.
- In head to head, the card you pick punches forward, the pair drops away, the next pair deals in, and the "or" disc spins.
- On the result screen a starburst spins in. Then the Lists tab flashes the row you just ranked.
- Cuisine tiles wiggle their sticker when tapped. The search caret grows when the field is focused.

## Data

Restaurants, the feed and recs are mock data in `src/data.ts`. Your list, want-to-go, scores and rubrics are kept on the device with AsyncStorage (`src/store.tsx`). There's no account or server yet.

## Run it

```sh
npm install
npx expo start          # scan the QR code with Expo Go
npx expo start --web    # or open it in a browser
npm run typecheck
```

In a GitHub Codespace, run `npx expo start --tunnel` so Expo Go on your phone can reach it.

## Layout

```
app/
  index.tsx               Welcome
  (tabs)/feed.tsx         Feed
  (tabs)/search.tsx       Search and browse by cuisine
  (tabs)/rate.tsx         Pick where you ate
  (tabs)/lists.tsx        Been / Want to go / Recs
  (tabs)/you.tsx          Stats and your rubrics
  restaurant/[id].tsx     Restaurant page
  rate/[id].tsx           Rate, step 1: rubric
  compare/[id].tsx        Rate, step 2: head to head, then the result
  rubric/[cuisine].tsx    Rubric editor
src/
  theme.ts                Design tokens from Figma (palette, type, spacing, motion)
  data.ts                 Mock data, default rubrics, scoring
  store.tsx               App state and on-device saving
  motion.tsx              Animation building blocks (SlapIn, CountUp, Float, Spin…)
  components/             Stickers, controls, rows, tab bar, step bar
assets/food/              The 9 cuisine sticker illustrations, exported from Figma
```

## Deploy (web)

`vercel.json` runs `npm run build` (an Expo web export to `dist/`).
