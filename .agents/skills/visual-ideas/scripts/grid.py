"""Join pictures into one contact sheet, so an agent can look at several at once.

Usage: uv run -q --no-project --with pillow python -I grid.py <out.jpg> <columns> <width of each picture in px> <picture> [<picture> ...]
"""

import sys
from PIL import Image
out, cols, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
ims = [Image.open(f).convert("RGB") for f in sys.argv[4:]]
ims = [i.resize((w, round(i.size[1] * w / i.size[0]))) for i in ims]
h = ims[0].size[1]
rows = -(-len(ims) // cols)
g = Image.new("RGB", (cols * w, rows * h))
for k, i in enumerate(ims):
    g.paste(i, ((k % cols) * w, (k // cols) * h))
g.save(out, quality=86)
