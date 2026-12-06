"""Cut a generated decal sheet into an atlas the game can load.

Slice:  uv run --no-project --with pillow python -I slice_decals.py slice <out_dir> <sheet.png> [<sheet.png> ...]
Label:  uv run --no-project --with pillow python -I slice_decals.py label <atlas.json> <first>-<last>=<kind> [...]

A sheet holds separate small objects on a transparent background, or on one flat background color. Slice finds each object, drops specks, and packs the objects into a grid atlas `<name>.png` with a list of frames `<name>.json`. It also writes `<name>-index.jpg`, which shows each frame with its number. Slice names a green object "tuft" and any other object "pebble". Label gives the frames other kind names by number, for example `0-5=shell 6-9=starfish 10=driftwood`.
"""

import json
import sys
from collections import deque
from pathlib import Path

from PIL import Image

CELL = 160
PAD = 4
COLS = 6


def keyed(im: Image.Image) -> Image.Image:
    """Give a sheet with a flat background color an alpha channel."""
    rgb = im.convert("RGB")
    w, h = rgb.size
    bg = rgb.getpixel((2, 2))
    src = rgb.load()
    out = Image.new("RGBA", (w, h))
    dst = out.load()
    lo, hi = 60, 150
    for y in range(h):
        for x in range(w):
            p = src[x, y]
            d = max(abs(p[0] - bg[0]), abs(p[1] - bg[1]), abs(p[2] - bg[2]))
            if d <= lo:
                continue
            a = min(1.0, (d - lo) / (hi - lo))
            # Take the background color back out of a half-covered edge pixel.
            c = tuple(
                max(0, min(255, round((p[i] - bg[i] * (1 - a)) / a))) for i in range(3)
            )
            dst[x, y] = (c[0], c[1], c[2], round(a * 255))
    return out


def components(im: Image.Image, min_area: int):
    w, h = im.size
    alpha = im.getchannel("A").tobytes()
    seen = bytearray(w * h)
    boxes = []
    for start in range(w * h):
        if seen[start] or alpha[start] < 40:
            continue
        seen[start] = 1
        q = deque([start])
        x0 = x1 = start % w
        y0 = y1 = start // w
        area = 0
        while q:
            i = q.popleft()
            area += 1
            x, y = i % w, i // w
            x0, x1, y0, y1 = min(x0, x), max(x1, x), min(y0, y), max(y1, y)
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h:
                        j = ny * w + nx
                        if not seen[j] and alpha[j] >= 40:
                            seen[j] = 1
                            q.append(j)
        if area >= min_area:
            boxes.append((x0, y0, x1 + 1, y1 + 1))
    return boxes


def kind(crop: Image.Image) -> str:
    r = g = n = 0
    data = crop.tobytes()
    for i in range(0, len(data), 4):
        if data[i + 3] > 200:
            r += data[i]
            g += data[i + 1]
            n += 1
    return "tuft" if n and g > r * 1.04 else "pebble"


def slice_sheet(path: Path, out_dir: Path) -> None:
    im = Image.open(path)
    has_alpha = "A" in im.getbands() and im.getchannel("A").getextrema()[0] < 250
    im = im.convert("RGBA") if has_alpha else keyed(im)
    scale = im.size[0] / 1024
    boxes = components(im, round(250 * scale * scale))
    boxes.sort(key=lambda b: (round(b[1] / (90 * scale)), b[0]))
    crops = [im.crop(b) for b in boxes]
    biggest = max(max(c.size) for c in crops)
    f = min(1.0, (CELL - PAD * 2) / biggest)
    if f < 1:
        crops = [
            c.resize(
                (max(1, round(c.size[0] * f)), max(1, round(c.size[1] * f))),
                Image.LANCZOS,
            )
            for c in crops
        ]
    rows = -(-len(crops) // COLS)
    atlas = Image.new("RGBA", (COLS * CELL, rows * CELL), (0, 0, 0, 0))
    frames = []
    for i, c in enumerate(crops):
        x = (i % COLS) * CELL + (CELL - c.size[0]) // 2
        y = (i // COLS) * CELL + (CELL - c.size[1]) // 2
        atlas.paste(c, (x, y))
        frames.append({"kind": kind(c), "x": x, "y": y, "w": c.size[0], "h": c.size[1]})
    name = path.stem
    atlas.save(out_dir / f"{name}.png")
    (out_dir / f"{name}.json").write_text(json.dumps({"frames": frames}, indent=1))
    tufts = sum(1 for fr in frames if fr["kind"] == "tuft")
    print(
        f"{name}: {len(frames)} objects, {tufts} tufts, {len(frames) - tufts} pebbles, keyed={not has_alpha}, scale={f:.2f}"
    )


def index_image(json_path: Path) -> None:
    from PIL import ImageDraw

    frames = json.loads(json_path.read_text())["frames"]
    atlas = Image.open(json_path.with_suffix(".png")).convert("RGBA")
    out = Image.new("RGB", atlas.size, (120, 120, 120))
    out.paste(atlas, (0, 0), atlas)
    draw = ImageDraw.Draw(out)
    for i, fr in enumerate(frames):
        cx, cy = (fr["x"] // CELL) * CELL, (fr["y"] // CELL) * CELL
        draw.rectangle((cx, cy, cx + CELL - 1, cy + CELL - 1), outline=(70, 70, 70))
        draw.text((cx + 4, cy + 2), f"{i} {fr['kind']}", fill=(255, 255, 255))
    out.save(json_path.with_name(json_path.stem + "-index.jpg"), quality=88)


def label(json_path: Path, rules: list[str]) -> None:
    data = json.loads(json_path.read_text())
    for rule in rules:
        span, name = rule.split("=")
        first, _, last = span.partition("-")
        for i in range(int(first), int(last or first) + 1):
            data["frames"][i]["kind"] = name
    json_path.write_text(json.dumps(data, indent=1))
    index_image(json_path)
    kinds = [fr["kind"] for fr in data["frames"]]
    print(json_path.stem + ": " + ", ".join(f"{kinds.count(k)} {k}" for k in dict.fromkeys(kinds)))


def main() -> None:
    if sys.argv[1] == "label":
        label(Path(sys.argv[2]), sys.argv[3:])
        return
    out_dir = Path(sys.argv[2])
    out_dir.mkdir(parents=True, exist_ok=True)
    for p in sys.argv[3:]:
        slice_sheet(Path(p), out_dir)
        index_image(out_dir / f"{Path(p).stem}.json")


if __name__ == "__main__":
    main()
