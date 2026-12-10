// Offline experiment. Only the three primary faces are filtered, before the
// same Worker grouping and release checks in both arms. No inferred totals
// from the Python separator are substituted for the Worker's own counts.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as worker from '../../cloudflare-worker/dist/index.js';
import {
  VIEWS, loadJson, REGISTRY, declared, faceVerdict, replayViews, responseViews, syntheticCorner,
} from '../../cloudflare-worker/test/replay_benchmark.mjs';
import { ruleCases, runRuleCase } from '../../cloudflare-worker/test/rule_cases.mjs';

const registry = loadJson(REGISTRY);
const field = loadJson('reports/nov20-field-replay-20261207/field-inputs.json');
const faces = registry.faces.map(f => responseViews(loadJson(f.detections.file))[f.detections.view]);
const trios = registry.trios.map(t => responseViews(loadJson(t.response)));
const rules = ruleCases();
const views = [...faces, ...[...trios, ...field.map(s => s.views), ...rules.map(c => c.views)]
  .flatMap(set => VIEWS.map(face => set[face]))];
const helper = fileURLToPath(new URL('./upper_segments.py', import.meta.url));
const proc = spawnSync('python', [helper], {
  input: JSON.stringify(views.map(v => v.detections)), encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
});
if (proc.error) throw proc.error;
if (proc.status !== 0) throw Error(proc.stderr);
const indices = JSON.parse(proc.stdout);
assert.equal(indices.length, views.length);
const filtered = new Map(views.map((v, i) => {
  const removed = new Set(indices[i]);
  return [v, { ...v, detections: v.detections.filter((_, j) => !removed.has(j)) }];
}));
const filterSet = set => Object.fromEntries(VIEWS.map(face => [face, filtered.get(set[face])]));
const reading = result => ({ status: result.block.status, total: result.block.total_trays });
const changes = rows => rows.filter(r => JSON.stringify(r.original) !== JSON.stringify(r.candidate));
const released = (rows, arm) => rows.filter(r => r[arm].total !== null).length;

const faceRows = faces.map((v, i) => {
  const f = registry.faces[i];
  function read(view) {
    const result = faceVerdict(worker, view.detections, f.image);
    return { status: result.outcome, total: result.total };
  }
  return { id: f.id, original: read(v), candidate: read(filtered.get(v)) };
});
const trioRows = trios.map((set, i) => ({
  id: registry.trios[i].id,
  original: reading(replayViews(worker, set)), candidate: reading(replayViews(worker, filterSet(set))),
}));
const ruleRows = rules.map(c => ({
  id: c.id, truth: c.truth, original: reading(runRuleCase(worker, c)),
  candidate: reading(runRuleCase(worker, { ...c, views: filterSet(c.views) })),
}));
const fieldRows = field.map(s => {
  const headings = Object.fromEntries(VIEWS.map(face => [face, s.views[face].heading]));
  const c = s.corner_reading;
  const extras = c ? { ...syntheticCorner(c.x, c.y), elevated: true, topView: s.top_view } : {};
  function run(set) {
    const result = replayViews(worker, set, headings, s.views, extras);
    return { ...reading(result), front: result.views.straight.stack_columns.map(v => v.walk_count) };
  }
  return { id: s.scan_id, original: run(s.views), candidate: run(filterSet(s.views)) };
});

// Single-photo-set attribution. The three indices below are selected by visual
// inspection of the archived RIGHT photo and are never used by the automatic arm.
const example = field.find(s => s.scan_id === 'e11ea3e8-7cb6-4108-8d46-2fa8f381b461');
const corrected = filterSet(example.views);
const right = corrected.right;
const reviewedRight = right.detections.filter(box => !(box.x > 600 && box.x < 670 && box.y < 310));
assert.equal(right.detections.length - reviewedRight.length, 3);
const notes = { ...declared(3, 3, { interior: 'unknown' }), ...syntheticCorner(3, 3), elevated: true };
const headings = Object.fromEntries(VIEWS.map(f => [f, example.views[f].heading]));
function reviewCorner(views) {
  const result = replayViews(worker, views, headings, example.views, notes);
  const cornerColumn = result.views.right.stack_columns[0];
  return {
    ...reading(result), front: result.views.straight.stack_columns.map(c => c.walk_count),
    right: result.views.right.stack_columns.map(c => c.walk_count),
    rightCornerFilled: cornerColumn.walk_filled, rightCapture: result.block.capture.right,
    conflicts: result.block.conflicts.map(c => c.reason),
  };
}
console.log(JSON.stringify({
  faces: { n: faces.length, changed: changes(faceRows) },
  trios: { n: trios.length, originalReleased: released(trioRows, 'original'), candidateReleased: released(trioRows, 'candidate'), changed: changes(trioRows) },
  rules: { n: rules.length, originalReleased: released(ruleRows, 'original'), candidateReleased: released(ruleRows, 'candidate'), changed: changes(ruleRows) },
  field: fieldRows,
  reviewedCorner: {
    automatic: reviewCorner(corrected),
    rightReviewed: reviewCorner({ ...corrected, right: { ...right, detections: reviewedRight } }),
  },
}, null, 2));
