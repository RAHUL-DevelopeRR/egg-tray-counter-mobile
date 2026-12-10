import assert from 'node:assert/strict';
import test from 'node:test';
import * as w from '../dist/index.js';
import { ruleCases, runRuleCase, ruleSummary, judgeRule, noisyViews, mixedFace } from './rule_cases.mjs';
import { syntheticFace as S, syntheticCorner, declared, CAMERA, capturesFor, replayViews } from './replay_benchmark.mjs';

// ---- 0.7.0 stacking rule (docs/PLAN_5_MULTI_PHOTO.md §4, §7 Phase 1; docs/GRID_CONTRACT_0.7.0.md). Cases FR01-FR21 are
// in test/rule_cases.mjs. A case Plan 5 expects to fail today is a TODO with its reason: FR04 and FR14 document risks the
// rule cannot see (two faces agreeing on an under-read; a hidden hole with no tap); the FR13 family is withheld since
// Phase 1b (3 Dec 2026) except the named residuals below; FR13-outside needs Decision 18; FR18 shows that the printed
// range covers the hidden stacks only, not over-read face stacks.
const KNOWN = {
  'FR04': 'residual risk: two faces agreeing on an under-read (Plan 5 FR04)',
  'FR14': 'residual risk: a hidden hole with no tap (S29 twin, Plan 5 FR14)',
  // Phase 1b: FR13, FR13-side and FR13-corner are enforced again: the noise-free sweeps are withheld at every scale. On
  // 0.7.3 (4 Dec 2026) older checks answer first for the deepest steps: "layer counts disagree" at 0.80 to 0.85 (as on
  // 0.7.0), the 0.7.1 edge step for FR13 0.87/0.90 and FR13-corner 0.87 to 0.93; stepped_column withholds the rest
  // (FR13 0.93 to 0.97, FR13-side 0.87 to 0.97, FR13-corner 0.95/0.97), which 0.7.3 alone released as 291. That is not
  // field proof: with box noise steps of 0.90 and above are often missed (the FR13 noise test).
  // FR13-outside stays a TODO for its reason, Decision 18; on 0.7.3 the 0.7.1 edge step already withholds it (on 0.7.0
  // the stepped column did).
  'FR13-outside': 'Plan 5 Decision 18: a partial standing outside the X x Y rectangle (withheld since Phase 1b, not decided)',
  'FR18': 'the printed range covers the hidden stacks (120-126, truth 120), not the two over-read face stacks (+2)',
};
// FR13-few: at 0.80-0.87 the stack behind is hidden by the partial of 18 (released right, enforced); from 0.90 one or two of
// its boxes show above it and read +1 or +2 with no step seen (STEP_MIN_PART 3; measured 3 Dec 2026).
const FEW_TODO = 'residual: one or two boxes of the stack behind above a partial show no step (STEP_MIN_PART 3)';
// FR13-p16-deep at 0.70: one far box above the partial joins the column (288 for 287), the same total as Worker 0.7.0
// before Phase 1b (measured 3 Dec 2026 on the prototype). The FR13-few shape at a deep step; a residual, not a regression.
const DEEP_TODO = { 'FR13-p16-deep 0.70': 'residual: one far box above a partial of 16 shows no step (288 for 287, as before Phase 1b)' };
const scaleOf = c => Number(c.id.match(/scale ([0-9.]+)/)[1]);
const runs = ruleCases().map(c => ({ c, r: runRuleCase(w, c) })).map(({ c, r }) => ({ c, r, s: ruleSummary(r) }));
const get = prefix => runs.find(x => x.c.id.startsWith(prefix + ' '));

for (const { c, s } of runs) {
  const key = c.sweep ?? c.id.split(' ')[0];
  const todo = KNOWN[key] ?? (key === 'FR13-few' && scaleOf(c) >= 0.9 ? FEW_TODO : null)
    ?? (c.sweep ? DEEP_TODO[`${c.sweep} ${scaleOf(c).toFixed(2)}`] ?? null : null);
  test(`rule ${c.id}`, todo ? { todo } : {}, () => {
    assert.ok(judgeRule(c.check, s, c.truth), `${c.check}: got ${s.status} ${s.total} (${s.withheld_reason}), truth ${c.truth}; expected ${c.expect}`);
  });
}

test('no rule case returns exact or confirmed, and no released rule block is exact', () => {
  for (const { c, s } of runs) {
    assert.notEqual(s.status, 'confirmed', c.id);
    if (s.rule_height !== null) assert.notEqual(s.status, 'exact', c.id);
  }
});

test('FR01: 171 counted on faces + 6 hidden stacks x 20 by the stacking rule = 291; the front 19 is the cover partner', () => {
  const { r, s } = get('FR01');
  const inv = r.block.inventory, rule = r.block.rule;
  assert.deepEqual([s.status, s.total, inv.counted_trays, inv.assumed_trays, inv.estimated_total], ['estimated', 291, 171, 120, 291]);
  assert.deepEqual([rule.height, rule.partner, rule.full_heights, rule.range_heights], [20, 19, [19, 20], [19, 20]]);
  assert.deepEqual(rule.basis.map(b => [b.x, b.y, b.face]), [[0, 2, 'left'], [4, 2, 'right']]);
  assert.deepEqual([inv.rule_stacks, inv.rule_trays, inv.rule_trays_range, inv.sensitivity_per_layer], [6, 120, [114, 120], 6]);
  // The 0.6.0 neighbour ranges are null for a rule block: app 0.6.x then prints "(range not given)" and hides its range row.
  assert.deepEqual([inv.assumed_range, inv.estimated_range, inv.provisional], [null, null, null]);
  assert.equal(inv.note, '171 counted on faces; 6 hidden stacks x 20 = 120 full by the stacking rule (not seen); ' +
    'cover trays are sometimes used: the hidden stacks hold 114 to 120 tray layers');
  assert.deepEqual([r.block.grid_contract, r.block.suggested_views, r.block.depth_basis], ['0.7.0', [], 'declaration']);
  for (const g of r.block.grid.flat().filter(g => g.hidden)) assert.deepEqual([g.z_layers, g.assumed_from, g.assumed_range], [20, 'stacking_rule', [20, 20]]);
  // Two front corners are read the same by two separate captures (M, in stacks).
  assert.equal(inv.two_photo_stacks, 2);
});

test('FR02 / FR03: a face stack above the full heights withholds, names STRAIGHT, and gives provisional figures at both heights', () => {
  const two = get('FR02');
  assert.deepEqual([two.s.rescan_view, two.r.block.rule.taller.map(t => [t.x, t.y, t.layers, t.released])], ['straight', [[2, 0, 21, false]]]);
  assert.match(two.r.rescan.reason, /^STRAIGHT: the stack at \(2, 0\) reads 21 trays, above the block's full height \(19 or 20, with or without a cover tray\)/);
  const p = two.r.block.rule.provisional;
  assert.deepEqual([p.kind, p.counted_on_faces, p.at_rule_height, p.at_taller], ['stack_taller_than_rule_height', 172, 292, {height: 21, estimated_total: 298}]);
  // Never in the inventory: app 0.6.x would title any inventory provisional "DEPTH NOT PROVEN".
  assert.equal(two.r.block.inventory.provisional, null);
  const three = get('FR03');
  assert.deepEqual([three.s.rule_height, three.r.block.rule.taller.map(t => [t.x, t.y]), three.s.total], [20, [[0, 0], [1, 0]], null]);
});

test('FR05: a back corner below the full heights breaks "the back row is full": withheld, retake LEFT', () => {
  const { r, s } = get('FR05');
  assert.deepEqual([s.withheld_reason, s.rescan_view, s.total], ['back_corner_below_rule_height', 'left', null]);
  assert.deepEqual(r.block.rule.back_corners.map(b => [b.x, b.y, b.layers, b.check]), [[0, 2, 18, 'below'], [4, 2, 20, 'full']]);
  assert.equal(r.block.rule.provisional.at_rule_height, 289);
});

test('FR06: a one-deep row has no hidden stack: the rule is not used and the answer is 0.6.0\'s', () => {
  const { r, s } = get('FR06');
  assert.deepEqual([s.status, s.total, r.block.rule, r.block.typical_layers], ['estimated', 99, null, 20]);
  assert.equal(r.block.inventory.rule_stacks, null);
});

test('FR08-FR11, FR16: operator exceptions are honoured with a height and withhold without one; checks name their reason', () => {
  const missing = get('FR08');
  assert.deepEqual([missing.s.total, missing.r.block.inventory.rule_exceptions, missing.r.block.rule.exceptions],
    [271, 1, [{x: 2, y: 1, kind: 'declared_missing', layers: 0}]]);
  assert.deepEqual([get('FR09').s.withheld_reason, get('FR10').s.withheld_reason, get('FR11').s.withheld_reason, get('FR16').s.withheld_reason],
    ['inside_declared_partial', 'inside_step_up', 'inside_hint_below_rule', 'reference_height_differs']);
  assert.deepEqual(get('FR11').r.block.rule.hints_below, [{x: 2, y: 1, face: 'straight', layers: 14}]);
  // WITHHELD_NOTE explains each reason in the inventory note.
  for (const id of ['FR09', 'FR10', 'FR11', 'FR16']) assert.match(get(id).r.block.inventory.note, /^no inventory: /, id);
});

test('FR15: with every reading cut by the frame edge there is no clean basis: no_rule_height, provisional at the typical face height', () => {
  const { r, s } = get('FR15');
  assert.deepEqual([s.withheld_reason, s.rule_height, s.total], ['no_rule_height', null, null]);
  assert.match(r.rescan.reason, /^(LEFT|RIGHT): no full height for the hidden stacks/);
  assert.deepEqual(r.block.rule.provisional.at_typical_face_height, {height: 20, estimated_total: 291});
});

test('FR17: cover trays on some full stacks: the covered stacks are the partner height, never taller; the truth lies in the range', () => {
  const { r, s } = get('FR17');
  assert.deepEqual([s.status, s.total, s.rule_height, s.rule_partner, r.block.rule.taller], ['estimated', 301, 21, 20, []]);
  assert.deepEqual([s.rule_trays_range, s.estimated_range_by_rule], [[120, 126], [295, 301]]);
  assert.match(r.block.inventory.note, /cover trays are sometimes used: the hidden stacks hold 120 to 126 tray layers$/);
});

test('FR20: a doubted face reading below H stays at its reading; the result says how far it could rise (Decision 9)', () => {
  const { r, s } = get('FR20');
  assert.deepEqual([s.total, s.doubted_low_up_to, r.block.rule.doubted_low.map(d => [d.x, d.y, d.layers])], [291, 292, [[3, 0, 19]]]);
  // Without a clean 19 the faces show only H: nobody knows whether 20 includes a cover tray, so the range is 19-21 per stack.
  assert.deepEqual([s.rule_partner, s.rule_trays_range], [null, [114, 126]]);
});

test('FR21 and S21: a side that repeats the front counts for H once a CORNER photo and the declaration settle it; a copy never does', () => {
  assert.deepEqual([get('FR21').s.status, get('FR21').s.total], ['estimated', 180]);
  const copies = replayViews(w, {straight: S([20, 20, 20]), left: S([20, 20, 20]), right: S([20, 20, 20])}, CAMERA,
    capturesFor('captured_still', CAMERA), {...syntheticCorner(3, 3), ...declared(3, 3, {interior: 'unknown'})});
  assert.deepEqual([copies.views.left.duplicate_of, copies.block.total_trays, copies.block.inventory.withheld_reason], ['straight', null, 'no_rule_height']);
});

test('Decision 3 options change one switch: strict sides withhold a near-square block; any photo lets one photo set H', () => {
  const s26 = {views: {straight: S([15, 15, 15, 15]), left: S([15, 15, 15], {shift: 1}), right: S([15, 15, 15], {shift: 2})}, headings: CAMERA,
    extras: {...syntheticCorner(4, 3), ...declared(4, 3, {interior: 'unknown'})}};
  const run = rule => ruleSummary(runRuleCase(w, s26, rule));
  assert.deepEqual([run().total, run({basis: 'doubted_allowed'}).total, run({basis: 'any_photo'}).total], [180, 180, 180]);
  assert.deepEqual([run({basis: 'strict_sides'}).total, run({basis: 'strict_sides'}).withheld_reason], [null, 'no_rule_height']);
  // Any photo: the 10s of one photo set H with no second face and no back corner (Plan 5 §4.5, ef823816). Under (a) no
  // back corner reads a height another face reads, so there is no H at all.
  const one = {views: {straight: S([10, 10, 18, 10, 12]), left: S([16, 14, 10], {shift: 1}), right: S([12, 13, 15], {shift: 2})}, headings: CAMERA,
    extras: declared(5, 3, {interior: 'unknown'})};
  const any = ruleSummary(runRuleCase(w, one, {basis: 'any_photo'}));
  assert.deepEqual([any.rule_height, any.withheld_reason], [10, 'stack_taller_than_rule_height']);
  assert.deepEqual([ruleSummary(runRuleCase(w, one)).rule_height, ruleSummary(runRuleCase(w, one)).withheld_reason], [null, 'no_rule_height']);
  // The cover range off (covers never used, Decision 4 alternative): one height only, and the plurality guard can be on.
  const fr01 = get('FR01').c;
  const flat = ruleSummary(runRuleCase(w, fr01, {coverRange: false}));
  assert.deepEqual([flat.total, flat.rule_partner, flat.rule_trays_range], [291, null, [120, 120]]);
  const fr18 = get('FR18').c;
  // FR18 with covers never used: more face stacks read 20 than the 21 that H rests on (Plan 5 FR18, second answer).
  assert.equal(ruleSummary(runRuleCase(w, fr18, {coverRange: false, plurality: true})).withheld_reason, 'rule_height_ambiguous');
});

test('a released rule block keeps the 0.6.x app contract: three views, the legacy fields, the 0.6.0 inventory keys', () => {
  const { r } = get('FR01');
  assert.deepEqual(Object.keys(r.views).sort(), ['left', 'right', 'straight']);
  for (const v of ['left', 'right', 'straight']) assert.deepEqual([typeof r.views[v].quality, typeof r.views[v].accepted], ['number', 'boolean']);
  assert.deepEqual([r.processing.mode, r.status, r.total_trays, r.scan_id], ['model_spatial_v1', 'rescan_required', null, 'replay']);
  for (const k of ['counted_trays', 'counted_stacks', 'assumed_trays', 'assumed_range', 'assumed_stacks', 'estimated_total', 'estimated_range',
    'hidden_stacks', 'hidden_stacks_top_checked', 'unchecked_hidden_stacks', 'missing_stacks', 'withheld_reason', 'provisional', 'released'])
    assert.ok(k in r.block.inventory, k);
  // Tray layers only: no egg figure for a block with hidden stacks.
  assert.equal(r.block.total_eggs, null);
});

// ---- Phase 1b (Plan 5 R6, FR13; the field report of 20 Nov 2026): a stepped column (a stack behind showing above a front
// stack) is never counted, never "read the same in two photos" and never sets H. Cases in rule_cases.mjs.
const at = (r, x, y) => r.block.cells.find(c => c.x === x && c.y === y);
// On Worker 0.7.3 the 0.7.1 edge-step retake (faceColumns, EDGE_STEP 0.15) runs first and already refuses the steeper
// steps (FR13 front 0.87 and 0.90, FR13-corner 0.87 to 0.93; measured 4 Dec 2026, noise-free [S]); the Phase 1b check
// then never sees them. Its own path is pinned on scales that pass the edge step (corner 0.95, front 0.93). The cases the
// edge step catches must stay withheld the same way: no total, the corner not verified, not in the basis of H.
test('Phase 1b on 0.7.3: the steps the 0.7.1 edge step refuses first stay withheld, never verified, never H', () => {
  for (const [sweep, scale, x] of [['FR13-corner', '0.90', 0], ['FR13', '0.90', 1]]) {
    const { r, s } = runs.find(v => v.c.sweep === sweep && v.c.id.endsWith(scale));
    assert.deepEqual([s.status, s.total, s.withheld_reason, s.rescan_view], ['conflict', null, 'conflict', 'straight'], sweep);
    const cell = at(r, x, 0);
    // The 0.7.1 retake keeps its wording; the stepped hint is added when a reading shows a step (FR13-corner 0.90 does).
    assert.deepEqual([cell.status, cell.verified ?? false], ['rescan', false], sweep);
    assert.match(r.rescan.reason, /^STRAIGHT: this column shows two stacks/, sweep);
    assert.ok(!r.block.rule.basis.some(b => b.x === x && b.y === 0), sweep);
    assert.deepEqual([r.block.rule.provisional ?? null, r.block.inventory.provisional], [null, null], sweep);
  }
});
// 4 Dec review [S]: the front-right corner (4,0) is a partial of 12 with the full stack behind showing above it. The
// STRAIGHT photo is taken square on to that corner (a clean width step, no edge step); the RIGHT photo of the same corner
// gets the 0.7.1 edge-step retake. The retake answers first (cell rescan), and before this fix the provisional
// front_row_counted carried the mixed STRAIGHT reading: 99 for a front row of 20+20+20+19+12 = 91 (0.7.3 gives 99 too).
test('Phase 1b: a stepped STRAIGHT corner whose side photo has a retake reason gives no front-row figure', () => {
  const FRONT = [20, 20, 20, 19, 12], LEFT = [20, 20, 20], RIGHT = [12, 20, 20];
  const straight = scale => {
    const f = S(FRONT.map((h, i) => i === 4 ? 0 : h));
    f.image.width = 1000;
    const at = (j, s) => ({ class: 'egg_tray', confidence: 0.9, x: 500, y: 480 + (380 - 40 * j) * s, width: 100 * s, height: 36 * s });
    const near = Array.from({ length: 12 }, (_, j) => at(j, 1));
    const top = near[near.length - 1];
    f.detections.push(...near, ...Array.from({ length: 20 }, (_, j) => at(j, scale)).filter(b => b.y + b.height / 2 < top.y - top.height / 2));
    return f;
  };
  const views = scale => ({ straight: straight(scale), left: S([...LEFT].reverse(), { shift: 1 }), right: mixedFace(RIGHT, 0, { partial: 12, scale }, 2) });
  const run = (scale, extras) => replayViews(w, views(scale), CAMERA, capturesFor('captured_still', CAMERA), extras);
  for (const scale of [0.8, 0.85, 0.9]) {
    // No declared size: withheld for the depth, and no front-row figure (0.7.3: 99 at 0.85 and 0.90).
    const open = run(scale, {});
    assert.deepEqual([open.block.status, open.block.total_trays, open.block.inventory.provisional?.front_row_counted ?? null],
      ['needs_view', null, null], `scale ${scale}`);
    // Declared 5 x 3: the corner is marked stepped whichever check answered first. At 0.90 the RIGHT edge step is not
    // seen and 0.7.3 released 299 for 283; the stepped corner withholds it.
    const decl = run(scale, declared(5, 3, { interior: 'unknown' }));
    const corner = at(decl, 4, 0);
    assert.deepEqual([decl.block.total_trays, corner.status, corner.stepped_columns.map(h => h.face)],
      [null, scale === 0.9 ? 'conflict' : 'rescan', ['straight', 'right']], `scale ${scale}`);
  }
});
test('Phase 1b: FR13-corner withholds; the corner both photos read alike is not verified, not a two-photo stack, not H', () => {
  // 0.95, not 0.90 as on 0.7.0: on 0.7.3 the 0.7.1 edge step refuses 0.90 before this check (test above).
  const { r, s } = runs.find(x => x.c.sweep === 'FR13-corner' && x.c.id.endsWith('0.95'));
  assert.deepEqual([s.status, s.total, s.withheld_reason, s.rescan_view], ['conflict', null, 'conflict', 'straight']);
  const corner = at(r, 0, 0);
  assert.deepEqual([corner.status, corner.layers, corner.verified ?? false], ['conflict', null, false]);
  assert.deepEqual(corner.stepped_columns.map(h => [h.face, h.read_layers, h.upper_boxes, h.lower_layers]), [['straight', 20, 12, 8], ['left', 20, 12, 8]]);
  assert.match(r.rescan.reason, /^STRAIGHT: the top 12 boxes of the stack at \(0, 0\) are narrower than the ones below/);
  assert.ok(!r.block.rule.basis.some(b => b.x === 0 && b.y === 0));
  // No provisional figure: it would carry the +12 of the mixed reading.
  assert.deepEqual([r.block.rule.provisional ?? null, r.block.inventory.provisional], [null, null]);
  // Not "read the same in two photos": only the front-right corner (4,0) is a two-photo stack, as 12 trays.
  assert.deepEqual([r.block.cells.filter(c => c.verified).map(c => [c.x, c.y]), r.block.visible_verified_trays], [[[4, 0]], 12]);
  // Without a declared size (the 20 Nov field scans typed none) the depth is withheld first; no front-row figure is given
  // (0.7.0 printed front_row_counted 91 for a front row of 79).
  const undeclared = runRuleCase(w, { ...runs.find(x => x.c.sweep === 'FR13-corner' && x.c.id.endsWith('0.95')).c, extras: {} });
  assert.deepEqual([undeclared.block.inventory.withheld_reason, undeclared.block.inventory.provisional.front_row_counted,
    undeclared.block.inventory.provisional.if_depth], ['depth_unproven', null, null]);
});

// The step detail rides beside each SpanColumn in a WeakMap (replay_benchmark.test.mjs pins the stack_columns keys). A
// column copied after spanColumns loses it; the doubt string survives, and faceColumns must still treat it as a step.
test('Phase 1b backstop: columns copied after spanColumns (JSON round trip) still withhold FR13', () => {
  // 0.93, not 0.90 as on 0.7.0: on 0.7.3 the 0.7.1 edge step refuses 0.90 before this check.
  const { c } = runs.find(x => x.c.sweep === 'FR13' && x.c.id.endsWith('0.93'));
  const run = copy => {
    const results = Object.fromEntries(['left', 'right', 'straight'].map(v => [v, { count: c.views[v].detections.length, confidence: 0,
      detections: c.views[v].detections, image: c.views[v].image ?? null }]));
    const cols = Object.fromEntries(Object.entries(results).map(([v, res]) => [v, w.spanColumns(res.detections, res.image)]));
    return w.modelDiagnostics('replay', results, {}, { MODEL_ID: 'replay', EGGS_PER_TRAY: '30' }, 0,
      copy ? JSON.parse(JSON.stringify(cols)) : cols, undefined, c.headings, capturesFor('captured_still', c.headings), c.extras);
  };
  const copied = run(true), kept = run(false);
  assert.deepEqual([copied.block.total_trays, copied.block.status], [null, 'conflict']);
  assert.match(copied.rescan.reason, /^STRAIGHT: the top boxes of the stack at \(1, 0\) are narrower than the ones below/);
  assert.deepEqual([kept.block.total_trays, kept.block.status], [null, 'conflict']);
  assert.match(kept.rescan.reason, /^STRAIGHT: the top 12 boxes of the stack at \(1, 0\) are narrower/);
});

// Box noise: the noise-free sweeps above do not show what real box widths allow (sd of log width about 0.04 on real
// columns). A todo per family and scale where a noisy run still releases a wrong total (measured 3 Dec 2026 on 0.7.0 +
// Phase 1b: every family at 0.90 and above; front x=1 also at 0.85 and 0.87, 1 of 20 seeds each, released 291). On 0.7.3
// + Phase 1b (4 Dec) FR13 0.85 and FR13-corner 0.90 release no wrong total in these 20 seeds, the 0.7.1 edge step catching
// them; they stay todo, as the residual is noise-dependent.
const NOISE_SEEDS = Array.from({ length: 20 }, (_, k) => 1000 * k + 17);
for (const sweep of ['FR13', 'FR13-side', 'FR13-corner']) for (const { c } of runs.filter(x => x.c.sweep === sweep)) {
  const scale = Number(c.id.match(/scale ([0-9.]+)/)[1]);
  const missed = scale >= 0.9 || (sweep === 'FR13' && scale >= 0.85);
  test(`FR13 noise sd 0.04, 20 seeds: ${sweep} ${scale.toFixed(2)} releases no wrong total`,
    missed ? { todo: 'Phase 1b: with box noise a shallow step is often missed' } : {}, () => {
      const wrong = NOISE_SEEDS.filter(seed => { const t = runRuleCase(w, { ...c, views: noisyViews(c.views, 0.04, seed) }).block.total_trays;
        return t !== null && t !== c.truth; });
      assert.deepEqual(wrong, []);
    });
}

test('Phase 1b coverage: with box noise the guard withholds at most 1 of 20 runs of FR01, FR06 and FR21', () => {
  for (const id of ['FR01', 'FR06', 'FR21']) {
    const { c } = get(id);
    const byGuard = NOISE_SEEDS.filter(seed => runRuleCase(w, { ...c, views: noisyViews(c.views, 0.04, seed) }).block.conflicts
      .some(k => /are narrower than the ones below/.test(String(k.reason))));
    assert.ok(byGuard.length <= 1, `${id}: ${byGuard.length}`);
  }
});
