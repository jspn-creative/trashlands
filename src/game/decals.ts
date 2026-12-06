import { Container, Rectangle, Sprite, Texture } from "pixi.js";
import { WORLD_SIZE } from "./config";
import { artSources, loadImage, loadJson } from "./groundArt";
import { Rng } from "./rng";

/** One kind of small ground drawing, for example a grass tuft, a pebble, or a shell. */
export interface DecalKind {
  /** The `kind` of the frames in the sheet's JSON file. */
  kind: string;
  /** How many the map scatters. */
  count: number;
  /** World-unit width of a frame of median width. */
  width: number;
  /** Size varies by this factor range. Defaults to 0.75 to 1.25. */
  size?: [number, number];
  /** "base" is for a thing drawn from the side that stands up, such as a tuft: it sits on its bottom edge and overlaps the ones behind it. "flat" is for a thing seen from above, such as a pebble. Defaults to "flat". */
  stance?: "base" | "flat";
  /** The most that grow together in one clump. Defaults to 1, which scatters each one alone. */
  clump?: number;
  /** How far a clump member sits from the clump's first one, in world units. Defaults to 40 to 120. */
  spread?: [number, number];
  /** Sets even spacing in place of clumps. A spot closer than a third of the gap to another decal of this kind is never used, and the chance to use a spot rises with that distance until it is certain at the full gap. In world units. */
  gap?: number;
  /** How likely a spot is to hold this decal, from 0 to 1, so a map can grow more in some areas than in others. Only read together with `gap`. */
  density?: (x: number, y: number) => number;
  /** The most a decal turns either way, in radians. Defaults to 0. */
  rotate?: number;
  /** How solid the decal is, from 0 to 1. A low value sinks a decal into the ground, so it does not read as something to eat. Defaults to 1. */
  alpha?: number;
  /** A color that multiplies the decal's own colors, for example a blue-grey for a thing under water. Defaults to none. */
  tint?: number;
  /** Where the decal can land, in world units. Each side defaults to the wall. */
  area?: { minX?: number; maxX?: number; minY?: number; maxY?: number };
}

/** The decal sheet that a map loads, and what it scatters from that sheet over its floor. */
export interface GroundDecals {
  /** File name, without extension, of the sheet's JSON and image files in the map's art folder. */
  sheet: string;
  kinds: DecalKind[];
}

interface Frame {
  kind: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface FrameSet {
  textures: Texture[];
  medianW: number;
}

/** Decals keep this far from the walls. */
const MARGIN = 60;

/** Loaded sheets by map id: each kind's frames. */
const sheets = new Map<string, Map<string, FrameSet>>();

/** Loads each map's decal sheet: a JSON list of frames and an image, from the first place in `artSources` that has the JSON file. A map whose sheet is missing or broken draws no decals. `override` (dev only) loads that sheet name for every map, and "none" loads nothing. */
export async function loadGroundDecals(maps: { id: string; groundDecals?: GroundDecals }[], override: string | null = null): Promise<void> {
  if (override === "none") return;
  await Promise.all(
    maps.map(async (map) => {
      if (!map.groundDecals) return;
      const name = override ?? map.groundDecals.sheet;
      try {
        for (const { dir, image } of artSources(map.id, "decals")) {
          const sheet = await loadJson<{ frames: Frame[] }>(`${dir}/${name}.json`);
          if (!sheet) continue;
          const atlas = await loadImage(`${dir}/${name}.${image}`);
          if (atlas) sheets.set(map.id, framesOf(atlas, sheet.frames));
          return;
        }
      } catch {}
    }),
  );
}

/** The sheet's frames, grouped by kind. */
function framesOf(atlas: Texture, frames: Frame[]): Map<string, FrameSet> {
  const kinds = new Map<string, FrameSet>();
  for (const kind of new Set(frames.map((f) => f.kind))) {
    const own = frames.filter((f) => f.kind === kind);
    const widths = own.map((f) => f.w).sort((a, b) => a - b);
    kinds.set(kind, {
      textures: own.map((f) => new Texture({ source: atlas.source, frame: new Rectangle(f.x, f.y, f.w, f.h) })),
      medianW: widths[widths.length >> 1],
    });
  }
  return kinds;
}

/** The map's decals scattered over its floor, or null if its sheet did not load. Uses its own seeded RNG, so the decals never shift the match's random stream. */
export function buildGroundDecals(mapId: string, seed: number, spec: GroundDecals): Container | null {
  const sheet = sheets.get(mapId);
  if (!sheet) return null;
  const rng = new Rng(seed ^ 0x51ed270b);
  const layer = new Container();
  // The decals never move, so only the camera transform changes from frame to frame.
  layer.isRenderGroup = true;
  layer.interactiveChildren = false;
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

  const flat: Sprite[] = [];
  const standing: Sprite[] = [];
  for (const k of spec.kinds) {
    const set = sheet.get(k.kind);
    if (!set || !set.textures.length) continue;
    const minX = k.area?.minX ?? MARGIN;
    const maxX = k.area?.maxX ?? WORLD_SIZE - MARGIN;
    const minY = k.area?.minY ?? MARGIN;
    const maxY = k.area?.maxY ?? WORLD_SIZE - MARGIN;
    const [sizeLo, sizeHi] = k.size ?? [0.75, 1.25];
    const [spreadLo, spreadHi] = k.spread ?? [40, 120];
    const scale = k.width / set.medianW;
    const base = k.stance === "base";
    const add = (x: number, y: number) => {
      const size = scale * rng.range(sizeLo, sizeHi);
      const s = new Sprite(rng.pick(set.textures));
      s.anchor.set(0.5, base ? 1 : 0.5);
      s.position.set(x, y);
      s.scale.set(size * (rng.next() < 0.5 ? -1 : 1), size);
      if (k.rotate) s.rotation = rng.range(-k.rotate, k.rotate);
      if (k.alpha !== undefined) s.alpha = k.alpha;
      if (k.tint !== undefined) s.tint = k.tint;
      (base ? standing : flat).push(s);
    };
    if (k.gap) {
      const gap = k.gap;
      const near = spacing(gap);
      for (let n = 0; n < k.count; n++) {
        // Try a few spots. Take the first one that the spacing odds accept, or else the loneliest one of the tries.
        let bx = 0;
        let by = 0;
        let best = -1;
        for (let t = 0; t < 12; t++) {
          const x = rng.range(minX, maxX);
          const y = rng.range(minY, maxY);
          if (k.density && rng.next() >= k.density(x, y)) continue;
          const d = near.distance(x, y);
          if (d > best) {
            best = d;
            bx = x;
            by = y;
          }
          if (rng.next() < (d - gap / 3) / (gap - gap / 3)) break;
        }
        if (best < gap / 3) continue;
        near.add(bx, by);
        add(bx, by);
      }
      continue;
    }
    // Clumps with bare floor between them, so the scatter never reads as a repeating pattern.
    for (let left = k.count; left > 0; ) {
      const cx = rng.range(minX, maxX);
      const cy = rng.range(minY, maxY);
      const n = Math.min(left, rng.int(1, k.clump ?? 1));
      for (let i = 0; i < n; i++) {
        const a = rng.range(0, Math.PI * 2);
        const d = i === 0 ? 0 : rng.range(spreadLo, spreadHi);
        add(clamp(cx + Math.cos(a) * d, minX, maxX), clamp(cy + Math.sin(a) * d, minY, maxY));
      }
      left -= n;
    }
  }
  // A standing decal lower on the screen overlaps the one behind it.
  standing.sort((a, b) => a.y - b.y);
  for (const s of flat) layer.addChild(s);
  for (const s of standing) layer.addChild(s);
  return layer;
}

/** Finds how far a spot is from the nearest point added so far, up to `gap`. Points sit in a grid of cells one gap wide, so a lookup reads 9 cells. */
function spacing(gap: number) {
  const cols = Math.ceil(WORLD_SIZE / gap) + 1;
  const cells = new Map<number, number[]>();
  const key = (x: number, y: number) => Math.floor(y / gap) * cols + Math.floor(x / gap);
  return {
    add(x: number, y: number): void {
      const k = key(x, y);
      const cell = cells.get(k);
      if (cell) cell.push(x, y);
      else cells.set(k, [x, y]);
    },
    distance(x: number, y: number): number {
      let best = gap * gap;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const cell = cells.get(key(x + dx * gap, y + dy * gap));
          if (!cell) continue;
          for (let i = 0; i < cell.length; i += 2) best = Math.min(best, (cell[i] - x) ** 2 + (cell[i + 1] - y) ** 2);
        }
      }
      return Math.sqrt(best);
    },
  };
}
