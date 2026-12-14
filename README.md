# Secret Menu

_Formerly Crtick. The repo, package name, URL scheme and storage keys still say `crtick` so links, sign-in redirects and saved data keep working._

Rate what you eat. Rank where you go. A restaurant rating app for iPhone, Android and the web, built with Expo (React Native).

The look comes from the Figma file "crtick" (v2): a Swiss foundation (6-column grid, Inter Black set flush left, flat ink, cream and signal red) with a vintage sticker layer on top (Shrikhand and Bungee type, starbursts, Banger/Solid/Mid/Flop tier stickers, hard shadows).

## What's in it

- **Welcome**: the wordmark drops in letter by letter and the two hero stickers float.
- **Onboarding** (4 steps, then "You're in"): sign up with Apple, Google or an emailed 6-digit code; pick at least 3 food styles; meet the rubric; rate your first spot. New accounts start completely blank.
- **Restaurant**: your score, tier and rank, and a 20-segment bar (half points) for each criterion you scored. Places you haven't rated show the rubric they'll be judged on.
- **Rate, step 1 (rubric)**: score each criterion from 1 to 10. Your score and tier sticker update as you tap.
- **Rate, step 2 (head to head)**: "Which did you prefer?" Each answer halves the range, so a list of n places takes about log2(n+1) comparisons. You can also skip, or pick "about the same".
- **Lists**: your ranked list (the place you just ranked flashes) and want to go, with an empty state that points you to your first rating.
- **Search**: browse by cuisine or search by name, neighborhood or cuisine.
- **You**: your stats, your rubrics, and Start over (clears this device and reruns setup).

The social feed is parked until the backend has friends and following.

### Rubrics you can edit

Different foods care about different things, so each food style has its own default rubric. For example, Pho starts with Broth (counts double), Noodles, Herbs & garnish, and Beef & toppings. Pizza starts with Crust (×2), Sauce, Cheese and Toppings. Open **You → Rubrics**, or **Edit rubric** while rating or on a food style page, to:

- drag criteria to reorder them, or move them up and down with a screen reader
- set a criterion to count once or double (×1 / ×2)
- remove a criterion, or add one from the suggestions with one tap ("Suggested for pho": Spice, Portion, Value…)
- add a custom criterion in the sheet: name, what to judge, weight
- reset to the default

A rubric keeps 2 to 6 criteria. Edits are a draft until you tap Save, and Cancel asks before throwing them away. Edited rubrics get a pink EDITED pill. The defaults and suggestions are in `src/data.ts`.

### Food styles

**Search → See all 9** opens the Food styles grid. You can sort it by most rated, A–Z, near me or my rubrics, and there's a tile for suggesting a new style. Each style has its own page with stats, the rubric it's judged on (plus an edit link), and your own ranking for that style, plus Near me and Want to go. The cuisine label on a restaurant page links to its style.

### Micro-interactions

All of them use React Native's `Animated` API, so they run on iOS, Android and the web without extra native setup. Entrances respect the system's reduce-motion setting.

- Buttons press down into their hard shadow, and the arrow nudges forward.
- The tab bar's red rule slides to the new tab and squashes on the way.
- Stickers slap on: they drop in large, overshoot and settle at their tilt. The tier sticker slaps again whenever your tier changes.
- Scores count up, and rubric bars fill segment by segment.
- The rubric cell you tap pops, with haptics on phones.
- In head to head, the card you pick punches forward, the pair drops away, the next pair deals in, and the "or" disc spins.
- On the result screen a starburst spins in. Then the Lists tab flashes the row you just ranked.
- Cuisine tiles wiggle their sticker when tapped. The search caret grows when the field is focused.

## Data

Restaurants are mock data in `src/data.ts` (no community scores or friend counts). Your list, want-to-go, scores, rubrics and onboarding picks are kept on the device with AsyncStorage (`src/store.tsx`). Sign-in during onboarding goes through `src/onboardingAuth.ts`, a local stand-in shaped like the Supabase `useAuth()` so it can be swapped in one place.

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
  onboarding/             signup, styles, rubric, first, done
  (tabs)/search.tsx       Search and browse by cuisine
  (tabs)/rate.tsx         Pick where you ate
  (tabs)/lists.tsx        Been / Want to go
  (tabs)/you.tsx          Stats and your rubrics
  restaurant/[id].tsx     Restaurant page
  rate/[id].tsx           Rate, step 1: rubric
  compare/[id].tsx        Rate, step 2: head to head, then the result
  rubrics.tsx             All rubrics (You → Rubrics)
  rubric/[cuisine].tsx    Edit a rubric, add-criterion sheet
  styles.tsx              Food styles grid
  style/[cuisine].tsx     One food style: stats, rubric, top spots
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
