// Dec_8_plan.md step 3: what the local Worker does today on each listed position case. Synthetic [S], offline.
// Prints the grid per case (x, y, height, evidence class), the total and status, and the conflict reasons.
//   node reports/stack-review-20261208/explore_positions.mjs
import * as worker from '../../cloudflare-worker/dist/index.js';
import { CAMERA, capturesFor, declared, replayViews, syntheticCorner } from '../../cloudflare-worker/test/replay_benchmark.mjs';

// As in cloudflare-worker/test/stack_positions.test.mjs: floor-aligned stacks, 100 px apart. opts.drop: [stack, k]
// pairs of boxes to leave out (k counted from the floor); opts.scale: per-stack box width factor (a stack behind looks
// narrower); opts.over: [stack, n, pitch, scale] n extra boxes of a stack behind, standing above that front stack.
export function face(heights, pitches, xOffset = 0, opts = {}) {
  const floor = 50 + Math.max(...heights.map((h, i) => h * pitches[i]), ...(opts.over ?? []).map(([i, n, p]) => heights[i] * pitches[i] + n * p));
  const drop = new Set((opts.drop ?? []).map(([i, k]) => `${i}:${k}`));
  const detections = heights.flatMap((h, i) => Array.from({ length: h }, (_, k) => k).filter(k => !drop.has(`${i}:${k}`)).map(k => ({
    class: 'egg_tray', confidence: 0.9, x: 100 + 100 * i + xOffset,
    y: floor - (k + 0.5) * pitches[i], width: 100 * (opts.scale?.[i] ?? 1), height: 0.9 * pitches[i],
  })));
  for (const [i, n, p, s] of opts.over ?? []) {
    const top = floor - heights[i] * pitches[i];
    for (let k = 0; k < n; k++) detections.push({ class: 'egg_tray', confidence: 0.9, x: 100 + 100 * i + xOffset,
      y: top - (k + 0.5) * p, width: 100 * s, height: 0.9 * p });
  }
  const n = Math.max(heights.length, 1);
  return { detections, image: { width: 100 * (n + 1) + xOffset, height: floor + 30 } };
}

const captures = capturesFor('captured_still', CAMERA);
const corner = (heights, pitches, side = 'front_left') => ({ corner: face(heights, pitches), cornerSide: side,
  cornerCapture: { source: 'captured_still', blocked: false, heading: null } });
function run(name, views, extras) {
  const r = replayViews(worker, views, CAMERA, captures, extras);
  const b = r.block;
  console.log(`\n# ${name}\n  status ${b.status} total ${b.total_trays} width ${b.width} depth ${b.depth} withheld ${b.inventory?.withheld_reason ?? null}`);
  console.log('  grid', JSON.stringify(b.grid.flat().map(c => [c.x, c.y, c.z_layers, c.evidence_class])));
  if (b.conflicts.length) console.log('  conflicts', JSON.stringify(b.conflicts.map(c => [c.cell ?? null, c.reason, c.straight_layers ?? null, c.left_layers ?? null, c.right_layers ?? null])));
  console.log('  side', JSON.stringify(b.side_check), ' rescan', r.rescan.recommended_view);
  console.log('  front walk', JSON.stringify(r.views.straight.stack_columns.map(c => [c.walk_count, c.doubts])));
  return b;
}

const size12 = declared(1, 2, { interior: 'unknown' });
// 1. The reference 4 -> 8 (front 4, back 8).
run('4 -> 8 (front 4, back 8)', { straight: face([4], [40]), left: face([8, 4], [40, 40], 4), right: face([4, 8], [40, 40], 12) },
  { ...size12, ...corner([8, 4], [40, 52]) });
// 2. Swapped order: front 8, back 4.
run('8 -> 4 (front 8, back 4)', { straight: face([8], [40]), left: face([4, 8], [40, 40], 4), right: face([8, 4], [40, 40], 12) },
  { ...size12, ...corner([4, 8], [40, 52]) });
// 3. Front conflict 12 and 13 (mixed front column read as one), sides 4.
for (const f of [12, 13]) run(`front read ${f}, sides 4/8`, { straight: face([f], [40]), left: face([8, 4], [40, 40], 4), right: face([4, 8], [40, 40], 12) },
  { ...size12, ...corner([8, 4], [40, 52]) });
// 4. Rear stack visible only at the top: front 4 boxes and above them the top 4 trays of the rear 8, narrower (0.83).
run('rear top above front (4 + 4 narrower boxes)', { straight: face([4], [40], 0, { over: [[0, 4, 34, 0.83]] }), left: face([8, 4], [40, 40], 4), right: face([4, 8], [40, 40], 12) },
  { ...size12, ...corner([8, 4], [40, 52]) });
// 5. Missing stack end: the front stack's bottom tray has no box on STRAIGHT.
run('front bottom box missing on STRAIGHT', { straight: face([4], [40], 0, { drop: [[0, 0]] }), left: face([8, 4], [40, 40], 4), right: face([4, 8], [40, 40], 12) },
  { ...size12, ...corner([8, 4], [40, 52]) });
run('front top box missing on STRAIGHT', { straight: face([4], [40], 0, { drop: [[0, 3]] }), left: face([8, 4], [40, 40], 4), right: face([4, 8], [40, 40], 12) },
  { ...size12, ...corner([8, 4], [40, 52]) });
// 6. Equal-height sides: a 2 x 2 block, every stack 6.
run('2 x 2, all stacks 6 (equal sides)', { straight: face([6, 6], [40, 40]), left: face([6, 6], [40, 40], 4), right: face([6, 6], [40, 40], 12) },
  { ...declared(2, 2, { interior: 'unknown' }), ...corner([6, 6], [40, 52]) });
run('2 x 2, all stacks 6, corner reading 2 x 2', { straight: face([6, 6], [40, 40]), left: face([6, 6], [40, 40], 4), right: face([6, 6], [40, 40], 12) },
  { ...declared(2, 2, { interior: 'unknown' }), ...syntheticCorner(2, 2) });
run('2 x 2, front 6/6, back 8/8 (sides 8,6 and 6,8), corner reading 2 x 2', { straight: face([6, 6], [40, 40]), left: face([8, 6], [40, 40], 4), right: face([6, 8], [40, 40], 12) },
  { ...declared(2, 2, { interior: 'unknown' }), ...syntheticCorner(2, 2) });
// 7. A real gap: a 3 x 1 row with the middle place empty.
run('3 x 1 row, middle place empty, declared missing (1,0)', { straight: face([5, 0, 5], [40, 40, 40]), left: face([5], [40], 4), right: face([5], [40], 12) },
  { ...declared(3, 1, { interior: 'unknown', missing_cells: [[1, 0]] }) });
run('1 x 3 deep, middle place empty (sides show the gap)', { straight: face([4], [40]), left: face([4, 0, 4], [40, 40, 40], 4), right: face([4, 0, 4], [40, 40, 40], 12) },
  { ...declared(1, 3, { interior: 'unknown', missing_cells: [[0, 1]] }), ...corner([4, 0, 4], [40, 40, 52]) });
run('3 x 1 row, middle place empty', { straight: face([5, 0, 5], [40, 40, 40]), left: face([5], [40], 4), right: face([5], [40], 12) },
  { ...declared(3, 1, { interior: 'unknown' }) });
// 8. Duplicate views: RIGHT is the LEFT photo again.
{ const left = face([8, 4], [40, 40], 4);
  run('RIGHT duplicates LEFT', { straight: face([4], [40]), left, right: left }, { ...size12, ...corner([8, 4], [40, 52]) }); }
// 9. Correct sum at the wrong positions: LEFT and RIGHT exchanged (the side photos taken from the wrong sides).
run('LEFT/RIGHT exchanged (sum 12, positions swapped?)', { straight: face([4], [40]), left: face([4, 8], [40, 40], 4), right: face([8, 4], [40, 40], 12) },
  { ...size12, ...corner([8, 4], [40, 52]) });
