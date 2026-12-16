import { byId, crowdBanger, dishKind, RESTAURANTS } from './data';
import type { Banger } from './store';

/** Bangers only go head to head when they're the same dish in the same food style. */
export const bangerKey = (placeId: string, dish: string) => `${byId(placeId)?.cuisine ?? 'other'}:${dishKind(dish)}`;

/** A place's Banger as you see it: yours if you picked one, otherwise the crowd's. */
export function bangerOf(placeId: string, bangers: Record<string, Banger>) {
  const r = byId(placeId);
  if (!r) return '';
  return bangers[placeId]?.dish ?? crowdBanger(r).dish;
}

/** Other spots whose Banger is the same dish as this one's, so they can face it. */
export function rivalsOf(placeId: string, bangers: Record<string, Banger>) {
  const dish = bangerOf(placeId, bangers);
  if (!dish) return [];
  const key = bangerKey(placeId, dish);
  return RESTAURANTS.filter((r) => r.id !== placeId && bangerKey(r.id, bangerOf(r.id, bangers)) === key).map((r) => r.id);
}

/** Where this place's Banger sits among the same dish, or null when there's nothing to compare. */
export function bangerStanding(placeId: string, bangers: Record<string, Banger>, ranks: Record<string, string[]>) {
  const dish = bangerOf(placeId, bangers);
  if (!dish) return null;
  const key = bangerKey(placeId, dish);
  const list = (ranks[key] ?? []).filter((id) => byId(id) && bangerKey(id, bangerOf(id, bangers)) === key);
  const at = list.indexOf(placeId);
  if (at < 0 || list.length < 2) return null;
  return { rank: at + 1, of: list.length, kind: dishKind(dish) };
}
