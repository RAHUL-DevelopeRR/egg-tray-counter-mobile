"""Draw run B's corrected boxes (run_abc.json) on each photo, coloured by reviewed stack; added boxes dashed-white.

  node reports/stack-review-20261208/run_abc.mjs --json > reports/stack-review-20261208/run_abc.json
  python reports/stack-review-20261208/render_corrected.py
Writes review/<set>/corrected.jpg.
"""
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
COLOURS = ["#e6194b", "#3cb44b", "#4363d8", "#f58231", "#911eb4", "#42d4f4", "#f032e6", "#bfef45", "#9a6324", "#000075", "#808000"]

report = json.loads((HERE / "run_abc.json").read_text(encoding="utf-8-sig"))
font = ImageFont.load_default(size=15)
for r in report:
    if "set" not in r:
        continue
    img = Image.open(HERE / "review" / r["set"] / "clean.jpg").convert("RGB")
    d = ImageDraw.Draw(img)
    stacks = sorted({b["stack"] for b in r["corrected_boxes"]}, key=lambda s: int(s[1:]))
    for b in r["corrected_boxes"]:
        c = COLOURS[stacks.index(b["stack"]) % len(COLOURS)]
        box = [b["x"] - b["width"] / 2, b["y"] - b["height"] / 2, b["x"] + b["width"] / 2, b["y"] + b["height"] / 2]
        d.rectangle(box, outline="white" if b["origin"] == "added" else c, width=3 if b["origin"] == "added" else 2)
        if b["origin"] == "added":
            d.rectangle([box[0] + 3, box[1] + 3, box[2] - 3, box[3] - 3], outline=c, width=1)
    for s in stacks:
        bs = [b for b in r["corrected_boxes"] if b["stack"] == s]
        top = min(bs, key=lambda b: b["y"])
        d.text((top["x"] - 10, top["y"] - top["height"] / 2 - 18), s, fill=COLOURS[stacks.index(s) % len(COLOURS)], font=font,
               stroke_width=2, stroke_fill="white")
    img.save(HERE / "review" / r["set"] / "corrected.jpg", quality=90)
    print(r["set"], len(r["corrected_boxes"]))
