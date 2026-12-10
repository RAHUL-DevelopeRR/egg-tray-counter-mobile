"""Fetch the stored records of the emulator's scans of 8 Dec 2026 from staging, read-only.

Lists the day's scans with the admin day list, keeps only those owned by the emulator's device, then saves each
scan's stored answer (GET /v1/scans/<id>/result) and its archive listing (GET /v1/scans/<id>/archive).
The admin token is read from work/secrets/staging-admin-token and sent only as a header; it is never printed.
No upload, no inference, no paid call.

  python reports/emulator-scans-20261208/fetch_scans.py
"""
import json
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
BASE = "https://egg-tray-counter-api-staging.rahultech72216.workers.dev"
DEVICE = "3f93ecc9-d808-4b8c-bc55-5ba8f140276d"
TOKEN = (REPO / "work/secrets/staging-admin-token").read_text(encoding="ascii").strip()


def get(path):
    req = urllib.request.Request(BASE + path, headers={"Authorization": f"Bearer {TOKEN}", "User-Agent": "egg-tray-tools/1.0",
                                                       "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.loads(r.read().decode("utf-8"))


mine, cursor, pages = [], None, 0
while True:
    page = get("/v1/admin/scans?day=2026-12-08" + (f"&cursor={cursor}" if cursor else ""))
    pages += 1
    mine += [s for s in page.get("scans", []) if s.get("device_id") == DEVICE]
    cursor = page.get("next_cursor") or page.get("cursor")
    if not cursor or pages > 50:
        break
mine.sort(key=lambda s: s["first_upload"])
print(f"{len(mine)} scans of device 3F93-ECC9 ({pages} page(s) read; other devices' rows not kept)")
raw = HERE / "raw"
raw.mkdir(exist_ok=True)
for n, s in enumerate(mine, 1):
    sid = s["scan_id"]
    result = get(f"/v1/scans/{sid}/result")
    archive = get(f"/v1/scans/{sid}/archive")
    (raw / f"scan{n}-{sid[:8]}.json").write_text(json.dumps({"listing": s, "result": result, "archive": archive}, indent=1), encoding="utf-8")
    print(n, sid, s["first_upload"], s.get("views"), "declaration" if s.get("declaration") else "-", (s.get("job") or {}).get("pipeline_version"))
