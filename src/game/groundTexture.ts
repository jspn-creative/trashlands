import { Container, Graphics, Texture, TilingSprite } from "pixi.js";
import { WORLD_SIZE } from "./config";
import { artSources, loadImage } from "./groundArt";

/** A grain texture that repeats over a map's ground. The file is near white with darker marks, and the game multiplies it into the ground, so the ground keeps its own colors. */
export interface GroundTexture {
  /** File name, without extension, of the tile in the map's art folder. */
  name: string;
  /** World-unit width of one repeat of the tile. */
  tile: number;
  /** How strongly the marks darken the ground, from 0 to 1. */
  strength: number;
}

/** The grain textures that a map offers, so a settings menu can list them later. Only the default loads at startup and is precached for offline play. */
export interface GroundTextures {
  /** The `name` of the option that the map uses. */
  default: string;
  options: GroundTexture[];
  /** A second grain for one part of the ground, such as the streets of a city. Without it, the first grain covers the whole floor. */
  part?: GroundTexturePart;
}

/** A second grain for one part of a map's ground, with its own options. */
export interface GroundTexturePart {
  default: string;
  options: GroundTexture[];
  /** Draws the part in world units. The part's grain shows only inside it, and the map's first grain shows only outside it. */
  area: (g: Graphics) => void;
}

interface Tile {
  texture: Texture;
  option: GroundTexture;
}

/** The walls cover this much of the world's edge, and the texture stays inside them. */
const WALL = 46;

/** Loaded tiles by map id, with the option that each one draws. */
const tiles = new Map<string, Tile>();
/** Loaded tiles of each map's part, by map id. */
const partTiles = new Map<string, Tile>();
/** The part of the ground that each map with a part grain gives. The first grain stays out of it even when the part's tile does not load. */
const partAreas = new Map<string, (g: Graphics) => void>();

/** A dev URL parameter, or null in a release build. */
const devParam = (name: string) => (import.meta.env.DEV ? new URLSearchParams(location.search).get(name) : null);

/** Loads the chosen grain option of one map and makes it the one that the map draws. A name that is not an option (dev only) loads that file with the default option's repeat and strength. Returns false and keeps the map's current tile if the file is missing or broken. */
export async function loadGroundTexture(mapId: string, spec: GroundTextures, name = spec.default): Promise<boolean> {
  const tile = await loadTile(mapId, spec, name);
  if (tile) tiles.set(mapId, tile);
  return !!tile;
}

/** Loads one option of a set of grain options, or returns null if the file is missing or broken. */
async function loadTile(mapId: string, spec: { default: string; options: GroundTexture[] }, name = spec.default): Promise<Tile | null> {
  const fallback = spec.options.find((o) => o.name === spec.default) ?? spec.options[0];
  const option = spec.options.find((o) => o.name === name) ?? (import.meta.env.DEV && fallback ? { ...fallback, name } : null);
  if (!option) return null;
  for (const { dir, image } of artSources(mapId, "textures")) {
    const texture = await loadImage(`${dir}/${option.name}.${image}`);
    if (texture) return { texture, option };
  }
  return null;
}

/** Loads each map's default grain option, or the option named `override` (dev only). "none" loads nothing. A map whose tile is missing or broken draws no texture. A map's part grain loads its default, or the option named `partOverride`, which comes from the dev URL parameter `asphalt`. "none" there draws the part without a grain. */
export async function loadGroundTextures(maps: { id: string; groundTexture?: GroundTextures }[], override: string | null = null, partOverride = devParam("asphalt")): Promise<void> {
  if (override === "none") return;
  await Promise.all(
    maps.map(async (map) => {
      const spec = map.groundTexture;
      if (!spec) return;
      await loadGroundTexture(map.id, spec, override ?? undefined);
      if (!spec.part) return;
      partAreas.set(map.id, spec.part.area);
      const tile = partOverride === "none" ? null : await loadTile(map.id, spec.part, partOverride ?? undefined);
      if (tile) partTiles.set(map.id, tile);
    }),
  );
}

/** The map's grain texture, repeated over the floor inside the walls, or null if its tile did not load. A map with a part grain gets both grains, each kept to its own part of the ground by a mask. */
export function buildGroundTexture(mapId: string): Container | null {
  const main = tiles.get(mapId);
  const area = partAreas.get(mapId);
  if (!area) return main ? grainSprite(main) : null;
  const part = partTiles.get(mapId);
  if (!main && !part) return null;
  const layer = new Container();
  for (const [tile, inverse] of [
    [main, true],
    [part, false],
  ] as const) {
    if (!tile) continue;
    const sprite = grainSprite(tile);
    const mask = new Graphics();
    area(mask);
    layer.addChild(mask, sprite);
    sprite.setMask({ mask, inverse });
  }
  return layer;
}

/** One grain tile, repeated over the floor inside the walls. */
function grainSprite({ texture, option }: Tile): TilingSprite {
  const size = WORLD_SIZE - WALL * 2;
  const sprite = new TilingSprite({ texture, width: size, height: size });
  sprite.position.set(WALL);
  sprite.tileScale.set(option.tile / texture.width);
  sprite.blendMode = "multiply";
  sprite.alpha = option.strength;
  return sprite;
}
