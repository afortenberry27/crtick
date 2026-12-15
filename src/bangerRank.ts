import { byId, dishKind } from './data';
import type { Banger } from './store';

/** Bangers only go head to head when they're the same dish in the same food style. */
export const bangerKey = (placeId: string, dish: string) => `${byId(placeId)?.cuisine ?? 'other'}:${dishKind(dish)}`;

/** Your other Bangers that this one can face. */
export function rivalsOf(placeId: string, bangers: Record<string, Banger>) {
  const mine = bangers[placeId];
  if (!mine) return [];
  const key = bangerKey(placeId, mine.dish);
  return Object.entries(bangers)
    .filter(([id, b]) => id !== placeId && byId(id) && bangerKey(id, b.dish) === key)
    .map(([id]) => id);
}

/** Where this place's Banger sits among the same dish, or null when there's nothing to compare. */
export function bangerStanding(placeId: string, bangers: Record<string, Banger>, ranks: Record<string, string[]>) {
  const b = bangers[placeId];
  if (!b) return null;
  const key = bangerKey(placeId, b.dish);
  const list = (ranks[key] ?? []).filter((id) => bangers[id] && bangerKey(id, bangers[id].dish) === key);
  const at = list.indexOf(placeId);
  if (at < 0 || list.length < 2) return null;
  return { rank: at + 1, of: list.length, kind: dishKind(b.dish) };
}
