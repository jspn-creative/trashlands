import { ImageSource, Texture } from "pixi.js";

/** A place that ground art can come from: a folder and the image format that it holds. */
interface ArtSource {
  dir: string;
  image: string;
}

/** The places to look for a map's ground art, in order. Approved art ships in public/ground/<map id>/ as WebP. In dev, art that is not approved yet loads from the git-ignored .visuals folder, which only the dev server serves. The release build drops that branch. */
export function artSources(mapId: string, devFolder: "decals" | "textures"): ArtSource[] {
  const sources = [{ dir: `/ground/${mapId}`, image: "webp" }];
  if (import.meta.env.DEV) sources.push({ dir: `/.visuals/assets/${devFolder}/${mapId}`, image: "png" });
  return sources;
}

/** Fetches a file and returns it only if the server sent the expected type. A server can answer a missing file with the app's HTML page, so the status alone is not enough. A plain GET, so the service worker can answer it from its precache when the device is offline. */
async function fetchTyped(url: string, type: string): Promise<Response | null> {
  try {
    const res = await fetch(url);
    return res.ok && res.headers.get("content-type")?.includes(type) ? res : null;
  } catch {
    return null;
  }
}

/** Loads a JSON file, or returns null if it is missing or broken. */
export async function loadJson<T>(url: string): Promise<T | null> {
  const res = await fetchTyped(url, "json");
  try {
    return res ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

/** Loads an image as a texture with mipmaps, or returns null if it is missing or broken. */
export async function loadImage(url: string): Promise<Texture | null> {
  const res = await fetchTyped(url, "image");
  if (!res) return null;
  try {
    const resource = await createImageBitmap(await res.blob());
    return new Texture({ source: new ImageSource({ resource, alphaMode: "premultiply-alpha-on-upload", autoGenerateMipmaps: true }) });
  } catch {
    return null;
  }
}
