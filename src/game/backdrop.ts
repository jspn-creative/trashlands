import { Container, Texture } from "pixi.js";
import { WORLD_SIZE } from "./config";
import { loadImage, loadJson } from "./groundArt";

/** A far layer that the game draws under the play area. Its view has its center at (0, 0), which sits at the middle of the screen when the camera is at the middle of the world. */
export interface BackdropLayer {
  view: Container;
  /** How far the layer moves for each unit that the play area moves, from 0 (never moves) to 1 (moves with the play area). The layer also scales by `zoom ** parallax`, so a far layer zooms less than the play area. */
  parallax: number;
  /** Half the width and height of the view, in its own units. The game scales the view up when it would not cover the screen otherwise, so its edge never shows at any zoom, screen size, or camera position. */
  radius: number;
}

/** Places each layer for the camera, as `Camera.apply` places the world. */
export function placeBackdrop(layers: BackdropLayer[], camX: number, camY: number, zoom: number, screenW: number, screenH: number): void {
  const mid = WORLD_SIZE / 2;
  for (const layer of layers) {
    const ox = (camX - mid) * layer.parallax;
    const oy = (camY - mid) * layer.parallax;
    const cover = Math.max(screenW / 2 / Math.max(1, layer.radius - Math.abs(ox)), screenH / 2 / Math.max(1, layer.radius - Math.abs(oy)));
    const scale = Math.max(zoom ** layer.parallax, cover);
    layer.view.scale.set(scale);
    layer.view.position.set(screenW / 2 - ox * scale, screenH / 2 - oy * scale);
  }
}

/** A backdrop picture and the JSON file that goes with it, if there is one. */
export interface BackdropArt<T> {
  texture: Texture;
  data: T | null;
}

const art = new Map<string, Promise<BackdropArt<unknown> | null>>();

/** The backdrop that the map shows: `name`, or in dev the value of the URL parameter `backdrop=<name>`. A map can read the value as a picture to load or as another way to draw its backdrop. The value `none` means no picture, so the map draws its code version. */
export function backdropChoice(name: string): string {
  return (import.meta.env.DEV && new URLSearchParams(location.search).get("backdrop")) || name;
}

/** The places to look for a backdrop picture, in order. Approved pictures ship in public/backdrops/<map id>/ as WebP. In dev, pictures that are not approved yet load from the git-ignored .visuals folder as JPEG. The release build drops that branch. */
function backdropSources(mapId: string): { dir: string; image: string }[] {
  const sources = [{ dir: `/backdrops/${mapId}`, image: "webp" }];
  if (import.meta.env.DEV) sources.push({ dir: `/.visuals/assets/backdrops/${mapId}`, image: "jpg" });
  return sources;
}

/** Loads a backdrop picture, `<name>.webp` or `<name>.jpg`, and `<name>.json` next to it, once, from the first place in `backdropSources` that has the picture. The name `none`, and a picture that is in no place, give null. */
export function backdropArt<T>(mapId: string, name: string): Promise<BackdropArt<T> | null> {
  if (name === "none") return Promise.resolve(null);
  const key = `${mapId}/${name}`;
  let loaded = art.get(key);
  if (!loaded) {
    loaded = (async () => {
      for (const { dir, image } of backdropSources(mapId)) {
        const texture = await loadImage(`${dir}/${name}.${image}`);
        if (texture) return { texture, data: await loadJson<unknown>(`${dir}/${name}.json`) };
      }
      return null;
    })();
    art.set(key, loaded);
  }
  return loaded as Promise<BackdropArt<T> | null>;
}
