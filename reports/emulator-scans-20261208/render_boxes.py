"""Draw what the model labelled on each photo of the five emulator scans (8 Dec 2026).

Every egg_tray box from the stored staging answer is drawn on the photo exactly as the app sent it (photos/), coloured
by the stack column the Worker put it in (its groupColumns rule: groups of 3+ boxes are counted, smaller groups are
strays, drawn grey), with each column's walk count and doubts written above it. Writes overlays/scanN-view.jpg.

  python reports/emulator-scans-20261208/render_boxes.py
"""
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
COLOURS = ["#e6194b", "#3cb44b", "#4363d8", "#f58231", "#911eb4", "#42d4f4", "#f032e6", "#bfef45", "#9a6324", "#000075"]


def groups(dets):
    ok = [i for i, d in enumerate(dets) if d["width"] > 0 and d["height"] > 0]
    ws = sorted(dets[i]["width"] for i in ok)
    n = len(ws)
    mw = ws[n // 2] if n % 2 else (ws[n // 2 - 1] + ws[n // 2]) / 2
    out = []
    for i in sorted(ok, key=lambda i: dets[i]["x"]):
        if out and dets[i]["x"] - sum(dets[j]["x"] for j in out[-1]) / len(out[-1]) < 0.6 * mw:
            out[-1].append(i)
        else:
            out.append([i])
    return out


(HERE / "overlays").mkdir(exist_ok=True)
summary = []
for f in sorted((HERE / "raw").glob("scan*.json")):
    n = f.stem.split("-")[0]
    rec = json.loads(f.read_text(encoding="utf-8"))["result"]
    for view in ["straight", "left", "right"]:
        v = rec["views"][view]
        dets = v["detections"]
        img = Image.open(HERE / "photos" / f"{n}-{view}.jpg").convert("RGB")
        if [img.width, img.height] != [v["image"]["width"], v["image"]["height"]]:
            print(f"{n} {view}: photo {img.size} differs from the answer's image {v['image']}")
        d = ImageDraw.Draw(img)
        size = max(14, img.width // 70)
        font = ImageFont.load_default(size=size)
        counted = [g for g in groups(dets) if len(g) >= 3]
        strays = [g for g in groups(dets) if len(g) < 3]
        cols = sorted(v.get("stack_columns", []), key=lambda c: c["x_min"])
        for k, g in enumerate(sorted(counted, key=lambda g: min(dets[i]["x"] - dets[i]["width"] / 2 for i in g))):
            c = COLOURS[k % len(COLOURS)]
            for rank, i in enumerate(sorted(g, key=lambda i: dets[i]["y"]), 1):
                b = dets[i]
                box = [b["x"] - b["width"] / 2, b["y"] - b["height"] / 2, b["x"] + b["width"] / 2, b["y"] + b["height"] / 2]
                d.rectangle(box, outline=c, width=max(2, img.width // 500))
                d.text((box[0] + 3, box[1] + 1), f"{rank}·{b.get('confidence', 0):.2f}", fill=c, font=ImageFont.load_default(size=max(10, size * 2 // 3)),
                       stroke_width=2, stroke_fill="white")
            col = cols[k] if k < len(cols) else {}
            top = min(dets[i]["y"] - dets[i]["height"] / 2 for i in g)
            x0 = min(dets[i]["x"] - dets[i]["width"] / 2 for i in g)
            label = f"c{k + 1}: {col.get('walk_count', '?')} layers ({len(g)} boxes)"
            d.text((x0, max(0, top - 2.6 * size)), label, fill=c, font=font, stroke_width=3, stroke_fill="white")
            if col.get("doubts"):
                d.text((x0, max(0, top - 1.4 * size)), ",".join(col["doubts"])[:60], fill=c, font=ImageFont.load_default(size=max(10, size * 2 // 3)),
                       stroke_width=2, stroke_fill="white")
        for g in strays:
            for i in g:
                b = dets[i]
                d.rectangle([b["x"] - b["width"] / 2, b["y"] - b["height"] / 2, b["x"] + b["width"] / 2, b["y"] + b["height"] / 2], outline="#888888", width=2)
        img.save(HERE / "overlays" / f"{n}-{view}.jpg", quality=88)
        summary.append(f"{n} {view}: {len(dets)} boxes, {len(counted)} counted columns {[c.get('walk_count') for c in cols]}, {sum(len(g) for g in strays)} stray boxes, frame {img.size}")
print("\n".join(summary))
