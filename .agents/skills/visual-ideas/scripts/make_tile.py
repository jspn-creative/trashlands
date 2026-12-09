"""Turn a generated ground texture into a tile the game can repeat.

Usage: uv run --no-project --with pillow --with numpy python -I make_tile.py <out_dir> <texture.png> [<texture.png> ...]

For each texture the script prints a seam score, which is how much the picture jumps where the right edge meets the left edge and the bottom edge meets the top edge, divided by the jump between two neighbor columns or rows inside the picture. A score near 1 means the texture already repeats without a seam. The script then writes:
- `<name>.png`: a 1024 px tile with the seam blended away, large color drifts removed, and the colors lifted so that the lightest areas are white. The game draws it over the ground with a multiply blend, so it only adds grain and keeps the ground colors of the map.
- `<name>-raw2x2.jpg`: the untouched texture repeated 2 by 2, to look at the seam.
- `<name>-tile2x2.jpg`: the finished tile repeated 2 by 2 over the grass color.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

SIZE = 1024
GRASS = np.array([181, 192, 120], dtype=np.float32)


def seam_score(a: np.ndarray) -> float:
    inner_x = np.abs(a[:, 1:] - a[:, :-1]).mean()
    inner_y = np.abs(a[1:, :] - a[:-1, :]).mean()
    wrap_x = np.abs(a[:, 0] - a[:, -1]).mean()
    wrap_y = np.abs(a[0, :] - a[-1, :]).mean()
    return float((wrap_x / inner_x + wrap_y / inner_y) / 2)


def make_seamless(a: np.ndarray) -> np.ndarray:
    """Blend the picture with a copy of itself shifted by half its size. The copy has its seam in the middle, where the weight of the original is 1, and the original has its seam at the edges, where its weight is 0."""
    h, w = a.shape[:2]
    b = np.roll(a, (h // 2, w // 2), axis=(0, 1))
    ramp = lambda n: 0.5 - 0.5 * np.cos(np.linspace(0, 2 * np.pi, n, endpoint=False))
    m = np.minimum.outer(ramp(h), ramp(w)) ** 0.5
    m = np.clip((m - 0.25) / 0.5, 0, 1)[..., None]
    mean = a.mean(axis=(0, 1), keepdims=True)
    # A plain mix of two pictures loses contrast where both show. Dividing by this norm keeps the grain as strong there as elsewhere.
    norm = np.sqrt(m**2 + (1 - m) ** 2)
    return mean + ((a - mean) * m + (b - mean) * (1 - m)) / norm


def process(path: Path, out_dir: Path) -> None:
    im = Image.open(path).convert("RGB")
    side = min(im.size)
    im = im.crop((0, 0, side, side)).resize((SIZE, SIZE), Image.LANCZOS)
    a = np.asarray(im, dtype=np.float32)
    score = seam_score(a)
    Image.fromarray(np.tile(a.astype(np.uint8), (2, 2, 1))).resize((SIZE, SIZE)).save(out_dir / f"{path.stem}-raw2x2.jpg", quality=88)

    s = make_seamless(a)
    # Remove color drifts wider than about a sixth of the tile, which show as a repeating blotch in the game.
    pad = np.tile(np.clip(s, 0, 255).astype(np.uint8), (3, 3, 1))
    low = np.asarray(Image.fromarray(pad).filter(ImageFilter.GaussianBlur(SIZE / 12)), dtype=np.float32)[SIZE : 2 * SIZE, SIZE : 2 * SIZE]
    detail = s / np.maximum(low, 1)
    # Lift so that the lightest 3 percent become white. A multiply blend then darkens only where the texture has a mark.
    detail = np.clip(detail / np.percentile(detail, 97), 0, 1)
    tile = (detail * 255).astype(np.uint8)
    Image.fromarray(tile).save(out_dir / f"{path.stem}.png", optimize=True)
    shown = (np.tile(detail, (2, 2, 1)) * GRASS).astype(np.uint8)
    Image.fromarray(shown).resize((SIZE, SIZE)).save(out_dir / f"{path.stem}-tile2x2.jpg", quality=88)
    print(f"{path.stem}: raw {im.size[0]} px from {side} px, seam score {score:.2f}, after fix {seam_score(detail * 255):.2f}, mean darkening {1 - detail.mean():.2f}")


def main() -> None:
    out_dir = Path(sys.argv[1])
    out_dir.mkdir(parents=True, exist_ok=True)
    for p in sys.argv[2:]:
        process(Path(p), out_dir)


if __name__ == "__main__":
    main()
