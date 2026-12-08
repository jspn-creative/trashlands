/** Local persistence: IndexedDB with a localStorage fallback (PRD §4.1). */

import { progressFromLeague } from "./progress";

export interface SaveData {
  /** Map points from timed matches. They unlock the maps (progress.ts). */
  progress: number;
  matchesPlayed: number;
  bestScore: number;
  sound: boolean;
  /** Looping background music (separate from the sound-effects toggle). */
  music: boolean;
  /** Stepped channel levels, 0..10 (0 = silent). Preserved across the on/off toggles. */
  soundVolume: number;
  musicVolume: number;
  /** Master mute from the home-screen corner button; overrides both channels without clobbering them. */
  muted: boolean;
  shake: boolean;
  installDismissed: boolean;
  /** Lifetime XP — unlocks are derived from this total (M3). */
  xp: number;
  /** Equipped cosmetics (ids from unlocks.ts; "" = default). */
  skin: string;
  trail: string;
  popStyle: string;
  /** Selected arena (id from maps.ts). */
  map: string;
  /** Lifetime stats (M3 stats page). */
  statTrash: number;
  statBlobsEaten: number;
  statTimesEaten: number;
  statZones: number;
  statBestCombo: number;
  statBiggestClass: number;
  /** Daily seeded run (M10) — all keyed to the current UTC day. */
  dailyDate: string;
  dailyBestScore: number;
  dailyDoneIds: string[];
  dailyStreak: number;
  /** Last day that counted toward the streak (may differ from dailyDate if today hasn't been played yet). */
  dailyLastStreakDate: string;
  /** Unlocked achievement ids (M11). */
  achievementsUnlocked: string[];
}

export const DEFAULT_SAVE: SaveData = {
  progress: 0,
  matchesPlayed: 0,
  bestScore: 0,
  sound: true,
  music: true,
  soundVolume: 10,
  musicVolume: 10,
  muted: false,
  shake: true,
  installDismissed: false,
  xp: 0,
  skin: "",
  trail: "",
  popStyle: "",
  map: "junkyard",
  statTrash: 0,
  statBlobsEaten: 0,
  statTimesEaten: 0,
  statZones: 0,
  statBestCombo: 1,
  statBiggestClass: 1,
  dailyDate: "",
  dailyBestScore: 0,
  dailyDoneIds: [],
  dailyStreak: 0,
  dailyLastStreakDate: "",
  achievementsUnlocked: [],
};

const DB_NAME = "trashlands";
const STORE = "kv";
const KEY = "save";
const LS_KEY = "trashlands-save";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function idbGet(): Promise<unknown> {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const req = db.transaction(STORE).objectStore(STORE).get(KEY);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }),
  );
}

function idbSet(value: SaveData): Promise<void> {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).put(value, KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      }),
  );
}

export async function loadSave(): Promise<SaveData> {
  let raw: unknown = null;
  try {
    raw = await idbGet();
  } catch {
    try {
      const s = localStorage.getItem(LS_KEY);
      raw = s ? JSON.parse(s) : null;
    } catch {
      raw = null;
    }
  }
  // Merge over defaults so new fields get sane values after updates.
  const src = typeof raw === "object" && raw ? (raw as Record<string, unknown>) : {};
  const save = { ...DEFAULT_SAVE, ...src };
  upgradeSave(save, src);
  return save;
}

/** Saves from before map progress kept a league ladder. Every map that such a save unlocked stays unlocked, and the league fields go away. `src` is the save as it was read or imported. */
export function upgradeSave(save: SaveData, src: Record<string, unknown>): void {
  if (typeof src.progress !== "number" && typeof src.bestLeague === "number") save.progress = progressFromLeague(src.bestLeague);
  const legacy = save as unknown as Record<string, unknown>;
  delete legacy.league;
  delete legacy.leaguePoints;
  delete legacy.bestLeague;
}

/** Fire-and-forget write; the game never blocks on saving. */
export function persistSave(data: SaveData): void {
  void idbSet(data).catch(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(data));
    } catch {
      // Storage unavailable (private mode quota, etc.) — play on without saves.
    }
  });
}
