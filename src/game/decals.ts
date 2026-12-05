import { Assets, Container, Rectangle, Sprite, Texture } from "pixi.js";
import { WORLD_SIZE } from "./config";
import { Rng } from "./rng";

/** How many of each ground decal a map scatters over its floor. */
export interface DecalCounts {
  tufts: number;
  pebbles: number;
}

interface Frame {
  kind: "tuft" | "pebble";
  x: number;
  y: number;
  w: number;
  h: number;
}

interface DecalSet {
  textures: Texture[];
  /** Draws a frame of median width at the kind's base width in world units. */
  scale: number;
}

/** World-unit width of a median tuft and a median pebble. */
const TUFT_W = 37;
const PEBBLE_W = 17;
/** Decals keep this far from the walls. */
const MARGIN = 60;

let tufts: DecalSet | null = null;
let pebbles: DecalSet | null = null;

/** Proof build: the atlas lives in the git-ignored .visuals folder, which only the dev server serves. If it is missing, the maps draw no decals. */
export async function loadGroundDecals(name: string): Promise<void> {
  const base = `/.visuals/assets/decals/${name}`;
  try {
    const { frames } = (await (await fetch(`${base}.json`)).json()) as { frames: Frame[] };
    const atlas = await Assets.load<Texture>({ src: `${base}.png`, data: { autoGenerateMipmaps: true } });
    const set = (kind: Frame["kind"], width: number): DecalSet => {
      const own = frames.filter((f) => f.kind === kind);
      const widths = own.map((f) => f.w).sort((a, b) => a - b);
      return {
        textures: own.map((f) => new Texture({ source: atlas.source, frame: new Rectangle(f.x, f.y, f.w, f.h) })),
        scale: width / widths[widths.length >> 1],
      };
    };
    tufts = set("tuft", TUFT_W);
    pebbles = set("pebble", PEBBLE_W);
  } catch {
    tufts = pebbles = null;
  }
}

/** Grass tufts and pebbles scattered over a map's floor, or null if no atlas loaded. Uses its own seeded RNG, so the decals never shift the match's random stream. */
export function buildGroundDecals(seed: number, counts: DecalCounts): Container | null {
  if (!tufts || !pebbles || !tufts.textures.length || !pebbles.textures.length) return null;
  const rng = new Rng(seed ^ 0x51ed270b);
  const layer = new Container();
  // The decals never move, so only the camera transform changes from frame to frame.
  layer.isRenderGroup = true;
  layer.interactiveChildren = false;
  const spot = () => rng.range(MARGIN, WORLD_SIZE - MARGIN);
  const near = (c: number, d: number) => Math.min(WORLD_SIZE - MARGIN, Math.max(MARGIN, c + d));

  for (let left = counts.pebbles; left > 0; ) {
    const cx = spot();
    const cy = spot();
    const n = Math.min(left, rng.next() < 0.3 ? 2 : 1);
    for (let i = 0; i < n; i++) {
      const s = new Sprite(rng.pick(pebbles.textures));
      s.anchor.set(0.5);
      s.position.set(near(cx, i * rng.range(-34, 34)), near(cy, i * rng.range(-34, 34)));
      const size = pebbles.scale * rng.range(0.6, 1.3);
      s.scale.set(size * (rng.next() < 0.5 ? -1 : 1), size);
      s.rotation = rng.range(-0.5, 0.5);
      layer.addChild(s);
    }
    left -= n;
  }

  // Tufts grow in loose clumps with bare lawn between them, so the scatter never reads as a repeating pattern.
  const grown: Sprite[] = [];
  for (let left = counts.tufts; left > 0; ) {
    const cx = spot();
    const cy = spot();
    const n = Math.min(left, rng.int(1, 4));
    for (let i = 0; i < n; i++) {
      const a = rng.range(0, Math.PI * 2);
      const d = i === 0 ? 0 : rng.range(46, 130);
      const size = tufts.scale * rng.range(0.75, 1.25);
      const s = new Sprite(rng.pick(tufts.textures));
      s.anchor.set(0.5, 1);
      s.position.set(near(cx, Math.cos(a) * d), near(cy, Math.sin(a) * d));
      s.scale.set(size * (rng.next() < 0.5 ? -1 : 1), size);
      grown.push(s);
    }
    left -= n;
  }
  // Tufts are drawn from the side, so one lower on the screen overlaps the one behind it.
  grown.sort((a, b) => a.y - b.y);
  for (const s of grown) layer.addChild(s);
  return layer;
}
