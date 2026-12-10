"""Review packs for the 8 Dec stack-ownership review (Dec_8_plan.md, steps 1 and 2).

For each saved detection set: the photo as the boxes were made on it, with the handwritten count label painted out,
and every saved box numbered by its index in the saved `detections` list (the index the review edits refer to).
Writes, under review/<case>/:
  clean.jpg            the photo, label masked, no boxes
  boxes.jpg            the same with every saved box outlined and numbered
  strip-<k>-boxes.jpg  2x crops of each x-group of boxes (the Worker's grouping rule), with the boxes
  strip-<k>-clean.jpg  the same crop without boxes
  boxes.json           index, x, y, width, height, confidence of every saved box, and the strip x-ranges
No inference, no network. Reads only files already in the repository.

  python reports/stack-review-20261208/prep.py
"""

from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
ORIG = REPO / "datasets/field-2026-10/labelled-20261007/originals"

# Label masks: the handwritten count is painted out so that the review cannot read it. Pixel boxes in the frame of
# the saved detections (x0, y0, x1, y1), set by eye from reports/miss-taxonomy-20261101/overlays.
CASES = {
    "img-30": dict(response="reports/field-labelled-20261007/raw/batch-10.json", view="straight",
                   photo=ORIG / "img-30.jpeg", mask=(1290, 650, 1500, 810)),
    "L-80": dict(response="reports/mutaa-manual-vs-backend-20261031/raw/L-80.json", view="straight",
                 photo=ORIG / "img-30.jpeg", mask=(1290, 650, 1500, 810)),
    "img-36": dict(response="reports/field-labelled-20261007/raw/batch-12.json", view="straight",
                   photo=ORIG / "img-36.jpeg", mask=(420, 725, 780, 940)),
    "L-109": dict(response="reports/mutaa-manual-vs-backend-20261031/raw/L-109-ORANGE.json", view="straight",
                  photo=ORIG / "img-36.jpeg", mask=(420, 725, 780, 940)),
}
COLOURS = ["#e6194b", "#3cb44b", "#4363d8", "#f58231", "#911eb4", "#42d4f4", "#f032e6", "#9a6324"]


def load(case: dict):
    saved = json.loads((REPO / case["response"]).read_text(encoding="utf-8"))
    views = saved.get("views") or saved["response"]["views"]
    view = views[case["view"]]
    image = Image.open(case["photo"])
    sent = (saved.get("_sent") or {}).get(case["view"])
    if sent:  # MUTAA re-encodes: EXIF-upright, resized to the sent size (scripts/overlay_columns.py)
        image = ImageOps.exif_transpose(image)
        if list(image.size) != list(sent["sent"]):
            image = image.resize(tuple(sent["sent"]), Image.Resampling.LANCZOS)
    return view["detections"], image.convert("RGB")


def groups(dets):
    """The Worker's groupColumns: sort by x, join the last group within 0.6 x the median box width of its mean x."""
    boxes = sorted(range(len(dets)), key=lambda i: dets[i]["x"])
    widths = sorted(d["width"] for d in dets)
    n = len(widths)
    mw = widths[n // 2] if n % 2 else (widths[n // 2 - 1] + widths[n // 2]) / 2
    out: list[list[int]] = []
    for i in boxes:
        if out and dets[i]["x"] - sum(dets[j]["x"] for j in out[-1]) / len(out[-1]) < 0.6 * mw:
            out[-1].append(i)
        else:
            out.append([i])
    return out


def draw_boxes(img, dets, font, indices=None, offset=(0, 0), scale=1.0, colour_of=None):
    d = ImageDraw.Draw(img)
    for i, b in enumerate(dets):
        if indices is not None and i not in indices:
            continue
        x0 = (b["x"] - b["width"] / 2 - offset[0]) * scale
        y0 = (b["y"] - b["height"] / 2 - offset[1]) * scale
        x1 = (b["x"] + b["width"] / 2 - offset[0]) * scale
        y1 = (b["y"] + b["height"] / 2 - offset[1]) * scale
        c = colour_of(i) if colour_of else "#ff0000"
        d.rectangle([x0, y0, x1, y1], outline=c, width=2)
        d.text((x0 + 3, y0 + 1), str(i), fill=c, font=font, stroke_width=2, stroke_fill="white")


def main():
    for name, case in CASES.items():
        out = HERE / "review" / name
        out.mkdir(parents=True, exist_ok=True)
        dets, img = load(case)
        ImageDraw.Draw(img).rectangle(case["mask"], fill=(128, 128, 128))
        img.save(out / "clean.jpg", quality=92)
        gs = groups(dets)
        group_of = {i: k for k, g in enumerate(gs) for i in g}
        colour_of = lambda i: COLOURS[group_of[i] % len(COLOURS)]
        full = img.copy()
        draw_boxes(full, dets, ImageFont.load_default(size=16), colour_of=colour_of)
        full.save(out / "boxes.jpg", quality=92)
        strips = []
        for k, g in enumerate(gs):
            x0 = max(0, min(dets[i]["x"] - dets[i]["width"] / 2 for i in g) - 40)
            x1 = min(img.width, max(dets[i]["x"] + dets[i]["width"] / 2 for i in g) + 40)
            crop = img.crop((int(x0), 0, int(x1), img.height))
            big = crop.resize((crop.width * 2, crop.height * 2), Image.Resampling.LANCZOS)
            big.save(out / f"strip-{k + 1}-clean.jpg", quality=92)
            boxed = big.copy()
            draw_boxes(boxed, dets, ImageFont.load_default(size=22), indices=set(g), offset=(int(x0), 0), scale=2.0,
                       colour_of=colour_of)
            boxed.save(out / f"strip-{k + 1}-boxes.jpg", quality=92)
            strips.append({"strip": k + 1, "x_range": [round(x0, 1), round(x1, 1)], "boxes": sorted(g, key=lambda i: dets[i]["y"])})
        (out / "boxes.json").write_text(json.dumps({
            "case": name, "response": case["response"], "view": case["view"], "photo": str(case["photo"].relative_to(REPO)).replace("\\", "/"),
            "frame": [img.width, img.height], "label_mask": case["mask"],
            "boxes": [{"index": i, "x": b["x"], "y": b["y"], "width": b["width"], "height": b["height"],
                       "confidence": round(b.get("confidence", 1), 3)} for i, b in enumerate(dets)],
            "strips": strips,
        }, indent=1), encoding="utf-8")
        print(name, len(dets), "boxes,", len(gs), "x-groups", [len(g) for g in gs])


if __name__ == "__main__":
    main()
