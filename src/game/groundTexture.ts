import { Texture, TilingSprite } from "pixi.js";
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
}

/** The walls cover this much of the world's edge, and the texture stays inside them. */
const WALL = 46;

/** Loaded tiles by map id, with the option that each one draws. */
const tiles = new Map<string, { texture: Texture; option: GroundTexture }>();

/** Loads the chosen grain option of one map and makes it the one that the map draws. A name that is not an option (dev only) loads that file with the default option's repeat and strength. Returns false and keeps the map's current tile if the file is missing or broken. */
export async function loadGroundTexture(mapId: string, spec: GroundTextures, name = spec.default): Promise<boolean> {
  const fallback = spec.options.find((o) => o.name === spec.default) ?? spec.options[0];
  const option = spec.options.find((o) => o.name === name) ?? (import.meta.env.DEV && fallback ? { ...fallback, name } : null);
  if (!option) return false;
  for (const { dir, image } of artSources(mapId, "textures")) {
    const texture = await loadImage(`${dir}/${option.name}.${image}`);
    if (!texture) continue;
    tiles.set(mapId, { texture, option });
    return true;
  }
  return false;
}

/** Loads each map's default grain option, or the option named `override` (dev only). "none" loads nothing. A map whose tile is missing or broken draws no texture. */
export async function loadGroundTextures(maps: { id: string; groundTexture?: GroundTextures }[], override: string | null = null): Promise<void> {
  if (override === "none") return;
  await Promise.all(maps.map((map) => map.groundTexture && loadGroundTexture(map.id, map.groundTexture, override ?? undefined)));
}

/** The map's grain texture, repeated over the floor inside the walls, or null if its tile did not load. */
export function buildGroundTexture(mapId: string): TilingSprite | null {
  const loaded = tiles.get(mapId);
  if (!loaded) return null;
  const { texture, option } = loaded;
  const size = WORLD_SIZE - WALL * 2;
  const sprite = new TilingSprite({ texture, width: size, height: size });
  sprite.position.set(WALL);
  sprite.tileScale.set(option.tile / texture.width);
  sprite.blendMode = "multiply";
  sprite.alpha = option.strength;
  return sprite;
}
