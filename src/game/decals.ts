import { Assets, Container, Rectangle, Sprite, Texture } from "pixi.js";
import { WORLD_SIZE } from "./config";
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
  /** The most a decal turns either way, in radians. Defaults to 0. */
  rotate?: number;
  /** Where the decal can land, in world units. Each side defaults to the wall. */
  area?: { minX?: number; maxX?: number; minY?: number; maxY?: number };
}

/** The decal sheet that a map loads, and what it scatters from that sheet over its floor. */
export interface GroundDecals {
  /** File name, without extension, of the sheet in the map's decal folder. */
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

/** Proof build: the sheets live in the git-ignored .visuals folder, which only the dev server serves. A map whose sheet is missing draws no decals. `override` loads that sheet name for every map, and "none" loads nothing. */
export async function loadGroundDecals(maps: { id: string; groundDecals?: GroundDecals }[], override: string | null): Promise<void> {
  await Promise.all(
    maps.map(async (map) => {
      if (!map.groundDecals) return;
      const base = `/.visuals/assets/decals/${map.id}/${override ?? map.groundDecals.sheet}`;
      try {
        const res = await fetch(`${base}.json`);
        // The dev server answers a missing file with the app's HTML page.
        if (!res.ok || !res.headers.get("content-type")?.includes("json")) return;
        const { frames } = (await res.json()) as { frames: Frame[] };
        const atlas = await Assets.load<Texture>({ src: `${base}.png`, data: { autoGenerateMipmaps: true } });
        const kinds = new Map<string, FrameSet>();
        for (const kind of new Set(frames.map((f) => f.kind))) {
          const own = frames.filter((f) => f.kind === kind);
          const widths = own.map((f) => f.w).sort((a, b) => a - b);
          kinds.set(kind, {
            textures: own.map((f) => new Texture({ source: atlas.source, frame: new Rectangle(f.x, f.y, f.w, f.h) })),
            medianW: widths[widths.length >> 1],
          });
        }
        sheets.set(map.id, kinds);
      } catch {}
    }),
  );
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
    // Clumps with bare floor between them, so the scatter never reads as a repeating pattern.
    for (let left = k.count; left > 0; ) {
      const cx = rng.range(minX, maxX);
      const cy = rng.range(minY, maxY);
      const n = Math.min(left, rng.int(1, k.clump ?? 1));
      for (let i = 0; i < n; i++) {
        const a = rng.range(0, Math.PI * 2);
        const d = i === 0 ? 0 : rng.range(spreadLo, spreadHi);
        const size = scale * rng.range(sizeLo, sizeHi);
        const s = new Sprite(rng.pick(set.textures));
        s.anchor.set(0.5, base ? 1 : 0.5);
        s.position.set(clamp(cx + Math.cos(a) * d, minX, maxX), clamp(cy + Math.sin(a) * d, minY, maxY));
        s.scale.set(size * (rng.next() < 0.5 ? -1 : 1), size);
        if (k.rotate) s.rotation = rng.range(-k.rotate, k.rotate);
        (base ? standing : flat).push(s);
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
