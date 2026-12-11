# crtick

A food app for simple reviews: score dishes at restaurants against a rubric for each dish type.

## Features

- **Rubrics per dish.** Each dish type (pizza, pho, tacos…) has its own criteria, weights and hints.
- **Editable defaults.** Pizza, Burger, Tacos, Pho, Ramen, Sushi and Coffee are seeded on first launch. They're
  ordinary rubrics you can rename, reweight or archive, and **Reset to default** brings back the original.
- **Ratings.** Score each criterion 1–10. The overall score is a weighted average and updates as you tap.
- **Restaurants.** Average score per dish, a per-criterion breakdown and visit history.
- **Leaderboard.** Best restaurants for each dish.

Data is stored on the device with SQLite (`expo-sqlite`). There's no account or server.

## Setup

First time only (installs Expo SDK packages at matching versions):

```sh
npm install expo@latest
npx expo install expo-router expo-sqlite expo-linking expo-constants expo-status-bar \
  react-native-safe-area-context react-native-screens react-dom react-native-web @expo/metro-runtime
npx expo install typescript @types/react -- --save-dev
```

Then:

```sh
npm install
npx expo start          # scan the QR code with Expo Go on your phone
npx expo start --web    # or open it in a browser
npm run typecheck
```

In a GitHub Codespace, run `npx expo start --tunnel` so Expo Go on your phone can reach it.

## How scoring works

- Overall = sum(score × weight) / sum(weight), on a 1–10 scale.
- Scores use the rubric's **current** weights, so editing a rubric updates past ratings' overall scores too.
- Removing a criterion that already has scores archives it (hidden, data kept) instead of deleting it.

## Layout

```
app/
  (tabs)/index.tsx        Restaurants list + add
  (tabs)/leaderboard.tsx  Best restaurants per dish
  (tabs)/rubrics.tsx      Rubric list, new rubric, restore archived
  restaurant/[id].tsx     Scores, criterion breakdown, history
  rubric/[id].tsx         Rubric editor, reset to default
  rate.tsx                Rate a dish
src/
  db.ts                   Schema, migrations, seeding, queries
  defaults.ts             Default rubrics
  score.ts                Weighted score
  ui.tsx                  Shared components and styles
```

## Deploy (web)

The repo is set up for Vercel: import it at vercel.com/new and keep the defaults. `vercel.json` runs `npm run build` (an Expo web export to `dist/`) and sends the cross-origin isolation headers that the in-browser SQLite database needs. Data in the web version is stored per browser.
