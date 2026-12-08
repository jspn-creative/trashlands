import { Container, FillGradient, type FillInput, Graphics, Mesh, MeshGeometry, Sprite, Texture } from "pixi.js";
import { BackdropLayer, backdropArt, backdropChoice } from "./backdrop";
import { WORLD_SIZE } from "./config";
import { GroundDecals } from "./decals";
import { GRASS_LINE, GRASS_TUFTS, flattenPath, grassEdgeFit, mergeSpans, outsideSpans, rowSpans, spansToPolys } from "./grassEdge";
import { GroundTextures } from "./groundTexture";
import { Rng } from "./rng";

/** Where Boardwalk Dump's beach and water start (x coords). */
export const SHORE = { sandX: 2650, oceanX: WORLD_SIZE - 360 };

export type HazardKind = "wave" | "seagull" | "current" | "jelly" | "asteroid" | "ufo" | "compactor";

/**
 * Ground extends this far past the walls so the app background never peeks
 * through when a huge blob presses the camera against a world edge.
 */
const APRON = 2000;

export interface MapSpec {
  id: string;
  name: string;
  desc: string;
  /** The map points that unlock the map. Every timed match earns points, and progress.ts holds the scale. */
  unlockAt: number;
  /** How sharp the rival bots play here, from 0 to MAX_BOT_TIER in bots.ts. A later map has sharper bots. */
  botTier: number;
  zoneNames: string[];
  hazards: HazardKind[];
  /** Trash and zones never spawn beyond this x (keeps them off the ocean). */
  spawnMaxX: number;
  /** Low-traction movement (Junk Orbit): steering responds sluggishly, so blobs skid and drift. */
  drift?: boolean;
  /** Once-per-match map-wide event: a huge score bonus contested by every blob (M9). */
  goldenDumpster?: boolean;
  /** Small drawings from a generated sheet, scattered over the ground. */
  groundDecals?: GroundDecals;
  /** The repeating grain textures that the map offers. The game draws the default one over the ground inside the walls. */
  groundTexture?: GroundTextures;
  /** Draws the ground into the returned Graphics, which sits under the grain texture. A map can draw ground that the grain must not cover into `above`, which the game adds over the grain. */
  buildGround(rng: Rng, above?: Graphics): Graphics;
  /** Far layers that the game draws under the ground and moves less than the play area, so they read as far away. A map with a backdrop leaves its ground clear where the backdrop shows. Never draws from the match's `Rng`. */
  buildBackdrop?(): BackdropLayer[];
}

export const MAPS: MapSpec[] = [
  {
    id: "junkyard",
    name: "Junkyard Park",
    desc: "The classic — no hazards",
    unlockAt: 0,
    botTier: 0,
    zoneNames: [
      "Picnic Spot",
      "Playground",
      "Duck Pond",
      "Parking Lot",
      "Flower Bed",
      "Food Court",
      "Campsite",
      "Old Fountain",
    ],
    hazards: [],
    spawnMaxX: WORLD_SIZE - 80,
    // Tuft sheets that the user kept. `decals` holds tufts as brush strokes with no outline. `tufts-flat` and `tufts-outlined` ship next to it as options. .planning/ground-variations.md lists where each one came from.
    groundDecals: {
      sheet: "decals",
      kinds: [
        // Small on purpose: a pebble near the size of trash reads as something to eat.
        { kind: "pebble", count: 600, width: 5, size: [0.6, 1.3], clump: 2, spread: [10, 34], rotate: 0.5 },
        { kind: "tuft", count: 1000, width: 22, stance: "base", gap: 130, density: junkyardTuftDensity },
      ],
    },
    // Grain options that the user rated 4 or better. .planning/ground-variations.md lists where each one came from.
    groundTexture: {
      default: "fine-grain",
      options: [
        { name: "fine-grain", tile: 620, strength: 1 },
        { name: "speckle", tile: 620, strength: 1 },
        { name: "meadow", tile: 620, strength: 1 },
        { name: "soft-blades", tile: 460, strength: 1 },
      ],
    },
    buildGround: buildJunkyard,
  },
  {
    id: "boardwalk",
    name: "Boardwalk Dump",
    desc: "Waves & seagulls",
    unlockAt: 10,
    botTier: 1,
    zoneNames: [
      "Tide Pools",
      "Pier End",
      "Snack Shack",
      "Volleyball Court",
      "Dune Path",
      "Lifeguard Post",
      "Arcade Alley",
      "Fishing Dock",
    ],
    hazards: ["wave", "seagull"],
    spawnMaxX: SHORE.oceanX - 60,
    // Few sprites, and only grass: tufts on the fairground grass, and dune grass on the sand next to the planks. The ground carries the rest of the look.
    groundDecals: {
      sheet: "decals",
      kinds: [
        { kind: "tuft", count: 600, width: 20, stance: "base", gap: 160, area: { maxX: SHORE.sandX - 260 }, density: boardwalkTuftDensity },
        // Dune grass grows thick in a band next to the boards and thins out toward the sea.
        { kind: "dune", count: 150, width: 30, stance: "base", gap: 46, area: { minX: SHORE.sandX + 34, maxX: SHORE.sandX + 150 } },
        { kind: "dune", count: 60, width: 28, stance: "base", gap: 100, area: { minX: SHORE.sandX + 150, maxX: SHORE.sandX + 340 } },
        { kind: "dune", count: 34, width: 26, stance: "base", gap: 180, area: { minX: SHORE.sandX + 340, maxX: SHORE.sandX + 760 } },
      ],
    },
    groundTexture: {
      default: "fine-grain",
      options: [{ name: "fine-grain", tile: 560, strength: 0.55 }],
    },
    buildGround: buildBoardwalk,
  },
  {
    id: "deepend",
    name: "The Deep End",
    desc: "Currents & jellyfish",
    unlockAt: 25,
    botTier: 2,
    zoneNames: [
      "Coral Garden",
      "Shipwreck",
      "Kelp Forest",
      "Anchor Point",
      "Eel Grotto",
      "Treasure Cove",
      "Diver's Ledge",
      "Tidal Flats",
    ],
    hazards: ["current", "jelly"],
    spawnMaxX: WORLD_SIZE - 80,
    groundDecals: {
      sheet: "decals",
      kinds: [
        // Sparse seagrass painted as brush strokes, half sunk into the water, in wavy beds: the odds of a tuft swing with a slow wave across the floor. No pebbles or shells, because small separate things on the floor read as trash.
        { kind: "seagrass", count: 200, width: 34, stance: "base", gap: 230, alpha: 0.6, density: (x, y) => 0.1 + 0.9 * (0.5 + 0.5 * Math.sin(x / 520 + Math.sin(y / 690) * 2.1)) ** 2 },
      ],
    },
    buildGround: buildDeepEnd,
  },
  {
    id: "junkorbit",
    name: "Junk Orbit",
    desc: "Asteroids, UFOs & drift",
    unlockAt: 45,
    botTier: 3,
    zoneNames: [
      "Satellite Wreck",
      "Debris Belt",
      "Solar Panel Field",
      "Escape Pod",
      "Comet Trail",
      "Scrapyard Ring",
      "Fuel Depot",
      "Meteor Crater",
    ],
    hazards: ["asteroid", "ufo"],
    spawnMaxX: WORLD_SIZE - 80,
    drift: true,
    buildGround: buildJunkOrbit,
    buildBackdrop: buildJunkOrbitBackdrop,
  },
  {
    id: "scrapcity",
    name: "Scrap City",
    desc: "Compactors & the Golden Dumpster",
    unlockAt: 75,
    botTier: 4,
    zoneNames: [
      "Scrapyard Gate",
      "Loading Dock",
      "Back Alley",
      "Rooftop Lot",
      "Compactor Row",
      "Freight Yard",
      "Overpass",
      "Salvage Block",
    ],
    hazards: ["compactor"],
    spawnMaxX: WORLD_SIZE - 80,
    goldenDumpster: true,
    groundDecals: {
      sheet: "decals",
      kinds: [
        { kind: "oil", count: 60, width: 46, size: [0.6, 1.2], rotate: 3.14, gap: 500, alpha: 0.35, density: scrapCityDensity(1, 0, 0) },
        { kind: "drip", count: 90, width: 8, size: [0.7, 1.2], gap: 220, alpha: 0.4, density: scrapCityDensity(1, 0, 0) },
      ],
    },
    // Both grains can go on either surface. The sidewalks use `concrete` and the streets use `grit`, which the user approved. The dev URL parameter `asphalt` switches the one on the streets.
    groundTexture: {
      default: "concrete",
      options: [
        { name: "concrete", tile: 600, strength: 0.6 },
        { name: "grit", tile: 600, strength: 0.6 },
      ],
      part: {
        default: "grit",
        options: [
          { name: "concrete", tile: 600, strength: 0.6 },
          { name: "grit", tile: 600, strength: 0.6 },
        ],
        area: scrapCityStreets,
      },
    },
    buildGround: buildScrapCity,
  },
];

export function mapById(id: string): MapSpec {
  return MAPS.find((m) => m.id === id) ?? MAPS[0];
}

/** Warm park ground: mow-stripes, dirt patches, grass tufts, pebbles, cracks, walled edge. The lawn, the stripes, and the lush patches go under the grain texture. The dirt patches and everything drawn after them go into `above`, so no grass marks show on the dirt. */
function buildJunkyard(rng: Rng, above?: Graphics): Graphics {
  const W = WORLD_SIZE;
  const g = new Graphics();
  const top = above ?? g;
  g.rect(-APRON, -APRON, W + APRON * 2, W + APRON * 2).fill(0xb5c078);

  // Diagonal mow-stripes give the field large-scale structure at any zoom.
  const stripe = 560;
  for (let i = -1; i < (W * 2) / stripe + 1; i += 2) {
    g.poly([i * stripe, 0, (i + 1) * stripe, 0, (i + 1) * stripe - W, W, i * stripe - W, W]).fill({
      color: 0xa9b56c,
      alpha: 0.5,
    });
  }

  // Soft patches: lush, darker grass, and spots that are worn down to bare dirt.
  junkyardPatches.length = 0;
  for (let i = 0; i < 90; i++) {
    const x = rng.range(0, W);
    const y = rng.range(0, W);
    const r = rng.range(60, 200);
    const squash = rng.range(0.55, 0.85);
    // The rest of a patch comes from its index, not from the match's random stream, so the stream stays the same length as before.
    const own = new Rng(i * 7919 + 13);
    groundPatch(g, own, x, y, r * 1.9, squash, false);
    // Each lush patch has a dirt patch somewhere near it.
    const a = own.range(0, Math.PI * 2);
    const d = own.range(260, 620);
    const dx = Math.min(W - 120, Math.max(120, x + Math.cos(a) * d));
    const dy = Math.min(W - 120, Math.max(120, y + Math.sin(a) * d));
    groundPatch(top, own, dx, dy, r * own.range(0.9, 1.5), own.range(0.6, 0.9), true);
  }

  grassTufts(top, rng, 260, 30, W - 30);

  // Pebbles + cracks.
  for (let i = 0; i < 170; i++) {
    top.ellipse(rng.range(0, W), rng.range(0, W), rng.range(2.5, 6), rng.range(2, 4.5)).fill({
      color: rng.next() < 0.5 ? 0x9a9271 : 0xc9c2a2,
      alpha: 0.7,
    });
  }
  for (let i = 0; i < 26; i++) {
    let x = rng.range(100, W - 100);
    let y = rng.range(100, W - 100);
    top.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      x += rng.range(-70, 70);
      y += rng.range(-70, 70);
      top.lineTo(x, y);
    }
    top.stroke({ width: 3, color: 0x8f875a, alpha: 0.4 });
  }

  wall(top);
  return g;
}

/** The soft patches of the last Junkyard ground that was built. The tuft decals read them, so tufts grow thick on lush grass and thin on dirt. */
const junkyardPatches: { x: number; y: number; rx: number; ry: number; dirt: boolean }[] = [];

/** How likely a tuft is to grow at a spot in Junkyard Park, from 0 to 1. */
function junkyardTuftDensity(x: number, y: number): number {
  let density = 0.5;
  for (const p of junkyardPatches) {
    const dx = (x - p.x) / p.rx;
    const dy = (y - p.y) / p.ry;
    const d = dx * dx + dy * dy;
    if (p.dirt && d < 0.75) return 0.04;
    if (!p.dirt && d < 0.6) density = 1;
  }
  return density;
}

/** A fill that fades from a solid color in the middle of a shape to clear at its edge. Make one for each color, and share it between shapes. */
const fade = (r: number, g: number, b: number) =>
  new FillGradient({
    type: "radial",
    center: { x: 0.5, y: 0.5 },
    innerRadius: 0,
    outerCenter: { x: 0.5, y: 0.5 },
    outerRadius: 0.5,
    colorStops: [
      { offset: 0, color: `rgba(${r},${g},${b},1)` },
      { offset: 0.45, color: `rgba(${r},${g},${b},0.85)` },
      { offset: 1, color: `rgba(${r},${g},${b},0)` },
    ],
    textureSpace: "local",
  });
const DIRT_FADE = fade(190, 166, 118);
const LUSH_FADE = fade(134, 156, 82);

/** A soft patch of another ground color with a feathered, uneven edge: one main blob and two smaller ones that overlap it. Any map can use it. `own` shapes the patch, so pass an Rng that is not the match's. */
function featheredPatch(g: Graphics, own: Rng, x: number, y: number, rx: number, ry: number, fill: FillGradient, alpha: number): void {
  g.ellipse(x, y, rx, ry).fill({ fill, alpha });
  for (let k = 0; k < 2; k++) {
    const a = own.range(0, Math.PI * 2);
    const s = own.range(0.5, 0.75);
    g.ellipse(x + Math.cos(a) * rx * 0.55, y + Math.sin(a) * ry * 0.55, rx * s, ry * s).fill({ fill, alpha: alpha * 0.8 });
  }
}

/** A Junkyard patch of lush grass or bare dirt. A dirt patch also gets grit, and the tuft decals read where the patches are. */
function groundPatch(g: Graphics, own: Rng, x: number, y: number, rx: number, squash: number, dirt: boolean): void {
  const ry = rx * squash;
  junkyardPatches.push({ x, y, rx, ry, dirt });
  featheredPatch(g, own, x, y, rx, ry, dirt ? DIRT_FADE : LUSH_FADE, dirt ? 0.95 : 0.8);
  if (!dirt) return;
  // Grit: darker and lighter specks, thickest toward the middle of the patch.
  for (let k = 0; k < 34; k++) {
    const a = own.range(0, Math.PI * 2);
    const d = own.next() ** 0.8 * 0.72;
    g.ellipse(x + Math.cos(a) * d * rx, y + Math.sin(a) * d * ry, own.range(1.6, 4.4), own.range(1.3, 3.2)).fill({
      color: own.next() < 0.6 ? 0x9c8457 : 0xd9cba0,
      alpha: own.range(0.35, 0.7),
    });
  }
}

/** The soft patches of the last Boardwalk ground that was built. The tuft decals read them, so tufts grow thick on lush grass and stay off worn ground. */
const boardwalkPatches: { x: number; y: number; rx: number; ry: number; worn: boolean }[] = [];

/** How likely a fairground tuft is to grow at a spot on Boardwalk Dump, from 0 to 1. */
function boardwalkTuftDensity(x: number, y: number): number {
  let density = 0.3;
  for (const p of boardwalkPatches) {
    const dx = (x - p.x) / p.rx;
    const dy = (y - p.y) / p.ry;
    const d = dx * dx + dy * dy;
    if (p.worn && d < 1.3) return 0.02;
    if (!p.worn && d < 0.7) density = 1;
  }
  // Crowds wear the grass thin on the way up to the planks.
  return density * Math.max(0.25, Math.min(1, (SHORE.sandX - 260 - x) / 400));
}

/** The color stops of `softFade`: the color thins out over most of the radius. */
const softStops = (r: number, g: number, b: number) => [
  { offset: 0, color: `rgba(${r},${g},${b},1)` },
  { offset: 0.3, color: `rgba(${r},${g},${b},0.75)` },
  { offset: 0.65, color: `rgba(${r},${g},${b},0.3)` },
  { offset: 1, color: `rgba(${r},${g},${b},0)` },
];
/** Like `fade`, but the color thins out over most of the radius, so a large patch has no visible core or rim. */
const softFade = (r: number, g: number, b: number) =>
  new FillGradient({
    type: "radial",
    center: { x: 0.5, y: 0.5 },
    innerRadius: 0,
    outerCenter: { x: 0.5, y: 0.5 },
    outerRadius: 0.5,
    colorStops: softStops(r, g, b),
    textureSpace: "local",
  });
/** The same fade as `softFade`, laid in world space over one ellipse. A shape that is cut into pieces then still fades as one spot, where `softFade` would fade each piece on its own. */
const softSpot = (rgb: [number, number, number], x: number, y: number, rx: number, ry: number) =>
  new FillGradient({
    type: "radial",
    center: { x, y },
    innerRadius: 0,
    outerCenter: { x, y },
    outerRadius: Math.max(rx, ry),
    scale: Math.min(rx, ry) / Math.max(rx, ry),
    rotation: ry > rx ? Math.PI / 2 : 0,
    colorStops: softStops(...rgb),
    textureSpace: "global",
    textureSize: 64,
  });
const BW_LUSH = fade(140, 160, 92);
const BW_WORN = softFade(205, 190, 143);
const BW_SAND_VEIL = softFade(234, 219, 168);
const BW_SAND_LIGHT = softFade(243, 231, 190);
const BW_SAND_DARK = softFade(209, 188, 134);
const BW_PLANK_PALE = softFade(204, 168, 118);

/** `color` made lighter (positive `f`) or darker (negative `f`) by that fraction. */
function tone(color: number, f: number): number {
  const ch = (shift: number) => Math.min(255, Math.max(0, Math.round(((color >> shift) & 0xff) * (1 + f))));
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/** A Boardwalk worn spot: a large feathered patch of trodden ground with grains of sand blown in from the beach. It fades out slowly toward its edge. The tuft decals stay off it. */
function wornPatch(g: Graphics, own: Rng, x: number, y: number, r: number, ry: number, alpha: number): void {
  boardwalkPatches.push({ x, y, rx: r * 1.1, ry: ry * 1.1, worn: true });
  featheredPatch(g, own, x, y, r * 1.3, ry * 1.3, BW_WORN, alpha);
  for (let k = 0; k < r / 7; k++) {
    const a = own.range(0, Math.PI * 2);
    const d = own.next() ** 0.8 * 0.55;
    g.ellipse(x + Math.cos(a) * d * r, y + Math.sin(a) * d * ry, own.range(1.2, 2.8), own.range(1, 2.2)).fill(own.next() < 0.6 ? 0xddcd9c : 0xb8a67c);
  }
}

/** Beach arena: fairground grass → boardwalk planks → sand → surf → open water. The grass and its lush patches go under the grain texture. The worn patches, the planks, the sand, and the sea go into `above`, so the grass grain shows on none of them. The grass also runs under the left edge of the boards, and the boards are cut away there with an uneven edge, so the real grass and its grain show where it has grown over the wood. Detail that is new since the first version takes its numbers from its own Rng, so the match's random stream keeps the same length and order. */
function buildBoardwalk(rng: Rng, above?: Graphics): Graphics {
  const W = WORLD_SIZE;
  const { sandX, oceanX } = SHORE;
  const plankX = sandX - 200;
  const g = new Graphics();
  const top = above ?? g;
  const own = new Rng(5381);
  const fit = grassEdgeFit();
  // How far the grass may reach over the boards. The widest tuft reaches 88 units of its drawing.
  const reach = Math.max(60, fit.x + fit.scale * 88 + 12);

  // Fairground grass on the left, a touch more washed-out than the park. It runs a little under the boards.
  g.rect(-APRON, -APRON, plankX + reach + APRON, W + APRON * 2).fill(0xaeba7d);
  const stripe = 520;
  for (let i = -1; i < (W * 2) / stripe + 1; i += 2) {
    g.poly([
      i * stripe, 0,
      (i + 1) * stripe, 0,
      (i + 1) * stripe - W, W,
      i * stripe - W, W,
    ]).fill({ color: 0xa2ad70, alpha: 0.5 });
  }
  // Re-mask the stripes off the beach half (sand runs into the aprons too).
  g.rect(plankX + reach, -APRON, W - plankX - reach + APRON, W + APRON * 2).fill(0xe3d29b);

  // Lush patches, where the grass grows long and deeper green.
  boardwalkPatches.length = 0;
  for (let i = 0; i < 55; i++) {
    const p = new Rng(i * 6151 + 29);
    const x = p.range(60, plankX - 140);
    const y = p.range(60, W - 60);
    const rx = p.range(150, 360);
    const ry = rx * p.range(0.55, 0.85);
    boardwalkPatches.push({ x, y, rx, ry, worn: false });
    featheredPatch(g, p, x, y, rx, ry, BW_LUSH, 0.75);
  }
  grassTufts(g, rng, 150, 30, plankX - 40);

  // Worn sandy spots where the crowds walk.
  for (let i = 0; i < 40; i++) {
    const x = rng.range(0, plankX);
    const y = rng.range(0, W);
    const r = rng.range(50, 160);
    const ry = r * rng.range(0.5, 0.8);
    // Every other one shows, so the grass is not all worn. Its numbers are still drawn from the stream.
    if (i % 2 === 0) wornPatch(top, new Rng(i * 4271 + 7), Math.min(x, plankX - r * 1.3), y, r, ry, 0.7);
  }
  // Large worn spots on a loose staggered grid, so most views of the grass show one.
  for (let cy = 0; cy < 8; cy++) {
    for (let cx = 0; cx < 3; cx++) {
      const p = new Rng(cy * 977 + cx * 131 + 3);
      const r = p.range(150, 240);
      const ry = r * p.range(0.6, 0.85);
      const x = Math.min(plankX - r * 1.2, 260 + cx * 780 + (cy % 2) * 390 + p.range(-140, 140));
      wornPatch(top, p, x, 250 + cy * 530 + p.range(-150, 150), r, ry, 0.85);
    }
  }

  // Sand under the right end of the boards and the beach. It sits above the grain, like everything to the right of the grass.
  top.rect(sandX - 20, -APRON, W - sandX + 20 + APRON, W + APRON * 2).fill(0xe3d29b);

  // The left edge of the boards is straight, as on a real boardwalk. The user's grass strip runs down the whole edge, stacked, and the user's tufts grow over it at random places. Each shape is cut out of the boards, so the real grass and its grain show through.
  // The clumps of blades that the strip replaced drew numbers from `own`. The same draws are kept, so the boards that follow keep their tones and grain.
  for (let y = own.range(0, 60); y < W; y += own.range(90, 230)) {
    const len = own.range(30, 80);
    for (let by = y; by < y + len; by += own.range(5, 9)) {
      own.next();
      own.next();
    }
  }
  // Every shape is drawn at `fit.scale` of its drawing and moved `fit.x` onto the boards.
  const scaled = (polys: number[][]) => polys.map((p) => p.map((v) => v * fit.scale));
  const strip = scaled(flattenPath(GRASS_LINE));
  // The strip repeats from row 57 to row 806 of the drawing. Its edge has the same place and slope at both rows, so the copies join with no step.
  const stripTop = 57 * fit.scale;
  const stripRepeat = 749 * fit.scale;
  const tuftShapes = GRASS_TUFTS.map((d) => scaled(flattenPath(d)));
  const tuftHeights = [188.2 * fit.scale, 180.2 * fit.scale];
  const tufts: { shape: number[][]; y: number; h: number }[] = [];
  const tuftRng = new Rng(7243);
  for (let y = tuftRng.range(-60, 160); y < W; y += tuftRng.range(260, 560)) {
    const k = tuftRng.int(0, tuftShapes.length - 1);
    tufts.push({ shape: tuftShapes[k], y, h: tuftHeights[k] });
  }
  // The left side of a shape joins the field grass, so a span that starts there runs on to the left.
  const place = (spans: number[]) => spans.map((x, i) => (i % 2 === 0 && x < 1 ? plankX - 60 : plankX + fit.x + x));
  // The grass is sampled in thin rows, about one unit of the drawing tall, so small blades keep their shape at a small scale. `grass[r]` holds the spans of grass over the row from y = r * step to (r + 1) * step.
  const rowsPerUnit = Math.max(1, Math.ceil(1 / fit.scale));
  const step = 1 / rowsPerUnit;
  const rows = W * rowsPerUnit;
  const grass: number[][] = [];
  for (let r = 0; r < rows; r++) {
    const ym = (r + 0.5) * step;
    const spans = place(rowSpans(strip, stripTop + (((ym % stripRepeat) + stripRepeat) % stripRepeat)));
    for (const t of tufts) if (ym > t.y && ym < t.y + t.h) spans.push(...place(rowSpans(t.shape, ym - t.y)));
    grass.push(mergeSpans(spans));
  }
  const grassAt = (y: number) => grass[Math.min(rows - 1, Math.max(0, Math.floor(y * rowsPerUnit)))];
  // The point where the grass ends at row y.
  const edge = (y: number) => {
    const s = grassAt(y);
    return Math.max(plankX, s.length ? s[s.length - 1] : plankX);
  };
  /** The farthest point of the grass on any row from `y0` to `y1`, so a line drawn across those rows starts clear of it. */
  const edgeOver = (y0: number, y1: number) => {
    let x = plankX;
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1) + 1; y += step) x = Math.max(x, edge(y));
    return x;
  };
  /** Fills a polygon on the boards, but not where the grass lies over them. */
  const fillBoards = (poly: number[], fill: FillInput) => {
    let y0 = Infinity;
    let y1 = -Infinity;
    for (let k = 1; k < poly.length; k += 2) {
      y0 = Math.min(y0, poly[k]);
      y1 = Math.max(y1, poly[k]);
    }
    const r0 = Math.max(0, Math.floor(y0 * rowsPerUnit));
    const r1 = Math.min(rows, Math.ceil(y1 * rowsPerUnit));
    for (const p of spansToPolys(r0, r1, step, (r) => {
      const inside = rowSpans([poly], (r + 0.5) * step);
      const out: number[] = [];
      for (let k = 0; k < inside.length; k += 2) out.push(...outsideSpans(grass[r], inside[k], inside[k + 1]));
      return out;
    })) top.poly(p).fill(fill);
  };
  const rectOnBoards = (x0: number, y0: number, x1: number, y1: number, fill: FillInput) => fillBoards([x0, y0, x1, y0, x1, y1, x0, y1], fill);
  /** An ellipse on the boards. One that may touch the grass is cut where the grass lies. A soft spot gives `soft`, its color, because its fade must then be laid in world space. */
  const ellipseOnBoards = (x: number, y: number, rx: number, ry: number, fill: FillInput, soft?: [number, number, number]) => {
    if (x - rx > plankX + reach) {
      top.ellipse(x, y, rx, ry).fill(fill);
      return;
    }
    if (soft) fill = { ...(fill as object), fill: softSpot(soft, x, y, rx, ry) };
    const pts: number[] = [];
    for (let k = 0; k < 64; k++) pts.push(x + Math.cos((k / 64) * Math.PI * 2) * rx, y + Math.sin((k / 64) * Math.PI * 2) * ry);
    fillBoards(pts, fill);
  };

  // Dark green under the edge of the boards, behind the grass and the planks. The grass shapes set where the grass and its grain end, and the dark green fills any gap between them and the boards.
  for (const p of spansToPolys(0, rows, step, (r) => outsideSpans(grass[r], plankX - 50, plankX + 4))) top.poly(p).fill(0x64744a);

  // Boardwalk: weathered boards with gaps, grain, knots, and nail heads at their ends.
  rectOnBoards(plankX, 0, sandX, W, 0xb08752);
  const plankH = 90;
  for (let y = 0; y < W; y += plankH) {
    const shade = rng.next() < 0.3 ? 0xa47a46 : rng.next() < 0.5 ? 0xb98f59 : 0xac8250;
    // Each board has its own tone.
    const board = tone(shade, own.range(-0.06, 0.06));
    const y0 = y + 4;
    const y1 = Math.min(W, y + plankH - 4);
    rectOnBoards(plankX + 4, y0, sandX - 6, y1, board);
    // Grain: long, slightly wavy lines along the board.
    const grain = tone(board, -0.16);
    for (let k = own.int(2, 4); k > 0; k--) {
      const gy = y + own.range(14, plankH - 14);
      let gx = edgeOver(gy - 6, gy + 6) + own.range(10, 40);
      const end = sandX - own.range(12, 60);
      top.moveTo(gx, gy);
      for (let wy = gy; gx < end; ) {
        gx = Math.min(end, gx + own.range(24, 44));
        wy += own.range(-1.2, 1.2);
        top.lineTo(gx, wy);
      }
      top.stroke({ width: 1.6, color: grain, alpha: 0.5 });
    }
    if (own.next() < 0.35) {
      const kx = own.range(plankX + 60, sandX - 50);
      const ky = y + own.range(24, plankH - 24);
      const kr = own.range(4.5, 7.5);
      ellipseOnBoards(kx, ky, kr * 1.4, kr * 0.7, tone(board, -0.12));
    }
    top.moveTo(edgeOver(y - 3, y + 3), y).lineTo(sandX, y).stroke({ width: 5, color: 0x7d5a30, alpha: 0.8 });
    // Nail heads near both ends of the board, where it sits on a joist. A nail that the grass has covered stays hidden.
    for (const ny of [y + 20, y + plankH - 20]) {
      if (ny > W) continue;
      if (edge(ny) < plankX + 20) top.circle(plankX + 30, ny, 3.2).fill(0x6b4c26);
      top.circle(sandX - 20, ny, 3.2).fill(0x6b4c26);
    }
    if (rng.next() < 0.25) {
      const x0 = plankX + rng.range(40, 120);
      const cy0 = y + rng.range(15, 70);
      const x1 = plankX + rng.range(130, sandX - plankX - 40);
      const cy1 = y + rng.range(15, 70);
      top.moveTo(Math.max(x0, edgeOver(cy0, cy1) + 10), cy0).lineTo(x1, cy1).stroke({ width: 2.5, color: 0x8a6537, alpha: 0.7 });
    }
    // Now and then a little sand in a gap between boards.
    if (y > 0 && own.next() < 0.3) {
      ellipseOnBoards(own.range(plankX + 50, sandX - 70), y, own.range(18, 46), own.range(4, 6), { fill: BW_SAND_VEIL, alpha: 0.6 }, [234, 219, 168]);
    }
  }
  // Paler, worn paths where most feet land.
  for (let y = 30; y < W; y += own.range(90, 150)) {
    ellipseOnBoards(plankX + 100 + own.range(-30, 30), y, own.range(30, 50), own.range(70, 130), { fill: BW_PLANK_PALE, alpha: 0.45 }, [204, 168, 118]);
  }

  // A thin veil of sand blown over the right end of the boards: feathered and uneven, and a little thicker in the gaps.
  for (let y = 0; y < W; y += plankH) {
    for (let k = own.int(1, 3); k > 0; k--) {
      top.ellipse(sandX - own.range(0, 16), y + own.range(14, plankH - 14), own.range(20, 56), own.range(14, 30)).fill({ fill: BW_SAND_VEIL, alpha: own.range(0.3, 0.5) });
    }
    if (y > 0) top.ellipse(sandX - own.range(4, 26), y, own.range(30, 78), own.range(4, 7)).fill({ fill: BW_SAND_VEIL, alpha: own.range(0.6, 0.85) });
  }
  // Loose grains in the veil, most of them close to the beach.
  for (let i = 0; i < 700; i++) {
    top.circle(sandX - own.next() ** 2.2 * 70, own.range(0, W), own.range(0.8, 1.5)).fill(own.next() < 0.6 ? 0xe3d29b : 0xd2bd86);
  }

  // Soft dunes: a pale side toward the light at the upper left, and a shaded side away from it.
  for (let i = 0; i < 46; i++) {
    const x = own.range(sandX + 80, oceanX - 220);
    const y = own.range(0, W);
    const rx = own.range(130, 280);
    const ry = rx * own.range(0.35, 0.6);
    featheredPatch(top, own, x + rx * 0.22, y + ry * 0.3, rx, ry, BW_SAND_DARK, 0.45);
    featheredPatch(top, own, x - rx * 0.12, y - ry * 0.18, rx * 0.85, ry * 0.8, BW_SAND_LIGHT, 0.55);
  }
  // Wind ripples across the whole beach: small groups of wavy lines, longest in the middle of each group.
  for (let i = 0; i < 70; i++) {
    const x = own.range(sandX + 60, oceanX - 260);
    const y = own.range(60, W - 60);
    const rows = own.int(3, 6);
    const len = own.range(70, 170);
    const gap = own.range(11, 16);
    for (let k = 0; k < rows; k++) {
      const l = len * (1 - (Math.abs(k - (rows - 1) / 2) / rows) * 1.2);
      const x0 = x + (len - l) / 2;
      const yy = y + k * gap;
      top.moveTo(x0, yy);
      for (let s = 1; s <= 6; s++) top.lineTo(x0 + (l * s) / 6, yy + Math.sin(s * 1.3 + k) * 2.5);
      top.stroke({ width: 2, color: 0xcbb47c, alpha: 0.28 });
    }
  }
  // A fine grain of darker and paler sand.
  for (let i = 0; i < 1800; i++) {
    top.circle(own.range(sandX, oceanX - 95), own.range(0, W), own.range(0.9, 1.6)).fill(own.next() < 0.5 ? 0xd8c58e : 0xece0b4);
  }

  // Sand speckles, small, in tones close to the sand.
  for (let i = 0; i < 320; i++) {
    top.circle(rng.range(sandX, oceanX), rng.range(0, W), rng.range(1.5, 4) * 0.6).fill(rng.next() < 0.5 ? 0xd6c389 : 0xeee2b6);
  }
  // A few tiny shells. The starfish of the first version read as trash, so their numbers are still drawn from the stream but nothing shows.
  for (let i = 0; i < 26; i++) {
    const x = rng.range(sandX + 60, oceanX - 80);
    const y = rng.range(60, W - 60);
    if (rng.next() < 0.3) {
      rng.range(9, 14);
      continue;
    }
    // moveTo first: a bare arc() draws a chord from the previous path point.
    const r = rng.range(6, 11) * 0.4;
    top.moveTo(x - r, y).arc(x, y, r, Math.PI, Math.PI * 2).fill(0xf2e6cd);
  }
  // Wet sand at the waterline, darkest at the water and fading out up the beach.
  for (let k = 0; k < 42; k++) top.rect(oceanX - 150 + k * 2, 0, 2, W).fill({ color: 0xc9b47e, alpha: 0.02 * (k + 1) });
  top.rect(oceanX - 66, 0, 66, W).fill({ color: 0xc9b47e, alpha: 0.85 });

  // Ocean: layered blues with drifting streaks and a foam edge.
  top.rect(oceanX, -APRON, W - oceanX + APRON, W + APRON * 2).fill(0x4f93c4);
  top.rect(oceanX + 120, -APRON, W - oceanX - 120 + APRON, W + APRON * 2).fill({
    color: 0x3f7fae,
    alpha: 0.9,
  });
  for (let i = 0; i < 60; i++) {
    const x = rng.range(oceanX + 20, W - 20);
    const y = rng.range(20, W - 20);
    top.moveTo(x, y)
      .lineTo(x + rng.range(30, 90), y)
      .stroke({ width: 3.5, color: 0x8fc4e4, alpha: 0.6 });
  }
  // Foam: a wavy line at the water's edge, with lacy streaks that overlap along it.
  top.moveTo(oceanX + 2, 0);
  for (let y = 0; y <= W; y += 12) top.lineTo(oceanX + 2 + 3 * Math.sin(y / 23) + 2 * Math.sin(y / 9), y);
  top.stroke({ width: 4, color: 0xf4fbff, alpha: 0.8 });
  for (let y = 0; y < W; y += 46) {
    const fx = oceanX + rng.range(-4, 10);
    const fy = y + rng.range(0, 30);
    const fr = rng.range(5, 10);
    top.ellipse(fx + fr * 0.6, fy, fr * 0.6, fr * 2.2).fill({ color: 0xf4fbff, alpha: 0.55 });
  }

  wall(top);
  return g;
}

/** Sunken seabed: murky sand, kelp stands, coral clumps, rocks, caustic light. */
function buildDeepEnd(rng: Rng): Graphics {
  const W = WORLD_SIZE;
  const g = new Graphics();
  g.rect(-APRON, -APRON, W + APRON * 2, W + APRON * 2).fill(0x6592a0);

  // Caustic light bands: big patches of brighter water that fade out at the edge. The match's stream gives each its place and size, in the same order of calls as before.
  for (let i = 0; i < 26; i++) {
    const x = rng.range(0, W);
    const y = rng.range(0, W);
    const rx = rng.range(240, 520);
    featheredPatch(g, new Rng(i * 4111 + 7), x, y, rx * 1.3, rng.range(90, 190) * 1.3, LIGHT_FADE, 0.2);
  }
  // Deep pockets: darker water that fades out at the edge, like the sand drifts.
  for (let i = 0; i < 40; i++) {
    const r = rng.range(90, 260);
    const x = rng.range(0, W);
    const y = rng.range(0, W);
    featheredPatch(g, new Rng(i * 5003 + 11), x, y, r * 1.25, r * 1.25 * rng.range(0.5, 0.8), DEEP_FADE, 0.5);
  }
  // Sand drifts: soft, long patches of pale sand with faint ripples. The match's stream gives each drift its place, in the same order of calls as the old flat patches, and the drift's own Rng gives the rest.
  for (let i = 0; i < 55; i++) {
    const r = rng.range(70, 200);
    const x = rng.range(0, W);
    const y = rng.range(0, W);
    sandDrift(g, new Rng(i * 6151 + 29), x, y, r, rng.range(0.55, 0.8));
  }

  // Kelp stands: wavy vertical fronds in loose clumps, tinted about a third of the way toward the water's blue, like the coral, so they sit in the floor.
  for (let c = 0; c < 34; c++) {
    const cx = rng.range(120, W - 120);
    const cy = rng.range(120, W - 120);
    const fronds = rng.int(3, 6);
    for (let f = 0; f < fronds; f++) {
      const x = cx + rng.range(-70, 70);
      const y = cy + rng.range(-40, 40);
      const h = rng.range(60, 130);
      const sway = rng.range(10, 24);
      const col = rng.next() < 0.5 ? 0x4c826c : 0x568d73;
      g.moveTo(x, y)
        .quadraticCurveTo(x + sway, y - h * 0.5, x - sway * 0.4, y - h)
        .stroke({ width: rng.range(5, 9), color: col, alpha: 0.85 });
      g.circle(x - sway * 0.4, y - h, 4).fill({ color: col, alpha: 0.85 });
    }
  }

  // Coral clumps: pink/orange bobbles on rock bases, tinted about a third of the way toward the water's blue, so they sink into the water and do not read as something to eat.
  for (let i = 0; i < 30; i++) {
    const x = rng.range(100, W - 100);
    const y = rng.range(100, W - 100);
    const col = rng.next() < 0.5 ? 0xb0827d : 0xa56e92;
    g.ellipse(x, y + 12, 34, 12).fill({ color: 0x46707e, alpha: 0.5 });
    for (let b = 0; b < 5; b++) {
      const bx = x + rng.range(-24, 24);
      const by = y + rng.range(-14, 8);
      g.circle(bx, by, rng.range(7, 14)).fill({ color: col, alpha: 0.9 });
    }
    g.circle(x - 8, y - 12, 4).fill({ color: 0xbfaba5, alpha: 0.9 });
  }

  // A few large flat rocks, sunk into the floor. They come from their own Rng, one in most cells of a 6 by 6 grid, so they spread out and never pile up.
  const rocks = new Rng(0xdeeb5eed);
  for (let cy = 0; cy < 6; cy++) {
    for (let cx = 0; cx < 6; cx++) {
      if (rocks.next() < 0.3) continue;
      const cell = W / 6;
      flatRock(g, rocks, (cx + rocks.range(0.25, 0.75)) * cell, (cy + rocks.range(0.25, 0.75)) * cell, rocks.range(70, 135));
    }
  }

  // Small stones: only one in three is drawn, faint and flat, because small separate things on the floor read as trash. The match's stream still makes all its calls.
  for (let i = 0; i < 90; i++) {
    const x = rng.range(0, W);
    const y = rng.range(0, W);
    const r = rng.range(6, 18);
    if (i % 3) continue;
    g.ellipse(x, y, r, r * 0.7).fill({ color: 0x5a7d88, alpha: 0.35 });
  }
  // Tiny drifting bubbles.
  for (let i = 0; i < 160; i++) {
    g.circle(rng.range(0, W), rng.range(0, W), rng.range(2, 5)).stroke({
      width: 1.5,
      color: 0xd8f0f4,
      alpha: rng.range(0.25, 0.55),
    });
  }

  wall(g);
  return g;
}

/** The Deep End's pale sand, close to the water color, the dark shade that sinks its rocks into the floor, and the brighter and darker water of its light bands and deep pockets. */
const SAND_FADE = fade(132, 174, 164);
const ROCK_SINK_FADE = fade(70, 108, 120);
const LIGHT_FADE = fade(143, 192, 201);
const DEEP_FADE = fade(70, 112, 126);

/** A soft drift of pale sand on The Deep End's floor, long along a shallow diagonal, with rows of faint broken ripple lines that fade out toward its edge. `own` shapes the drift, so pass an Rng that is not the match's. */
function sandDrift(g: Graphics, own: Rng, x: number, y: number, r: number, squash: number): void {
  const rx = r * own.range(2.2, 3);
  const ry = r * squash * 1.3;
  g.save().translateTransform(x, y).rotateTransform(own.range(-0.55, -0.15));
  featheredPatch(g, own, 0, 0, rx, ry, SAND_FADE, 0.5);
  for (let v = -ry * 0.8; v < ry * 0.8; v += own.range(18, 28)) {
    const half = rx * 0.85 * Math.sqrt(1 - (v / ry) ** 2);
    for (let u = -half + own.range(0, 30); u < half; ) {
      const len = own.range(24, 70);
      const mid = u + len / 2;
      // A ripple is darkest in the middle of the drift and gone at its edge.
      const strength = 1 - (mid / rx) ** 2 - (v / ry) ** 2;
      if (strength > 0.08) {
        const wobble = own.range(-3, 3);
        g.moveTo(u, v + wobble)
          .quadraticCurveTo(mid, v + wobble + own.range(-5, 5), u + len, v + wobble + own.range(-3, 3))
          .stroke({ width: own.range(2, 3.4), color: 0x5a8686, alpha: 0.4 * strength, cap: "round" });
      }
      u += len + own.range(8, 36);
    }
  }
  g.restore();
}

/** A large flat rock that lies sunk into The Deep End's floor: a dark soft rim, a low-contrast slab with rounded corners, a paler top toward the upper left, a few cracks, and barnacle dots. `own` shapes the rock, so pass an Rng that is not the match's. */
function flatRock(g: Graphics, own: Rng, x: number, y: number, r: number): void {
  const squash = own.range(0.55, 0.8);
  const turn = own.range(0, Math.PI);
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  // A point in the rock's own frame, turned and moved onto the floor. `roundShape` ignores the Graphics transform, so the rock turns its points itself.
  const at = (u: number, v: number) => ({ x: x + u * cos - v * sin, y: y + u * sin + v * cos });
  const n = own.int(7, 9);
  const shape: [number, number][] = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + own.range(-0.25, 0.25);
    const d = r * own.range(0.75, 1);
    shape.push([Math.cos(a) * d, Math.sin(a) * d * squash]);
  }
  g.save().translateTransform(x, y).rotateTransform(turn);
  g.ellipse(0, 0, r * 1.4, r * squash * 1.6).fill({ fill: ROCK_SINK_FADE, alpha: 0.32 });
  g.restore();
  g.roundShape(shape.map(([u, v]) => at(u, v)), r * 0.3).fill(0x5a808c).stroke({ width: 3, color: 0x52777f });
  // The paler top sits toward the upper left of the screen. The slab and its top are solid, so a rock looks the same over a pocket, a light band, or sand.
  g.roundShape(
    shape.map(([u, v]) => {
      const p = at(u * 0.66, v * 0.66);
      return { x: p.x - r * 0.12, y: p.y - r * 0.12 };
    }),
    r * 0.22,
  ).fill(0x618893);
  for (let c = own.int(2, 3); c > 0; c--) {
    let cu = own.range(-0.3, 0.3) * r;
    let cv = own.range(-0.2, 0.2) * r * squash;
    const a = own.range(0, Math.PI * 2);
    const start = at(cu, cv);
    g.moveTo(start.x, start.y);
    for (let s = 0; s < 3; s++) {
      cu += Math.cos(a + own.range(-0.6, 0.6)) * r * 0.2;
      cv += Math.sin(a + own.range(-0.6, 0.6)) * r * 0.2 * squash;
      const p = at(cu, cv);
      g.lineTo(p.x, p.y);
    }
    g.stroke({ width: 2, color: 0x466974, alpha: 0.3, cap: "round", join: "round" });
  }
  for (let b = own.int(3, 6); b > 0; b--) {
    const a = own.range(0, Math.PI * 2);
    const d = own.range(0.3, 0.75);
    const p = at(Math.cos(a) * d * r, Math.sin(a) * d * r * squash);
    g.circle(p.x, p.y, own.range(1.8, 3.2)).fill({ color: 0xa6c0c4, alpha: 0.3 });
  }
}

/** Junk Orbit's play plane: faint orbital lanes and the force-field wall, with clear space between them, so the backdrop shows through. */
function buildJunkOrbit(rng: Rng): Graphics {
  const W = WORLD_SIZE;
  const g = new Graphics();
  skipOldJunkOrbitDraws(rng);

  // Faint orbital ring lanes. They move with the play area, against the slower backdrop.
  for (let i = 0; i < 4; i++) {
    const r = 700 + i * 520;
    g.circle(W / 2, W / 2, r).stroke({ width: 2, color: 0x6fa8dc, alpha: 0.05 });
  }

  forcefieldWall(g);
  return g;
}

/** Takes the same random numbers, in the same order, as the ground that Junk Orbit drew from the match's `Rng` before it had a backdrop: 14 nebula washes, 620 stars, and 26 debris clusters. Each `Rng` call takes one number. Without this, a seeded match plays differently. */
function skipOldJunkOrbitDraws(rng: Rng): void {
  for (let i = 0; i < 14 * 5 + 500 * 4; i++) rng.next();
  for (let i = 0; i < 120; i++) {
    for (let k = 0; k < 4; k++) rng.next();
    if (rng.next() < 0.3) {
      rng.next();
      rng.next();
    }
  }
  for (let c = 0; c < 26; c++) {
    rng.next();
    rng.next();
    for (let p = 0; p < rng.int(2, 4); p++) {
      for (let k = 0; k < 6; k++) rng.next();
    }
  }
}

/** Half the width of Junk Orbit's backdrop layers, in backdrop units. Small, so that their features read as far away. The low parallax keeps them large enough to cover the screen. */
const ORBIT_PLANET_RADIUS = 1150;
/** The space picture: faint purple and teal dust, which ships in `public/backdrops/junkorbit/`. Its amber dots were removed from the picture and listed in its JSON file, so the game draws them small and crisp. */
const ORBIT_SPACE_IMAGE = "space";
/** The planet's surface picture: flat rocky ground, which ships in `public/backdrops/junkorbit/`. */
const ORBIT_SURFACE_IMAGE = "surface";
/** Darkens the space picture, so it stays far quieter than trash and blobs. */
const ORBIT_PLANET_TINT = 0x8c8c8c;
/** How strongly the space picture shows over the dark space color under it. Low, so the purple and teal dust sits far back. */
const ORBIT_PLANET_ALPHA = 0.45;
/** Darkens the surface picture, so the planet stays dimmer than trash and blobs. */
const ORBIT_SURFACE_TINT = 0x5c5c5c;
const ORBIT_SPACE = 0x0b0e1c;
const ORBIT_LIGHT = 0xd99a48;
const ORBIT_BAND_FADES = [fade(58, 42, 92), fade(31, 58, 82)];
/** The planet: its radius, and how far above the middle of the backdrop its top edge sits, in backdrop units. A negative number is above the middle. At 90, a blob in the middle of the map sees space on about the upper 60 percent of the screen and the planet below it, as the user asked. */
const SPHERE_RADIUS = 2200;
const SPHERE_TOP = 90;

/** Light records from a backdrop picture's JSON file: [x, y, size, peak red], with x, y, and size as fractions of the picture's width. */
type OrbitLights = { lights: number[][] };

/** Junk Orbit's backdrop. The default is space at the back, then a solid rocky planet far below, which moves 0.12 times as far as the play area. Space moves less than the planet and its stars move least, so both lie behind it, and the opaque planet hides them where it is. In dev, `backdrop=flat` shows space with no planet, `backdrop=<name>` shows another space picture with no planet, `backdrop=bands` shows the older planet made of the bent space picture, and `backdrop=none` shows space drawn in code with no planet. */
function buildJunkOrbitBackdrop(): BackdropLayer[] {
  const choice = backdropChoice("planet");
  if (choice === "planet") return [junkOrbitSpace(ORBIT_SPACE_IMAGE, 0.08), junkOrbitStars(0.06), junkOrbitRockPlanet()];
  if (choice === "bands") return [junkOrbitBandedSphere(), junkOrbitStars(0.4)];
  return [junkOrbitSpace(choice === "flat" ? ORBIT_SPACE_IMAGE : choice, 0.12), junkOrbitStars(0.4)];
}

/** A dim amber dot. */
function orbitLight(g: Graphics, x: number, y: number, size: number, peak: number): void {
  g.circle(x, y, Math.min(2.6, 1.2 + size * ORBIT_PLANET_RADIUS * 0.25)).fill({ color: ORBIT_LIGHT, alpha: Math.min(0.7, peak / 400) });
}

/** Space: a picture of faint dust when one loads, and a version drawn in code otherwise. The picture can arrive after the match starts, and then it replaces the code version. */
function junkOrbitSpace(choice: string, parallax: number): BackdropLayer {
  const R = ORBIT_PLANET_RADIUS;
  const view = new Container();
  const space = new Graphics().rect(-R, -R, R * 2, R * 2).fill(ORBIT_SPACE);
  const drawn = junkOrbitPlanetDrawn(R);
  view.addChild(space, drawn);
  void backdropArt<OrbitLights>("junkorbit", choice).then((art) => {
    if (!art || view.destroyed) return;
    const picture = new Sprite(art.texture);
    picture.anchor.set(0.5);
    picture.width = R * 2;
    picture.height = R * 2;
    picture.tint = ORBIT_PLANET_TINT;
    picture.alpha = ORBIT_PLANET_ALPHA;
    const lights = new Graphics();
    for (const [u, v, size, peak] of art.data?.lights ?? []) orbitLight(lights, (u - 0.5) * R * 2, (v - 0.5) * R * 2, size, peak);
    view.addChild(picture, lights);
    drawn.visible = false;
  });
  return { view, parallax, radius: R };
}

/** The pale edge line and the soft glow (the corona) where the planet meets space. */
function planetEdge(cy: number): { glow: Graphics; rim: Graphics } {
  const glow = new Graphics();
  for (let k = 0; k < 12; k++) glow.circle(0, cy, SPHERE_RADIUS + 3 + k * 6).stroke({ width: 6, color: 0x4f8fb8, alpha: 0.1 * (1 - k / 12) ** 2 });
  const rim = new Graphics();
  rim.circle(0, cy, SPHERE_RADIUS - 40).stroke({ width: 80, color: 0x4f8fb8, alpha: 0.05 });
  rim.circle(0, cy, SPHERE_RADIUS - 1.5).stroke({ width: 3, color: 0x8fd0e6, alpha: 0.4 });
  return { glow, rim };
}

/** The default planet: one opaque disk of rocky ground, darker toward its edge so it reads as a sphere, with the pale edge and corona. Before the surface picture loads, and in a build without it, the disk is a flat rust color. The layer draws nothing outside the planet, so space shows there. */
function junkOrbitRockPlanet(): BackdropLayer {
  const cy = SPHERE_TOP + SPHERE_RADIUS;
  const view = new Container();
  const { glow, rim } = planetEdge(cy);
  const disk = new Graphics().circle(0, cy, SPHERE_RADIUS).fill(0x4a3022);
  // Limb darkening: rings that darken the ground more toward the edge.
  const limb = new Graphics();
  for (let k = 0; k < 24; k++) limb.circle(0, cy, SPHERE_RADIUS - 5 - k * 10).stroke({ width: 10, color: ORBIT_SPACE, alpha: 0.55 * (1 - k / 24) ** 2 });
  view.addChild(glow, disk, limb, rim);
  void backdropArt("junkorbit", ORBIT_SURFACE_IMAGE).then((art) => {
    if (!art || view.destroyed) return;
    const ground = planetSurface(art.texture, cy);
    ground.tint = ORBIT_SURFACE_TINT;
    view.addChildAt(ground, view.getChildIndex(limb));
  });
  return { view, parallax: 0.12, radius: ORBIT_PLANET_RADIUS };
}

/** A disk mesh for the planet, with the surface picture laid flat, 2200 by 1100 backdrop units from just above the planet's top, and mirrored beyond that, so a wide screen never shows a seam or a smear. */
function planetSurface(texture: Texture, cy: number): Mesh {
  const n = 360;
  const x0 = -1100;
  const y0 = SPHERE_TOP - 50;
  const w = 2200;
  const h = 1100;
  const positions = new Float32Array((n + 1) * 2);
  positions[0] = 0;
  positions[1] = cy;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    positions[2 + i * 2] = Math.sin(a) * SPHERE_RADIUS;
    positions[3 + i * 2] = cy - Math.cos(a) * SPHERE_RADIUS;
  }
  const uvs = new Float32Array(positions.length);
  for (let i = 0; i < positions.length; i += 2) {
    uvs[i] = (positions[i] - x0) / w;
    uvs[i + 1] = (positions[i + 1] - y0) / h;
  }
  const indices = new Uint32Array(n * 3);
  for (let i = 0; i < n; i++) indices.set([0, 1 + i, 1 + ((i + 1) % n)], i * 3);
  texture.source.addressMode = "mirror-repeat";
  return new Mesh({ geometry: new MeshGeometry({ positions, uvs, indices }), texture });
}

/** The older planet behind `backdrop=bands`: the space picture bent around the planet's center, so the bands curve, with the pale edge and corona. Kept for comparison only. */
function junkOrbitBandedSphere(): BackdropLayer {
  const R = ORBIT_PLANET_RADIUS;
  const cy = SPHERE_TOP + SPHERE_RADIUS;
  const view = new Container();
  const space = new Graphics().rect(-R, -R, R * 2, R * 2).fill(ORBIT_SPACE);
  const { glow, rim } = planetEdge(cy);
  const disk = new Graphics().circle(0, cy, SPHERE_RADIUS).fill(0x10172b);
  view.addChild(space, glow, disk, rim);
  void backdropArt<OrbitLights>("junkorbit", ORBIT_SPACE_IMAGE).then((art) => {
    if (!art || view.destroyed) return;
    const inner = 600;
    const spread = 1.1;
    const bands = sphereBands(art.texture, cy, inner, SPHERE_RADIUS, spread);
    bands.tint = ORBIT_PLANET_TINT;
    bands.alpha = ORBIT_PLANET_ALPHA;
    const lights = new Graphics();
    for (const [u, v, size, peak] of art.data?.lights ?? []) {
      const a = -spread + 2 * spread * u;
      const r = SPHERE_RADIUS - (SPHERE_RADIUS - inner) * v;
      orbitLight(lights, r * Math.sin(a), cy - r * Math.cos(a), size, peak);
    }
    view.addChildAt(bands, view.getChildIndex(rim));
    view.addChildAt(lights, view.getChildIndex(rim));
  });
  return { view, parallax: 0.12, radius: R };
}

/** A mesh that bends a square picture into a ring sector around (0, cy): the top edge of the picture lies along the outer radius, the bottom edge along the inner radius, and the sides at `spread` radians either side of straight up. */
function sphereBands(texture: Texture, cy: number, inner: number, outer: number, spread: number): Mesh {
  const na = 96;
  const nr = 24;
  const positions = new Float32Array((na + 1) * (nr + 1) * 2);
  const uvs = new Float32Array(positions.length);
  const indices = new Uint32Array(na * nr * 6);
  for (let j = 0; j <= nr; j++) {
    for (let i = 0; i <= na; i++) {
      const k = (j * (na + 1) + i) * 2;
      const a = -spread + (2 * spread * i) / na;
      const r = outer - ((outer - inner) * j) / nr;
      positions[k] = r * Math.sin(a);
      positions[k + 1] = cy - r * Math.cos(a);
      uvs[k] = i / na;
      uvs[k + 1] = j / nr;
    }
  }
  let n = 0;
  for (let j = 0; j < nr; j++) {
    for (let i = 0; i < na; i++) {
      const a = j * (na + 1) + i;
      const b = a + na + 1;
      indices.set([a, a + 1, b, a + 1, b + 1, b], n);
      n += 6;
    }
  }
  return new Mesh({ geometry: new MeshGeometry({ positions, uvs, indices }), texture });
}

/** The planet drawn in code: diagonal feathered cloud bands in the nebula colors, and small clusters of dim amber city lights. */
function junkOrbitPlanetDrawn(R: number): Container {
  const own = new Rng(7919 * 4 + 13);
  const bands = new Graphics();
  bands.rotation = -0.45;
  for (let i = 0; i < 9; i++) {
    const y = -R * 1.2 + (i * R * 2.4) / 8 + own.range(-60, 60);
    featheredPatch(bands, own, own.range(-300, 300), y, R * 1.6, own.range(110, 200), own.pick(ORBIT_BAND_FADES), 0.25);
  }
  const lights = new Graphics();
  for (let c = 0; c < 26; c++) {
    const cx = own.range(-R, R);
    const cy = own.range(-R, R);
    for (let k = own.int(5, 14); k > 0; k--) {
      lights.circle(cx + own.range(-40, 40), cy + own.range(-25, 25), own.range(1.5, 3)).fill({ color: 0xc98a3a, alpha: own.range(0.3, 0.55) });
    }
  }
  const view = new Container();
  view.addChild(bands, lights);
  return view;
}

/** Small dim stars and a few four-point glints. Each sits at a random spot in its own cell of a grid, so no two crowd together. */
function junkOrbitStars(parallax: number): BackdropLayer {
  const R = 3200;
  const own = new Rng(7919 * 5 + 13);
  const g = new Graphics();
  const dots = 38;
  const cell = (R * 2) / dots;
  for (let i = 0; i < dots * dots; i++) {
    const x = -R + (i % dots) * cell + own.range(0.1, 0.9) * cell;
    const y = -R + Math.floor(i / dots) * cell + own.range(0.1, 0.9) * cell;
    g.circle(x, y, own.range(0.6, 1.5)).fill({ color: 0xdce8ff, alpha: own.range(0.2, 0.55) });
  }
  const glints = 10;
  const big = (R * 2) / glints;
  for (let i = 0; i < glints * glints; i++) {
    const x = -R + (i % glints) * big + own.range(0.15, 0.85) * big;
    const y = -R + Math.floor(i / glints) * big + own.range(0.15, 0.85) * big;
    const s = own.range(3, 6);
    const t = s * 0.22;
    g.poly([x, y - s, x + t, y - t, x + s, y, x + t, y + t, x, y + s, x - t, y + t, x - s, y, x - t, y - t]).fill({ color: 0xdce8ff, alpha: own.range(0.3, 0.5) });
  }
  return { view: g, parallax, radius: R };
}

/** The street grid of Scrap City. Each block is a square of sidewalk, `SCRAP_BLOCK - SCRAP_STREET` wide, with a street on every side. The grid is ground art only: no spawn, hazard, or bot reads it. */
const SCRAP_STREET = 150;
/** The width of the curb around each block. */
const SCRAP_CURB = 10;
/** Each block of sidewalk is this many slabs wide and tall. */
const SCRAP_SLABS = 7;
/** The distance from one seam to the next, so a slab is this wide less its seam. */
const SCRAP_SLAB_PITCH = 126.75;
/** A block is its slabs, a 1.5 unit seam on each side of them, a curb on each side, and a street. */
const SCRAP_BLOCK = SCRAP_SLABS * SCRAP_SLAB_PITCH + 3 + SCRAP_CURB * 2 + SCRAP_STREET;

/** A density for Scrap City decals that weighs each surface of the street grid, from 0 to 1: `street` for asphalt, `curb` for a strip on both sides of each curb, and `walk` for the rest of the sidewalk. */
function scrapCityDensity(street: number, curb: number, walk: number): (x: number, y: number) => number {
  const strip = 28;
  // MAPS calls this before the grid constants exist, so the returned function reads them when it runs.
  return (x, y) => {
    const block = SCRAP_BLOCK;
    const side = block - SCRAP_STREET;
    const mx = ((x % block) + block) % block;
    const my = ((y % block) + block) % block;
    // How deep a spot sits in a street, by axis. 0 means that the axis is on a sidewalk.
    const deepX = mx >= side ? Math.min(mx - side, block - mx) : 0;
    const deepY = my >= side ? Math.min(my - side, block - my) : 0;
    const d = deepX || deepY ? -Math.max(deepX, deepY) : Math.min(mx, side - mx, my, side - my);
    if (Math.abs(d) < strip) return curb;
    return d < 0 ? street : walk;
  };
}

/** A concrete slab face, lit from above: a soft light band along the top edge and a soft dark band along the bottom. `v` sets the gray, and `warm` tints it a little toward the sidewalk palette. */
const slabFill = (v: number, warm: number) => {
  const c = (d: number) => `rgb(${v + d + warm},${v + d},${v + d - warm - 4})`;
  return new FillGradient({
    type: "linear",
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
    colorStops: [
      { offset: 0, color: c(24) },
      { offset: 0.06, color: c(12) },
      { offset: 0.22, color: c(2) },
      { offset: 0.8, color: c(-1) },
      { offset: 0.94, color: c(-11) },
      { offset: 1, color: c(-20) },
    ],
    textureSpace: "local",
  });
};
const SLAB_FILLS = [slabFill(142, 1), slabFill(146, 0), slabFill(148, 2), slabFill(149, 1), slabFill(152, 0), slabFill(155, 2)];
/** Laid over a slab face: light along the left edge and dark along the right, so that with the face each slab has a lit upper left and a shaded lower right. */
const SLAB_SIDES = new FillGradient({
  type: "linear",
  start: { x: 0, y: 0 },
  end: { x: 1, y: 0 },
  colorStops: [
    { offset: 0, color: "rgba(255,255,250,0.2)" },
    { offset: 0.08, color: "rgba(255,255,250,0.07)" },
    { offset: 0.22, color: "rgba(255,255,250,0)" },
    { offset: 0.8, color: "rgba(40,40,36,0)" },
    { offset: 0.94, color: "rgba(40,40,36,0.08)" },
    { offset: 1, color: "rgba(40,40,36,0.18)" },
  ],
  textureSpace: "local",
});
const WEED_COLORS = [0x5d7033, 0x6a7e3b, 0x788c45];
const GRIME_FADE = fade(96, 92, 82);
const BLEACH_FADE = fade(178, 178, 170);

/** One block of Scrap City sidewalk with its curb. `own` is the block's own Rng. With no Rng, the block is plain, for the ground past the walls. */
function scrapBlock(g: Graphics, x0: number, y0: number, own: Rng | null): void {
  const side = SCRAP_BLOCK - SCRAP_STREET;
  const curb = SCRAP_CURB;
  const r = 16;
  // A soft gutter shadow on the asphalt, the curb face, and the curb top.
  g.roundRect(x0 - 5, y0 - 5, side + 10, side + 10, r + 5).fill({ color: 0x2f2f2d, alpha: 0.22 });
  g.roundRect(x0 - 1.5, y0 - 1.5, side + 3, side + 3, r + 1.5).fill(0x6c6c68);
  g.roundRect(x0, y0, side, side, r).fill(0xa6a69f);
  // The seams: the slabs leave thin gaps over this darker fill.
  g.roundRect(x0 + curb, y0 + curb, side - curb * 2, side - curb * 2, 6).fill(0x777772);
  if (!own) {
    g.rect(x0 + curb + 2, y0 + curb + 2, side - curb * 2 - 4, side - curb * 2 - 4).fill(0x95958f);
    return;
  }
  const inner = x0 + curb + 1.5;
  const innerY = y0 + curb + 1.5;
  const pitch = SCRAP_SLAB_PITCH;
  const gap = 3;
  const crackPath: number[][] = [];
  for (let i = 0; i < SCRAP_SLABS; i++) {
    for (let j = 0; j < SCRAP_SLABS; j++) {
      const sx = inner + i * pitch + gap / 2;
      const sy = innerY + j * pitch + gap / 2;
      const s = pitch - gap;
      // A shadow under the lower right edge makes the seam darker on that side.
      g.roundRect(sx + 1.5, sy + 1.5, s, s, 6).fill({ color: 0x5e5e5a, alpha: 0.35 });
      const round = own.range(3, 9);
      g.roundRect(sx, sy, s, s, round).fill(own.pick(SLAB_FILLS));
      g.roundRect(sx, sy, s, s, round).fill(SLAB_SIDES);
      // Cracks start at the corners of a slab, and a few corners break off.
      if (own.next() < 0.4) crackPath.push(...slabCrack(own, sx, sy, s));
      if (own.next() < 0.12) crackPath.push(slabCornerBreak(own, sx, sy, s));
    }
  }
  // Soft stains and sun-bleached spots, so the slabs do not all read the same.
  for (let k = own.int(6, 11); k > 0; k--) {
    const rx = own.range(50, 130);
    const grime = own.next() < 0.6;
    featheredPatch(g, own, x0 + own.range(40, side - 40), y0 + own.range(40, side - 40), rx, rx * own.range(0.5, 0.9), grime ? GRIME_FADE : BLEACH_FADE, grime ? own.range(0.18, 0.3) : own.range(0.18, 0.28));
  }
  for (const [dx, dy, color, width, alpha] of [
    [0.8, 0.8, 0xb8b8b1, 1, 0.35],
    [0, 0, 0x5c5c58, 1.3, 0.6],
  ]) {
    for (const p of crackPath) {
      g.moveTo(p[0] + dx, p[1] + dy);
      for (let k = 2; k < p.length; k += 2) g.lineTo(p[k] + dx, p[k + 1] + dy);
    }
    g.stroke({ color, width, alpha, cap: "round", join: "round" });
  }
  // Weeds grow where seams meet, along the seams, and in the gutter by the curb.
  const n = own.int(45, 70);
  for (let k = 0; k < n; k++) {
    const roll = own.next();
    const vertical = own.next() < 0.5;
    let x: number;
    let y: number;
    if (roll < 0.4) {
      x = inner + own.int(0, SCRAP_SLABS) * pitch;
      y = innerY + own.int(0, SCRAP_SLABS) * pitch;
    } else if (roll < 0.8) {
      const line = own.int(0, SCRAP_SLABS) * pitch;
      const t = own.range(10, SCRAP_SLABS * pitch - 10);
      x = inner + (vertical ? line : t);
      y = innerY + (vertical ? t : line);
    } else {
      const t = own.range(r + 6, side - r - 6);
      const far = own.next() < 0.5 ? side + 3 : -3;
      x = x0 + (vertical ? far : t);
      y = y0 + (vertical ? t : far);
    }
    // Most weeds are small and faint, and a few grow a little larger.
    const faint = own.next() < 0.65;
    const size = faint ? own.range(6, 10) : own.range(9, 14);
    scrapWeed(g, own, x, y, vertical ? Math.PI / 2 : 0, size, faint);
  }
}

/** A thin crack that starts at a corner of a slab and runs inward, sometimes with a branch. Returns the crack's lines as lists of points. */
function slabCrack(own: Rng, sx: number, sy: number, s: number): number[][] {
  const cx = own.next() < 0.5 ? 0 : 1;
  const cy = own.next() < 0.5 ? 0 : 1;
  let x = sx + (cx ? s - 3 : 3);
  let y = sy + (cy ? s - 3 : 3);
  let a = Math.atan2(cy ? -1 : 1, cx ? -1 : 1) + own.range(-0.6, 0.6);
  const line = [x, y];
  const lines = [line];
  const steps = own.int(2, 4);
  for (let k = 0; k < steps; k++) {
    a += own.range(-0.5, 0.5);
    const len = own.range(8, 22);
    x += Math.cos(a) * len;
    y += Math.sin(a) * len;
    line.push(x, y);
    if (k === 0 && own.next() < 0.4) {
      const b = a + (own.next() < 0.5 ? -1 : 1) * own.range(0.6, 1.1);
      const bl = own.range(6, 14);
      lines.push([x, y, x + Math.cos(b) * bl, y + Math.sin(b) * bl]);
    }
  }
  return lines;
}

/** A short crack that cuts across one corner of a slab, so the corner looks broken off. */
function slabCornerBreak(own: Rng, sx: number, sy: number, s: number): number[] {
  const cx = own.next() < 0.5 ? 0 : 1;
  const cy = own.next() < 0.5 ? 0 : 1;
  const a = own.range(10, 26);
  const b = own.range(10, 26);
  const x = sx + (cx ? s : 0);
  const y = sy + (cy ? s : 0);
  const ex = x + (cx ? -a : a);
  const ey = y + (cy ? -b : b);
  return [ex, y + (cy ? -1 : 1), (ex + x) / 2 + own.range(-3, 3), (ey + y) / 2 + own.range(-3, 3), x + (cx ? -1 : 1), ey];
}

/** A weed in a seam, drawn as thin tapered blades like brush strokes. Most blades lie along the seam, in both directions, each at its own angle and length. */
function scrapWeed(g: Graphics, own: Rng, x: number, y: number, along: number, size: number, faint: boolean): void {
  const blades = faint ? own.int(2, 4) : own.int(3, 6);
  const dark = own.pick(WEED_COLORS);
  for (let pass = 0; pass < 2; pass++) {
    for (let k = 0; k < blades; k++) {
      if (pass === 1 && own.next() < 0.5) continue;
      // Most blades lie close along the seam, and a few short ones reach out of it.
      const out = own.next() < 0.15;
      const a = along + (own.next() < 0.5 ? 0 : Math.PI) + (out ? own.range(-1, 1) : own.range(-0.4, 0.4));
      const len = size * own.range(0.4, 1) * (pass ? 0.7 : 1) * (out ? 0.6 : 1);
      const w = size * own.range(0.16, 0.23);
      const px = Math.cos(a + Math.PI / 2) * w * 0.5;
      const py = Math.sin(a + Math.PI / 2) * w * 0.5;
      // The blade bends a little to one side, so it reads as a stroke and not a spike.
      const bend = own.range(-0.35, 0.35);
      const mx = x + Math.cos(a + bend * 0.5) * len * 0.55;
      const my = y + Math.sin(a + bend * 0.5) * len * 0.55;
      g.poly([x - px, y - py, mx - px * 0.6, my - py * 0.6, x + Math.cos(a + bend) * len, y + Math.sin(a + bend) * len, mx + px * 0.6, my + py * 0.6, x + px, y + py]);
    }
    g.fill({ color: pass ? 0x9aab5e : dark, alpha: faint ? 0.5 : pass ? 0.7 : own.range(0.8, 0.95) });
  }
}

/** Zebra crosswalks on the four sides of the intersection whose middle is at `cx`, `cy`, each with a stop line before it in the lane that comes toward the intersection. */
function scrapCrossings(g: Graphics, own: Rng, cx: number, cy: number): void {
  const half = SCRAP_STREET / 2;
  const from = half + 6;
  const depth = 28;
  const stripe = 6;
  const pitch = 12;
  for (let side = 0; side < 4; side++) {
    // Work in the frame of an intersection's north side, then turn each point to the side being drawn.
    const turn = (u: number, v: number): [number, number] => {
      if (side === 0) return [cx + u, cy - v];
      if (side === 1) return [cx + v, cy + u];
      if (side === 2) return [cx - u, cy + v];
      return [cx - v, cy - u];
    };
    const rect = (u0: number, v0: number, u1: number, v1: number) => {
      const [ax, ay] = turn(u0, v0);
      const [bx, by] = turn(u1, v1);
      g.rect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay));
    };
    for (let u = -half + 9; u + stripe <= half - 6; u += pitch) {
      // Worn paint: a stripe is a little shorter at either end now and then.
      rect(u, from + own.range(0, 2), u + stripe, from + depth - own.range(0, 2));
    }
    g.fill({ color: 0xd6d4cb, alpha: own.range(0.42, 0.52) });
    // Traffic keeps to the right, so the stop line spans the left half of the street as seen from the intersection's north side.
    rect(-half + 5, from + depth + 7, -2, from + depth + 11);
    g.fill({ color: 0xd6d4cb, alpha: 0.5 });
  }
}

/** Draws the asphalt of Scrap City inside the walls: everything but the blocks of sidewalk. The map's asphalt grain shows only here. */
function scrapCityStreets(g: Graphics): void {
  const W = WORLD_SIZE;
  const side = SCRAP_BLOCK - SCRAP_STREET;
  g.rect(-10, -10, W + 20, W + 20).fill(0xffffff);
  for (let bx = 0; bx * SCRAP_BLOCK < W; bx++) {
    for (let by = 0; by * SCRAP_BLOCK < W; by++) {
      g.roundRect(bx * SCRAP_BLOCK, by * SCRAP_BLOCK, side, side, 16).cut();
    }
  }
}

/** Downtown grid: sidewalk blocks of worn concrete slabs with curbs, asphalt streets with dashed lines, and crosswalks with stop lines at each intersection. */
function buildScrapCity(rng: Rng): Graphics {
  const W = WORLD_SIZE;
  const g = new Graphics();
  // Asphalt under everything, so the round corners of each block show street.
  g.rect(-APRON, -APRON, W + APRON * 2, W + APRON * 2).fill(0x646461);

  const block = SCRAP_BLOCK;
  const street = SCRAP_STREET;
  const first = -Math.ceil(APRON / block);
  const last = Math.ceil((W + APRON) / block);
  // Lane lines stop short of each intersection, where the crosswalks and stop lines are.
  const clear = street / 2 + 66;
  const nearCross = (v: number) => {
    const c = Math.round((v + street / 2) / block) * block - street / 2;
    return Math.abs(v - c) < clear;
  };
  for (let bx = first; bx <= last; bx++) {
    const x = bx * block - street / 2;
    for (let y = 0; y < W; y += 84) {
      if (!nearCross(y) && !nearCross(y + 42)) g.rect(x - 4, y, 8, 42);
    }
  }
  for (let by = first; by <= last; by++) {
    const y = by * block - street / 2;
    for (let x = 0; x < W; x += 84) {
      if (!nearCross(x) && !nearCross(x + 42)) g.rect(x, y - 4, 42, 8);
    }
  }
  g.fill({ color: 0xe8d24a, alpha: 0.7 });

  // The detail has its own Rng for each block and each intersection, so the match's random stream stays the same length as before.
  for (let bx = 0; bx * block < W + street; bx++) {
    for (let by = 0; by * block < W + street; by++) {
      scrapCrossings(g, new Rng(bx * 7919 + by * 104729 + 31), bx * block - street / 2, by * block - street / 2);
    }
  }
  for (let bx = first; bx < last; bx++) {
    for (let by = first; by < last; by++) {
      const inside = bx * block < W && by * block < W && bx >= 0 && by >= 0;
      scrapBlock(g, bx * block, by * block, inside ? new Rng(bx * 7919 + by * 104729 + 17) : null);
    }
  }

  // Manhole covers, only out on the asphalt.
  const onStreet = scrapCityDensity(1, 0, 0);
  for (let i = 0; i < 60; i++) {
    const x = rng.range(0, W);
    const y = rng.range(0, W);
    const r = rng.range(10, 16);
    if (onStreet(x, y) !== 1 || (nearCross(x) && nearCross(y))) continue;
    g.circle(x, y, r).fill({ color: 0x5a5a57, alpha: 0.8 }).stroke({ width: 2, color: 0x464644, alpha: 0.8 });
    g.circle(x, y, r * 0.6).stroke({ width: 1.2, color: 0x4c4c4a, alpha: 0.5 });
  }
  // The random cracks and grime blobs that the map drew before. The slabs have their own cracks now, but the calls stay, so the seeded match does not change.
  for (let i = 0; i < 26; i++) {
    rng.range(100, W - 100);
    rng.range(100, W - 100);
    for (let s = 0; s < 4; s++) {
      rng.range(-70, 70);
      rng.range(-70, 70);
    }
  }
  for (let i = 0; i < 40; i++) {
    rng.range(50, 140);
    rng.range(0, W);
    rng.range(0, W);
    rng.range(0.5, 0.75);
  }

  wall(g);
  return g;
}

function grassTufts(g: Graphics, rng: Rng, count: number, minX: number, maxX: number): void {
  for (let i = 0; i < count; i++) {
    const x = rng.range(minX, maxX);
    const y = rng.range(30, WORLD_SIZE - 30);
    const s = rng.range(5, 10);
    const col = rng.next() < 0.5 ? 0x8ba14f : 0x99ad5c;
    g.moveTo(x, y)
      .lineTo(x - s * 0.5, y - s)
      .moveTo(x, y)
      .lineTo(x, y - s * 1.25)
      .moveTo(x, y)
      .lineTo(x + s * 0.5, y - s)
      .stroke({ width: 2.5, color: col, alpha: 0.85 });
  }
}

/** Two-tone arena wall: outer dark rim + inner lit face + soft inner shadow. */
function wall(g: Graphics): void {
  const W = WORLD_SIZE;
  g.rect(0, 0, W, W).stroke({ width: 46, color: 0x4a3418, alignment: 1 });
  g.rect(10, 10, W - 20, W - 20).stroke({ width: 18, color: 0x6b4c26, alignment: 1 });
  g.rect(30, 30, W - 60, W - 60).stroke({ width: 26, color: 0x1c150d, alpha: 0.12, alignment: 1 });
}

/** Glowing cyan energy-field boundary for the orbital arena. */
function forcefieldWall(g: Graphics): void {
  const W = WORLD_SIZE;
  g.rect(0, 0, W, W).stroke({ width: 60, color: 0x0d3f52, alignment: 1 });
  g.rect(0, 0, W, W).stroke({ width: 10, color: 0x5fe0e8, alpha: 0.85, alignment: 1 });
  g.rect(14, 14, W - 28, W - 28).stroke({ width: 4, color: 0x9ff2f6, alpha: 0.5, alignment: 1 });
  g.rect(40, 40, W - 80, W - 80).stroke({ width: 30, color: 0x5fe0e8, alpha: 0.08, alignment: 1 });
}
