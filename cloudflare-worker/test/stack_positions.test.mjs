import assert from 'node:assert/strict';
import test from 'node:test';
import * as worker from '../dist/index.js';
import { CAMERA, capturesFor, declared, replayViews, syntheticCorner } from './replay_benchmark.mjs';

// Synthetic detector output for floor-aligned stacks. Both ends of each
// face are in frame. A corner's nearer stack has a larger apparent pitch.
// opts.drop: [stack, k] boxes left out (k counted from the floor). opts.over: [stack, n, pitch, widthScale] n boxes of
// a stack behind, standing above that front stack and narrower (Dec_8_plan.md step 3, "a rear stack visible only at
// the top").
function face(heights, pitches, xOffset = 0, opts = {}) {
  const floor = 50 + Math.max(...heights.map((h, i) => h * pitches[i]), ...(opts.over ?? []).map(([i, n, p]) => heights[i] * pitches[i] + n * p));
  const drop = new Set((opts.drop ?? []).map(([i, k]) => `${i}:${k}`));
  const detections = heights.flatMap((h, i) => Array.from({ length: h }, (_, k) => k).filter(k => !drop.has(`${i}:${k}`)).map(k => ({
    class: 'egg_tray', confidence: 0.9, x: 100 + 100 * i + xOffset,
    y: floor - (k + 0.5) * pitches[i], width: 100, height: 0.9 * pitches[i],
  })));
  for (const [i, n, p, s] of opts.over ?? []) {
    const top = floor - heights[i] * pitches[i];
    for (let k = 0; k < n; k++) detections.push({ class: 'egg_tray', confidence: 0.9, x: 100 + 100 * i + xOffset,
      y: top - (k + 0.5) * p, width: 100 * s, height: 0.9 * p });
  }
  return { detections, image: { width: 100 * (heights.length + 1) + xOffset, height: floor + 30 } };
}

const captures = capturesFor('captured_still', CAMERA);
const size12 = declared(1, 2, { interior: 'unknown' });
const cornerFace = (heights, pitches) => ({ corner: face(heights, pitches), cornerSide: 'front_left',
  cornerCapture: { source: 'captured_still', blocked: false, heading: null } });
const cells = b => b.grid.flat().map(c => [c.x, c.y, c.z_layers, c.evidence_class]);
const run = (views, extras) => replayViews(worker, views, CAMERA, captures, extras).block;
// The 1 x 2 block's three faces for a front height f and a back height r (LEFT sees back then front, RIGHT front then back).
const sides = (f, r) => ({ left: face([r, f], [40, 40], 4), right: face([f, r], [40, 40], 12) });

test('one stack wide, two deep: retain the rear 8 when a mixed front reading disputes the 4', () => {
  const extras = { ...size12, ...cornerFace([8, 4], [40, 52]) };
  for (const front of [4, 12, 13]) {
    const views = { straight: face([front], [40]), ...sides(4, 8) };
    const b = run(views, extras);
    assert.deepEqual(cells(b), [
      [0, 0, front === 4 ? 4 : null, front === 4 ? 'measured' : 'conflict'],
      [0, 1, 8, 'measured'],
    ]);
    assert.equal(b.total_trays, front === 4 ? 12 : null);
    if (front !== 4) {
      const conflict = b.conflicts.find(c => c.cell?.[0] === 0 && c.cell?.[1] === 0);
      assert.deepEqual([conflict.straight_layers, conflict.left_layers, conflict.right_layers], [front, 4, 4]);
    } else {
      const unplaced = run(views, size12);
      assert.equal(unplaced.total_trays, null);
      assert.deepEqual(unplaced.grid, []);
      assert.equal(unplaced.side_check.left.retake, 'corner');
    }
  }
});

// Dec_8_plan.md step 3. Every case checks position, height, evidence class and total separately: a right total at the
// wrong positions must fail (last test). [S] synthetic, measured on the local Worker 0.7.3 + guard (dist D65FB432),
// 8 Dec 2026.

test('swapped order: front 8, back 4 keeps 8 at (0,0) and 4 at (0,1)', () => {
  const b = run({ straight: face([8], [40]), ...sides(8, 4) }, { ...size12, ...cornerFace([4, 8], [40, 52]) });
  assert.deepEqual(cells(b), [[0, 0, 8, 'measured'], [0, 1, 4, 'measured']]);
  assert.equal(b.status, 'estimated');
  assert.equal(b.total_trays, 12);
});

test('a rear stack visible only at its top, above the front 4: the front is withheld, the rear 8 kept', () => {
  // Four narrower boxes (0.83, a stack one tray depth behind) stand above the front stack's four on STRAIGHT.
  const b = run({ straight: face([4], [40], 0, { over: [[0, 4, 34, 0.83]] }), ...sides(4, 8) },
    { ...size12, ...cornerFace([8, 4], [40, 52]) });
  assert.deepEqual(cells(b), [[0, 0, null, 'conflict'], [0, 1, 8, 'measured']]);
  assert.equal(b.total_trays, null);
  assert.match(b.conflicts.find(c => c.cell?.[0] === 0 && c.cell?.[1] === 0).reason, /narrower than the ones below/);
});

test('equal heights on every face of a 2 x 2 block: placed by the corner reading, not by the heights', () => {
  const flat = run({ straight: face([6, 6], [40, 40]), left: face([6, 6], [40, 40], 4), right: face([6, 6], [40, 40], 12) },
    { ...declared(2, 2, { interior: 'unknown' }), ...syntheticCorner(2, 2) });
  assert.deepEqual(cells(flat), [[0, 0, 6, 'measured'], [1, 0, 6, 'measured'], [0, 1, 6, 'measured'], [1, 1, 6, 'measured']]);
  assert.equal(flat.total_trays, 24);
  const stepped = run({ straight: face([6, 6], [40, 40]), left: face([8, 6], [40, 40], 4), right: face([6, 8], [40, 40], 12) },
    { ...declared(2, 2, { interior: 'unknown' }), ...syntheticCorner(2, 2) });
  assert.deepEqual(cells(stepped), [[0, 0, 6, 'measured'], [1, 0, 6, 'measured'], [0, 1, 8, 'measured'], [1, 1, 8, 'measured']]);
  assert.equal(stepped.total_trays, 28);
  // Without a corner that reads 2 x 2, sides identical to STRAIGHT are taken as STRAIGHT again: no grid, no total.
  const unread = run({ straight: face([6, 6], [40, 40]), left: face([6, 6], [40, 40], 4), right: face([6, 6], [40, 40], 12) },
    { ...declared(2, 2, { interior: 'unknown' }), ...cornerFace([6, 6], [40, 52]) });
  assert.deepEqual(unread.grid, []);
  assert.equal(unread.inventory.withheld_reason, 'side_repeats_front');
});

test('duplicate views: RIGHT is the LEFT photo again, both cells withheld', () => {
  const left = face([8, 4], [40, 40], 4);
  const b = run({ straight: face([4], [40]), left, right: left }, { ...size12, ...cornerFace([8, 4], [40, 52]) });
  assert.deepEqual(cells(b), [[0, 0, null, 'conflict'], [0, 1, null, 'conflict']]);
  assert.equal(b.total_trays, null);
});

test('LEFT and RIGHT exchanged: the disputed front is withheld, not swapped into place', () => {
  const b = run({ straight: face([4], [40]), ...sides(8, 4) }, { ...size12, ...cornerFace([8, 4], [40, 52]) });
  assert.deepEqual(cells(b), [[0, 0, null, 'conflict'], [0, 1, 4, 'measured']]);
  assert.equal(b.total_trays, null);
});

test('a real gap in the front row (3 x 1, middle empty): withheld', () => {
  for (const missing of [[], [[1, 0]]]) {
    const b = run({ straight: face([5, 0, 5], [40, 40, 40]), left: face([5], [40], 4), right: face([5], [40], 12) },
      { ...declared(3, 1, { interior: 'unknown', missing_cells: missing }) });
    assert.equal(b.total_trays, null);
    assert.equal(b.status, 'conflict');
    assert.equal(b.conflicts[0].reason, 'declared 3 stacks wide, STRAIGHT shows 2');
  }
});

// Known wrong today (8 Dec 2026). The withheld grid closes the gap: the right stack is drawn at x = 1, beside the left
// one, though it stands at x = 2. The total is withheld, so no wrong number is released; the drawing is wrong.
test.todo('a real gap in the front row: the right stack is placed at x = 2, the gap at x = 1 shown empty', () => {
  const b = run({ straight: face([5, 0, 5], [40, 40, 40]), left: face([5], [40], 4), right: face([5], [40], 12) },
    { ...declared(3, 1, { interior: 'unknown', missing_cells: [[1, 0]] }) });
  assert.deepEqual(cells(b).filter(c => c[2] > 0).map(c => [c[0], c[1]]), [[0, 0], [2, 0]]);
});

test('a real gap inside a deep block (1 x 3, middle empty, seen on both sides): withheld', () => {
  const b = run({ straight: face([4], [40]), left: face([4, 0, 4], [40, 40, 40], 4), right: face([4, 0, 4], [40, 40, 40], 12) },
    { ...declared(1, 3, { interior: 'unknown', missing_cells: [[0, 1]] }), ...cornerFace([4, 0, 4], [40, 40, 52]) });
  assert.equal(b.total_trays, null);
  assert.deepEqual(b.grid, []);
});

// Known wrong today (8 Dec 2026): STRAIGHT misses the front stack's bottom (or top) tray and reads 3, both sides read
// that corner stack as 4, yet the cell is `measured` 3 and 11 is released for 12. Faces one layer apart keep the reading
// with fewest filled layers, STRAIGHT on a tie (buildBlock), so two agreeing side photos are overruled. Related to the
// S03/S04 single-reading misses of CLAUDE.md §4, not the same; changing the tie-break is a release-rule decision (the
// user's). The pin below records today's answer; the todo states the wanted one (withheld, or 4 at (0,0) and 12).
test('a missing end box on STRAIGHT: today 3 at (0,0) and 11 released (pins the one-layer tie-break)', () => {
  for (const k of [0, 3]) {
    const b = run({ straight: face([4], [40], 0, { drop: [[0, k]] }), ...sides(4, 8) }, { ...size12, ...cornerFace([8, 4], [40, 52]) });
    assert.deepEqual(cells(b), [[0, 0, 3, 'measured'], [0, 1, 8, 'measured']]);
    assert.equal(b.total_trays, 11);
  }
});
test.todo('a missing end box on STRAIGHT, both sides reading 4: no wrong total is released', () => {
  for (const k of [0, 3]) {
    const b = run({ straight: face([4], [40], 0, { drop: [[0, k]] }), ...sides(4, 8) }, { ...size12, ...cornerFace([8, 4], [40, 52]) });
    assert.ok(b.total_trays === null || b.total_trays === 12);
  }
});

test('a right total at the wrong positions is caught by the per-cell check', () => {
  const extras = { ...size12, ...cornerFace([8, 4], [40, 52]) };
  const right = run({ straight: face([4], [40]), ...sides(4, 8) }, extras);
  const swapped = run({ straight: face([8], [40]), ...sides(8, 4) }, { ...size12, ...cornerFace([4, 8], [40, 52]) });
  assert.equal(swapped.total_trays, right.total_trays);  // 12 both: a total-only score passes the swapped block
  assert.notDeepEqual(cells(swapped), cells(right));     // the per-cell score does not
});
