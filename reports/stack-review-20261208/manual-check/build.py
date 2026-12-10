"""Build the blind manual tally page: manual-check/index.html (one self-contained file).

The page embeds the two photos with the handwritten count painted out (review/<set>/clean.jpg) and, per stack, only
a crop rectangle and a neutral description. It holds no count of any kind: no AI reading, no label, no box count.
A person clicks every tray of each stack, records the egg count of its top and bottom rows (a parity cross-check),
and exports a JSON file. compare_manual.mjs scores that file afterwards.

  python reports/stack-review-20261208/manual-check/build.py
"""
import base64
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent

# Crop rectangles: the x extent of the corrected boxes of each stack (run_abc.json, set img-30 / img-36), or the
# reviewed floor x range for a stack with no box, widened by a margin; full photo height for top and floor context.
# Descriptions are written here by hand and name no count.
DESCRIPTIONS = {
    "img-30": {
        "S3": "Leftmost stack of the main block (it leans to the left toward the top).",
        "S4": "Second stack of the main block from the left.",
        "S5": "Third stack of the main block from the left.",
        "S6": "Rightmost stack of the main block, nearest the camera.",
    },
    "img-36": {
        "S4": "The short stack at the front left, standing on the floor, with grey pulp (paper) cover(s) on top.",
        "S3": "The stack standing BEHIND the short front-left stack: only its upper part shows, above the front stack's "
              "pulp cover. Click only the trays of this back stack that you can see.",
        "S5": "First tall front stack from the left (just right of the short front-left stack).",
        "S6": "Second tall front stack from the left.",
        "S7": "Third tall front stack from the left.",
        "S8": "Fourth tall front stack from the left.",
        "S9": "Fifth tall front stack from the left (the rightmost tall one).",
        "S10": "The short stack at the far right of the block, set back a little, with pulp cover(s) on top.",
        "S11": "The tall stack seen only as a narrow strip at the far right, behind the short far-right stack (above "
               "its pulp cover). Click only what you can see.",
    },
}
ORDER = {"img-30": ["S3", "S4", "S5", "S6"], "img-36": ["S4", "S3", "S5", "S6", "S7", "S8", "S9", "S10", "S11"]}
MARGIN = 45
PAD = 8


def review_mask(photo):
    return json.loads((ROOT / "review" / photo / "boxes.json").read_text(encoding="utf-8"))["label_mask"]


def main():
    report = json.loads((ROOT / "run_abc.json").read_text(encoding="utf-8-sig"))
    photos = []
    for photo in ["img-30", "img-36"]:
        r = next(x for x in report if x.get("set") == photo)
        review = json.loads((ROOT / "review" / f"{photo}.reviewed.json").read_text(encoding="utf-8"))
        floor = {s["id"]: (s["x_floor_min"], s["x_floor_max"]) for s in review["stacks"]}
        w, h = r["frame"]
        stacks = []
        for sid in ORDER[photo]:
            boxes = [b for b in r["corrected_boxes"] if b["stack"] == sid]
            if boxes:
                x0 = min(b["x"] - b["width"] / 2 for b in boxes)
                x1 = max(b["x"] + b["width"] / 2 for b in boxes)
            else:
                x0, x1 = floor[sid]
            stacks.append({"id": sid, "describe": DESCRIPTIONS[photo][sid],
                           "crop": [max(0, round(x0 - MARGIN)), 0, min(w, round(x1 + MARGIN)), h]})
        # The page's own copy: the review's masked photo with the label mask widened by PAD px (a 1-px sliver of ink
        # showed at the edge of the img-36 mask), saved in photos/ so that compare_manual.mjs can check exports.
        image = Image.open(ROOT / "review" / photo / "clean.jpg").convert("RGB")
        x0, y0, x1, y1 = review_mask(photo)
        ImageDraw.Draw(image).rectangle((x0 - PAD, y0 - PAD, x1 + PAD, y1 + PAD), fill=(128, 128, 128))
        (HERE / "photos").mkdir(exist_ok=True)
        image.save(HERE / "photos" / f"{photo}.jpg", quality=92)
        jpg = (HERE / "photos" / f"{photo}.jpg").read_bytes()
        photos.append({"photo": photo, "frame": [w, h], "sha256_photo": hashlib.sha256(jpg).hexdigest(),
                       "src": "data:image/jpeg;base64," + base64.b64encode(jpg).decode("ascii"), "stacks": stacks})
    page = (HERE / "template.html").read_text(encoding="utf-8").replace("/*__DATA__*/null", json.dumps(photos))
    (HERE / "index.html").write_text(page, encoding="utf-8")
    print("index.html", len(page) // 1024, "KB;", sum(len(p["stacks"]) for p in photos), "stacks")


if __name__ == "__main__":
    main()
