import assert from 'node:assert/strict';
import test from 'node:test';
import * as w from '../dist/index.js';
import { REGISTRY, VIEWS, adversarialCases, loadJson, responseViews, runBenchmark } from './replay_benchmark.mjs';

// Offline replay of every saved detection set in benchmarks/registry-20261101 (scripts/replay_benchmark.mjs writes
// the full report). All figures are development figures: only img-47 and img-49 are untouched by tuning.
const run = runBenchmark(w);
const registry = loadJson(REGISTRY);

test('every registry input exists and every face and trio is replayed', () => {
  assert.equal(run.faces.length, registry.faces.length);
  assert.equal(run.trios.length, registry.trios.length);
  for (const t of registry.trios) assert.ok(VIEWS.every(v => responseViews(loadJson(t.response))[v]?.detections), t.id);
});

test('per-face verdicts equal the Python evaluation of the 0.4.11 logic on all 52 labelled photos', () => {
  const labelled = run.faces.filter(f => f.python_0411);
  assert.equal(labelled.length, 52);
  const mismatches = labelled.filter(f => f.python_0411.outcome !== f.outcome || f.python_0411.predicted_total !== f.total);
  assert.deepEqual(mismatches.map(f => f.id), []);
});

// Worker 0.7.1 (recovered 3 Dec 2026 from staging version 81f2f007; its own tests were lost) adds two photo refusals.
// On the saved MUTAA photos they change exactly three capture verdicts, pinned here; the metrics stay the 0.4.12 ones.
// M16-FAR straight was accepted and is now refused; the two left photos were already refused and gain a reason.
const TALL_TOPS = 'tall boxes on the tops of the stacks (camera above the block, or cover trays on top); hold the phone level at mid-height';
const WEAK_PHOTO = 'the trays are hard to make out in this photo (dark trays, poor light or too far away); retake closer in good light, or count this block by hand';
const CAPTURE_071 = {
  'mutaa:M16-FAR straight': saved => ({accepted: false, reasons: [TALL_TOPS]}),
  'mutaa:L-115 left': saved => ({accepted: false, reasons: [...saved.reasons, WEAK_PHOTO]}),
  'mutaa:M16-NEAR left': saved => ({accepted: false, reasons: [...saved.reasons, WEAK_PHOTO]}),
};

test('replaying the saved MUTAA responses reproduces their 0.4.12 stack columns and capture verdicts', () => {
  const changed = [];
  for (const t of registry.trios.filter(t => t.id.startsWith('mutaa:'))) {
    const saved = loadJson(t.response);
    const replay = w.modelDiagnostics('replay', Object.fromEntries(VIEWS.map(v => [v, {count: 0, confidence: 0,
      detections: saved.views[v].detections, image: saved.views[v].image}])), {}, {EGGS_PER_TRAY: '30'}, 0);
    for (const v of VIEWS) {
      // 0.4.14 adds doubts per column; 0.7.1 adds four per-column measures (box_levels, top_box_scale,
      // walk_filled_beside_tall, weak_levels). Every 0.4.12 field must be unchanged.
      assert.deepEqual(replay.views[v].stack_columns.map(({doubts, box_levels, top_box_scale, walk_filled_beside_tall, weak_levels, ...c}) => c),
        saved.views[v].stack_columns, `${t.id} ${v}`);
      const was = saved.block.capture[v];
      const expected = CAPTURE_071[`${t.id} ${v}`];
      if (expected) changed.push(`${t.id} ${v}`);
      assert.deepEqual(replay.block.capture[v], expected ? {...was, ...expected(was)} : was, `${t.id} ${v}`);
    }
  }
  assert.deepEqual(changed.sort(), Object.keys(CAPTURE_071).sort());
});

test('accepted labelled faces: no wrong count beyond the known img-30 (78 for 80)', () => {
  assert.deepEqual(run.summary.labelled_clusters.accepted_wrong, ['img-30 78/80']);
});

test('no saved three-view scan releases a wrong total, and none releases a wrong exact', () => {
  assert.deepEqual(run.summary.trios.wrong_releases, []);
  assert.deepEqual(run.summary.trios.wrong_exact, []);
});

// Cases with fixed_by set fail today by design; they report as TODO until the named plan phase lands.
for (const c of adversarialCases(registry)) {
  const result = run.adversarial.find(a => a.id === c.id);
  test(`adversarial ${c.id}`, c.fixed_by ? {todo: `plan phase ${c.fixed_by}`} : {}, () => {
    assert.ok(result.pass, `${c.check}: got ${result.status} ${result.total}, truth ${c.truth}`);
  });
  if (c.stretch) test(`adversarial ${c.id}, stretch: ${c.stretch.check}`, c.stretch.fixed_by ? {todo: `plan phase ${c.stretch.fixed_by}`} : {}, () => {
    assert.ok(result.stretch.pass, `got ${result.status} ${result.total}, truth ${c.truth}`);
  });
}

test('the duplicate-capture score separates re-encodes of one photo from different captures (saved detections)', () => {
  const face = id => {
    const f = registry.faces.find(x => x.id === id);
    const v = responseViews(loadJson(f.detections.file))[f.detections.view];
    return {detections: v.detections, image: v.image ?? f.image};
  };
  for (const f of registry.faces.filter(x => x.same_photo_as)) {
    assert.ok(w.boxOverlapScore(face(f.id), face(f.same_photo_as)) >= 0.94, f.id);
  }
  // Different captures of one block (L-100: img-19, img-21, img-24; G03: img-30 and img-31) stay separate.
  for (const [a, b] of [['img-19', 'img-21'], ['img-19', 'img-24'], ['img-21', 'img-24'], ['img-30', 'img-31']]) {
    assert.ok(w.boxOverlapScore(face(a), face(b)) < 0.6, `${a} ${b}`);
  }
  const l100 = Object.fromEntries(VIEWS.map(v => [v, face({straight: 'img-19', left: 'img-21', right: 'img-24'}[v])]));
  assert.deepEqual(w.duplicateViews(l100), {});
  assert.deepEqual(w.duplicateViews({straight: face('img-30'), left: face('mutaa:L-80:straight'), right: face('img-31')}), {left: 'straight'});
});
