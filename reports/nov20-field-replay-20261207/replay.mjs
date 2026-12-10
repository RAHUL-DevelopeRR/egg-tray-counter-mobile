// Use the built Worker, or give the path to a recovered Worker bundle as argv[2].
// node reports/nov20-field-replay-20261207/replay.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { declared, replayViews, syntheticCorner } from '../../cloudflare-worker/test/replay_benchmark.mjs';

const cases = JSON.parse(fs.readFileSync(new URL('./field-inputs.json', import.meta.url)));
const bundle = process.argv[2] ? pathToFileURL(resolve(process.argv[2])) : new URL('../../cloudflare-worker/dist/index.js', import.meta.url);
const worker = await import(bundle);
for (const scan of cases) {
  const captures = {}, headings = {};
  for (const [face, view] of Object.entries(scan.views)) {
    captures[face] = { source: view.source, blocked: view.blocked, heading: view.heading };
    headings[face] = view.heading;
  }
  const corner = scan.corner_reading;
  // The archived result keeps the CORNER interpretation only. Recreate its
  // five-column witness with the existing fixture and verify every geometric field.
  const extras = corner ? { ...syntheticCorner(corner.x, corner.y), elevated: true, topView: scan.top_view } : {};
  const modes = [['as recorded', extras, scan.views]];
  if (corner) {
    const withSize = { ...extras, ...declared(3, 3, { interior: 'unknown' }) };
    modes.push(['with 3x3 declaration', withSize, scan.views]);
    const withoutEmptyTaps = { ...withSize, topView: null };
    modes.push(['declared, empty elevated grid omitted', withoutEmptyTaps, scan.views]);
    // One diagnostic edit to this specific photo, based on the overlay. The
    // four marked boxes lie above the shorter front-right stack. No rule uses
    // these image coordinates and the original detections stay in the input.
    const front = scan.views.straight;
    const filtered = front.detections.filter(box => !(box.x > 500 && box.y < 880));
    assert.equal(front.detections.length - filtered.length, 4);
    modes.push(['same, four upper front-view boxes excluded', withoutEmptyTaps,
      { ...scan.views, straight: { ...front, detections: filtered } }]);
  }
  for (const [mode, inputs, views] of modes) {
    const response = replayViews(worker, views, headings, captures, inputs);
    const {block} = response;
    if (corner) {
      for (const key of ['x','y','side','columns','corner_column','note']) assert.equal(block.corner[key], corner[key]);
    }
    const actual = {
      status: block.status, total: block.total_trays, width: block.width, depth: block.depth, grid_rows: block.grid.length,
      side: [block.side_check.left.status, block.side_check.right.status], reason: block.inventory.withheld_reason,
      conflicts: block.conflicts.map(c => c.reason),
    };
    const changed = Object.keys(actual).filter(k => JSON.stringify(actual[k]) !== JSON.stringify(scan.archived[k]));
    const frontHeights = response.views.straight.stack_columns.map(c => c.walk_count);
    console.log(JSON.stringify({ scan: scan.scan_id.slice(0,8), mode, ...actual, front_heights: frontHeights, differs_from_archive: changed }));
  }
}
