// Dec_8_plan.md step 2, runs A to C on the reviewed photos. Offline: saved detections, the local Worker build
// (cloudflare-worker/dist, run `npm.cmd --prefix cloudflare-worker run build` first) and the review files in this
// folder. No inference, no network. Index.ts is not changed: run C calls the exported walkLayers per reviewed stack.
//
//   A  saved V2 boxes, current counter (spanColumns + faceColumns, as faceVerdict and the block path read a face)
//   B  reviewer-corrected boxes (drops, splits, missed trays added), the same counter
//   C  the same corrected boxes, grouped by the reviewed stack ownership, then walkLayers per stack
//
// Reference per position: the reviewed count of the stack's visible tray layers [V] (review/<photo>.reviewed.json). It
// is a visible-segment reference, not a physical stack count, and never the handwritten face label [U], which is
// reported beside it only. B and C use reviewed inputs: they are upper bounds on what a fix could give, not predictions.
//
//   node reports/stack-review-20261208/run_abc.mjs [--json]
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as worker from '../../cloudflare-worker/dist/index.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..');
const read = rel => JSON.parse(fs.readFileSync(path.join(REPO, rel), 'utf8'));

// The face labels [U] are read here, after every reading below is computed from boxes and the review alone.
const PHOTOS = [
  { photo: 'img-30', sets: ['img-30', 'L-80'], label: { trays: 80, tier: 'U', scope: 'the 80 face square-on, 4 x 20 (registry)' } },
  { photo: 'img-36', sets: ['img-36', 'L-109'], label: { trays: 109, tier: 'U', scope: 'front face; scope tier B, set-back short stack at right (registry)' } },
];

const median = v => { const s = [...v].sort((a, b) => a - b); const n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };

/** The Worker's groupColumns, with box indices kept (index.ts groupColumns; spanColumns keeps groups of 3 or more). */
function groupIndices(boxes) {
  const ok = boxes.map((b, i) => i).filter(i => [boxes[i].x, boxes[i].y, boxes[i].width, boxes[i].height].every(Number.isFinite) && boxes[i].width > 0 && boxes[i].height > 0);
  const mw = median(ok.map(i => boxes[i].width));
  const groups = [];
  for (const i of [...ok].sort((a, b) => boxes[a].x - boxes[b].x)) {
    const last = groups[groups.length - 1];
    if (last && boxes[i].x - last.reduce((s, j) => s + boxes[j].x, 0) / last.length < 0.6 * mw) last.push(i);
    else groups.push([i]);
  }
  return groups.filter(g => g.length >= 3);
}

/** One face through the counter; each counter column with the reviewed owners of its boxes. */
function counterRead(boxes, owners, frame) {
  const groups = groupIndices(boxes);
  const columns = worker.spanColumns(boxes, frame);
  if (columns.length !== groups.length) throw Error(`grouping port disagrees: ${columns.length} vs ${groups.length}`);
  const ordered = [...columns].map((c, k) => ({ c, g: groups[k] })).sort((a, b) => a.c.x_min - b.c.x_min);
  const face = worker.faceColumns(columns, 'face');
  const capture = worker.captureQuality(columns, frame.width, frame.height, worker.medianBoxAspect(boxes));
  const cols = ordered.map(({ c, g }, k) => {
    const tally = {};
    for (const i of g) for (const s of owners[i] ?? ['(none)']) tally[s] = (tally[s] ?? 0) + 1;
    const owner = Object.entries(tally).sort((a, b) => b[1] - a[1])[0][0];
    return { column: k + 1, x: [c.x_min, c.x_max], boxes: g.length, walk: face[k].layers, filled: face[k].filled,
      reason: face[k].reason, doubts: face[k].doubts, owners: tally, owner };
  });
  const flagged = face.filter(c => c.reason).length;
  return { verdict: !capture.accepted ? 'withheld_gate' : flagged ? 'withheld_flagged' : 'accepted',
    face_total: face.reduce((s, c) => s + c.layers, 0), gate: capture.reasons, columns: cols };
}

/** The review's edits applied to the saved boxes: run B's input. Each corrected box keeps its owning stack. */
function corrected(saved, set) {
  const out = [], unplaced = [], byIndex = new Map(set.boxes.map(b => [b.index, b]));
  out.unplaced = unplaced;
  if (byIndex.size !== saved.length || saved.some((_, i) => !byIndex.has(i))) throw Error(`${set.case}: review does not cover every saved box exactly once`);
  const kept = s => set.boxes.filter(b => b.edit === 'keep' && b.stack === s).map(b => saved[b.index]);
  // Pitch from consecutive kept boxes, each gap divided by 1 + the trays the review says are missed inside it (a stack
  // with boxes on alternate trays only would otherwise get twice its pitch).
  const stackShape = s => {
    const idx = set.boxes.filter(b => b.edit === 'keep' && b.stack === s).map(b => b.index).sort((a, b) => saved[a].y - saved[b].y);
    if (!idx.length) return null;
    const k = idx.map(i => saved[i]), height = median(k.map(b => b.height));
    const inside = (a, b) => set.missed.filter(m => m.stack === s && m.after_box === a && m.before_box === b).reduce((t, m) => t + m.count, 0);
    const gaps = idx.slice(1).map((j, n) => (saved[j].y - saved[idx[n]].y) / (1 + inside(idx[n], j))).filter(g => g > 0.5 * height);
    return { x: median(k.map(b => b.x)), width: median(k.map(b => b.width)), height, pitch: gaps.length ? median(gaps) : height };
  };
  const yOf = new Map();
  for (const e of set.boxes) {
    const b = saved[e.index];
    if (e.edit === 'keep') { out.push({ ...b, stack: e.stack, origin: `saved ${e.index}` }); yOf.set(e.index, b.y); }
    else if (e.edit === 'split_stacks') for (const s of e.stacks) {
      const shape = stackShape(s) ?? b;
      out.push({ ...b, x: shape.x, width: shape.width, stack: s, origin: `split ${e.index}` });
      yOf.set(e.index, b.y);
    } else if (e.edit === 'split_trays') {
      const n = e.trays, top = b.y - b.height / 2, h = b.height / n;
      for (let k = 0; k < n; k++) out.push({ ...b, y: top + (k + 0.5) * h, height: h, stack: e.stack, origin: `split ${e.index}` });
      yOf.set(e.index, b.y);
    }
  }
  for (const m of set.missed) {
    const shape = stackShape(m.stack);
    // A stack with no kept box at all has no geometry to place boxes on: its missed trays are reported, not added.
    if (!shape) { unplaced.push({ stack: m.stack, count: m.count }); continue; }
    const above = m.after_box ?? null, below = m.before_box ?? null;
    const pitch = shape.pitch ?? shape.height;
    for (let k = 1; k <= m.count; k++) {
      let y;
      if (above !== null && below !== null) y = yOf.get(above) + (yOf.get(below) - yOf.get(above)) * k / (m.count + 1);
      else if (below !== null) y = yOf.get(below) - (m.count + 1 - k) * pitch;
      else if (above !== null) y = yOf.get(above) + k * pitch;
      else throw Error(`${set.case}: missed tray in ${m.stack} with no neighbour box`);
      if (!Number.isFinite(y)) throw Error(`${set.case}: missed tray beside a box that is not kept (${above}, ${below})`);
      out.push({ class: 'egg_tray', confidence: 0.9, x: shape.x, y, width: shape.width, height: shape.height, stack: m.stack, origin: 'added' });
    }
  }
  return out;
}

/** Run C: the corrected boxes of each reviewed stack walked on their own (gap filling only inside one stack). */
function ownedWalk(boxes) {
  const by = {};
  for (const b of boxes) (by[b.stack] ??= []).push(b);
  return Object.fromEntries(Object.entries(by).map(([s, bs]) => {
    const h = median(bs.map(b => b.height));
    const w = worker.walkLayers(bs.map(b => b.y), h, bs.filter(b => b.height > 1.5 * h).map(b => b.y));
    return [s, { boxes: bs.length, walk: w.count, filled: w.filled, unresolved: w.unresolved_gaps }];
  }));
}

/** Per reviewed stack: the counter column it got (or why none), against the reviewed reference. */
function perPosition(stacks, read, label) {
  return stacks.map(s => {
    const cols = read.columns.filter(c => c.owner === s.id);
    const shared = read.columns.filter(c => c.owner !== s.id && c.owners[s.id]);
    let reading = null, how;
    if (cols.length === 1) { reading = cols[0].walk; how = Object.keys(cols[0].owners).filter(k => k !== s.id && k !== '(none)').length ? 'merged with ' + Object.keys(cols[0].owners).filter(k => k !== s.id).join('+') : 'own column'; }
    else if (cols.length > 1) how = `split over ${cols.length} columns`;
    else how = shared.length ? `boxes inside column(s) owned by ${shared.map(c => c.owner).join(', ')}` : 'no column';
    const ref = s.visible_layers;
    return { stack: s.id, role: s.role, depth_row: s.depth_row, ref, ref_min: s.visible_layers_min, reading, how,
      error: ref !== null && reading !== null ? reading - ref : null, [label]: true };
  });
}

// A+sep: run A with the October separator's upper segments removed first, the automatic arm of
// reports/ownership-check-20261207 (no review input). Shown per position so that its 108 on img-36 can be placed.
function separatorRemoved(detectionSets) {
  const proc = spawnSync('python', [path.join(REPO, 'reports/ownership-check-20261207/upper_segments.py')], {
    input: JSON.stringify(detectionSets), encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  if (proc.error || proc.status !== 0) throw Error(proc.stderr || String(proc.error));
  return JSON.parse(proc.stdout).map(list => new Set(list));
}

const report = [];
for (const p of PHOTOS) {
  const reviewFile = `reports/stack-review-20261208/review/${p.photo}.reviewed.json`;
  if (!fs.existsSync(path.join(REPO, reviewFile))) { report.push({ photo: p.photo, missing: reviewFile }); continue; }
  const review = read(reviewFile);
  for (const setName of p.sets) {
    const pack = read(`reports/stack-review-20261208/review/${setName}/boxes.json`);
    const frame = { width: pack.frame[0], height: pack.frame[1] };
    const saved = pack.boxes.map(b => ({ class: 'egg_tray', confidence: b.confidence, x: b.x, y: b.y, width: b.width, height: b.height }));
    const set = review.sets.find(s => s.case === setName);
    const ownersA = Object.fromEntries(set.boxes.map(b => [b.index,
      b.edit === 'drop' ? ['(dropped)'] : b.edit === 'split_stacks' ? b.stacks : [b.stack ?? '(none)']]));
    const A = counterRead(saved, ownersA, frame);
    const removed = separatorRemoved([saved])[0];
    const keptIdx = saved.map((_, i) => i).filter(i => !removed.has(i));
    const Asep = counterRead(keptIdx.map(i => saved[i]), Object.fromEntries(keptIdx.map((i, k) => [k, ownersA[i]])), frame);
    const fixed = corrected(saved, set);
    const B = counterRead(fixed, Object.fromEntries(fixed.map((b, i) => [i, [b.stack]])), frame);
    const C = ownedWalk(fixed);
    const consistency = review.stacks.map(s => ({ stack: s.id, ref: s.visible_layers, corrected_boxes: fixed.filter(b => b.stack === s.id).length }))
      .filter(r => r.ref !== null && r.ref !== r.corrected_boxes);
    const rows = review.stacks.map(s => {
      const a = perPosition([s], A, 'A')[0], as = perPosition([s], Asep, 'Asep')[0], b = perPosition([s], B, 'B')[0], c = C[s.id];
      return { stack: s.id, role: s.role, depth_row: s.depth_row, top_visible: s.top_visible, bottom_visible: s.bottom_visible,
        ref: s.visible_layers, ref_min: s.visible_layers_min, covers: s.covers_on_top,
        A: a.reading, A_how: a.how, Asep: as.reading, Asep_how: as.how, B: b.reading, B_how: b.how, C: c ? c.walk : null, C_filled: c?.filled ?? null,
        errA: a.error, errB: b.error, errC: s.visible_layers !== null && c ? c.walk - s.visible_layers : null };
    });
    const target = rows.filter(r => r.role === 'target');
    const sum = (k, rs = target) => rs.every(r => r[k] !== null) ? rs.reduce((t, r) => t + r[k], 0) : null;
    const front = target.filter(r => r.depth_row === 0);
    const scored = target.filter(r => r.ref !== null);
    const tally = k => ({ right: scored.filter(r => r[k] === r.ref).length, wrong: scored.filter(r => r[k] !== null && r[k] !== r.ref).length,
      no_reading: scored.filter(r => r[k] === null).length });
    report.push({ photo: p.photo, set: setName, frame: pack.frame, boxes_saved: saved.length, boxes_corrected: fixed.length,
      edits: { drop: set.boxes.filter(b => b.edit === 'drop').length, split_stacks: set.boxes.filter(b => b.edit === 'split_stacks').length,
        split_trays: set.boxes.filter(b => b.edit === 'split_trays').length, missed: set.missed.reduce((t, m) => t + m.count, 0) },
      consistency_mismatches: consistency, missed_not_placed: fixed.unplaced,
      A: { verdict: A.verdict, face_total: A.face_total, gate: A.gate, columns: A.columns },
      B: { verdict: B.verdict, face_total: B.face_total, gate: B.gate, columns: B.columns },
      C: { face_total_target: target.every(r => r.C !== null) ? target.reduce((t, r) => t + r.C, 0) : null },
      rows,
      target_sums: { reviewed_visible_V: sum('ref'), A: sum('A'), B: sum('B'), C: sum('C') },
      front_row_sums: { reviewed_visible_V: sum('ref', front), A: sum('A', front), B: sum('B', front), C: sum('C', front) },
      positions: { scored: scored.length, A: tally('A'), Asep: tally('Asep'), B: tally('B'), C: tally('C') },
      Asep: { verdict: Asep.verdict, face_total: Asep.face_total, removed: [...removed].sort((x, y) => x - y) },
      corrected_boxes: fixed.map(b => ({ x: b.x, y: b.y, width: b.width, height: b.height, stack: b.stack, origin: b.origin })),
      label_U: p.label });
  }
}

if (process.argv.includes('--json')) console.log(JSON.stringify(report, null, 1));
else for (const r of report) {
  if (r.missing) { console.log(`${r.photo}: no review file (${r.missing})`); continue; }
  console.log(`\n## ${r.set} (photo ${r.photo}); A ${r.A.verdict} ${r.A.face_total}, A+sep ${r.Asep.verdict} ${r.Asep.face_total} (removed ${r.Asep.removed.length}), B ${r.B.verdict} ${r.B.face_total}; edits ${JSON.stringify(r.edits)}`);
  if (r.consistency_mismatches.length) console.log('  corrected boxes differ from the reviewed count:', JSON.stringify(r.consistency_mismatches));
  if (r.missed_not_placed.length) console.log('  missed trays not placed (stack has no kept box):', JSON.stringify(r.missed_not_placed));
  console.log('  stack role row | ref [V] | A (how) | A+sep | B (how) | C');
  for (const x of r.rows) console.log(`  ${x.stack} ${x.role} ${x.depth_row} | ${x.ref ?? `>=${x.ref_min}`} | ${x.A ?? '-'} (${x.A_how}) | ${x.Asep ?? '-'} | ${x.B ?? '-'} (${x.B_how}) | ${x.C ?? '-'}`);
  console.log('  target sums:', JSON.stringify(r.target_sums), ' front row:', JSON.stringify(r.front_row_sums), ' label [U]:', r.label_U.trays);
  console.log('  positions:', JSON.stringify(r.positions));
}
