"""Copy the 8 Dec review workflow's results (journal.jsonl) into review/<photo>.reviewed.json and .annotators.json.

  python reports/stack-review-20261208/save_reviews.py <journal.jsonl>
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
METHOD = ("two blind Claude Code reviewers (A, B) from the pixels, handwritten labels painted out, then a reconciler who "
          "re-inspected every disagreement; 8 Dec 2026; evidence tier V (AI visual), not reviewed by the user")

lines = [json.loads(l) for l in open(sys.argv[1], encoding="utf-8")]
label = {l["key"]: l["label"] for l in lines if l["type"] == "started"}
res = {label[l["key"]]: l["result"] for l in lines if l["type"] == "result"}
for photo in ["img-30", "img-36"]:
    rec = dict(res[f"reconcile {photo}"])
    rec = {"photo": photo, "tier": "V", "method": METHOD, **rec}
    (HERE / "review" / f"{photo}.reviewed.json").write_text(json.dumps(rec, indent=1), encoding="utf-8")
    ann = {"photo": photo, "tier": "V", "A": res[f"annotate {photo} A"], "B": res[f"annotate {photo} B"]}
    (HERE / "review" / f"{photo}.annotators.json").write_text(json.dumps(ann, indent=1), encoding="utf-8")
    print(photo)
    for who, r in [("A", ann["A"]), ("B", ann["B"]), ("R", rec)]:
        print(" ", who, [(s["id"], s["role"][0], s["depth_row"], s["visible_layers"], s["visible_layers_min"],
                          "T" if s["top_visible"] else "-", "B" if s["bottom_visible"] else "-", s["confidence"][0]) for s in r["stacks"]])
