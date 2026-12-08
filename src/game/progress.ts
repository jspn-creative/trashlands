import { MapSpec, MAPS } from "./maps";

/**
 * Map progress. Every timed match earns map points by placement, and the points unlock the maps in order. Zen earns none. The points never go down.
 *
 * The scale, with the `unlockAt` values in maps.ts (0, 10, 25, 45, 75):
 * - A 1st place unlocks map 2 in one match, and a last place in three.
 * - Each later map costs more: 15, 20, then 30 points. An average player earns about 6 points a match and needs 3, 3, then 5 more matches. A 1st place needs 2, 2, then 3, and a last place 4, 5, then 7.
 */
const PLACEMENT_POINTS = [10, 8, 7, 6, 5, 5, 4, 4];

/** The map points for a finished timed match. */
export function pointsForPlacement(placement: number): number {
  const i = Math.min(Math.max(placement, 1), PLACEMENT_POINTS.length) - 1;
  return PLACEMENT_POINTS[i];
}

export function mapUnlocked(map: MapSpec, progress: number): boolean {
  return progress >= map.unlockAt;
}

export interface NextUnlock {
  /** The next locked map, or null when every map is open. */
  map: MapSpec | null;
  /** Its number, counted from 1. */
  number: number;
  /** Points earned toward it since the last unlock, and the points that step needs. */
  have: number;
  need: number;
  /** have / need, from 0 to 1. 1 when every map is open. */
  fraction: number;
}

/** How far the player is toward the next map unlock. */
export function nextUnlock(progress: number): NextUnlock {
  const i = MAPS.findIndex((m) => progress < m.unlockAt);
  if (i < 0) return { map: null, number: MAPS.length, have: 0, need: 0, fraction: 1 };
  const from = MAPS[i - 1]?.unlockAt ?? 0;
  const need = MAPS[i].unlockAt - from;
  const have = progress - from;
  return { map: MAPS[i], number: i + 1, have, need, fraction: have / need };
}

/** The league that unlocked each map in an old save, by map id. */
const LEGACY_LEAGUE_GATE: Record<string, number> = { junkyard: 0, boardwalk: 2, deepend: 3, junkorbit: 4, scrapcity: 5 };

/** Old saves climbed a league ladder. This gives the map points that keep open every map that the old save had unlocked. */
export function progressFromLeague(bestLeague: number): number {
  let points = 0;
  for (const m of MAPS) if (bestLeague >= (LEGACY_LEAGUE_GATE[m.id] ?? Infinity)) points = Math.max(points, m.unlockAt);
  return points;
}
