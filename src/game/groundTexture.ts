import { Assets, Texture, TilingSprite } from "pixi.js";
import { WORLD_SIZE } from "./config";

/** A grain texture that repeats over a map's ground. The file is near white with darker marks, and the game multiplies it into the ground, so the ground keeps its own colors. */
export interface GroundTexture {
  /** File name, without extension, of the tile in the map's texture folder. */
  name: string;
  /** World-unit width of one repeat of the tile. */
  tile: number;
  /** How strongly the marks darken the ground, from 0 to 1. */
  strength: number;
}

/** The walls cover this much of the world's edge, and the texture stays inside them. */
const WALL = 46;

/** Loaded tiles by map id. */
const tiles = new Map<string, Texture>();

/** Proof build: the tiles live in the git-ignored .visuals folder, which only the dev server serves. A map whose tile is missing draws no texture. `override` loads that tile name for every map, and "none" loads nothing. */
export async function loadGroundTextures(maps: { id: string; groundTexture?: GroundTexture }[], override: string | null): Promise<void> {
  await Promise.all(
    maps.map(async (map) => {
      if (!map.groundTexture) return;
      const src = `/.visuals/assets/textures/${map.id}/${override ?? map.groundTexture.name}.png`;
      try {
        const res = await fetch(src, { method: "HEAD" });
        // The dev server answers a missing file with the app's HTML page.
        if (!res.ok || !res.headers.get("content-type")?.includes("image")) return;
        tiles.set(map.id, await Assets.load<Texture>({ src, data: { autoGenerateMipmaps: true } }));
      } catch {}
    }),
  );
}

/** The map's grain texture, repeated over the floor inside the walls, or null if its tile did not load. */
export function buildGroundTexture(mapId: string, spec: GroundTexture): TilingSprite | null {
  const texture = tiles.get(mapId);
  if (!texture) return null;
  const size = WORLD_SIZE - WALL * 2;
  const sprite = new TilingSprite({ texture, width: size, height: size });
  sprite.position.set(WALL);
  sprite.tileScale.set(spec.tile / texture.width);
  sprite.blendMode = "multiply";
  sprite.alpha = spec.strength;
  return sprite;
}
