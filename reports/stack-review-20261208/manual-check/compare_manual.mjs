// The independent check of reports/stack-review-20261208: the 8 Dec reviewed counts [V] against every earlier count
// of the same photos made by others, and against human tallies from index.html (manual-check/results/*.json).
// Offline; reads only repository files. Run from the repository root after run_abc.mjs --json:
//
//   node reports/stack-review-20261208/manual-check/compare_manual.mjs
//
// Human tallies are visual counts of the photos by a person: tier [V-human], still not a physical count of the block.
// They are independent of every AI reading here, which none of them can see (the page holds no count).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const REPO = path.resolve(ROOT, '..', '..');
const readJson = p => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^﻿/, ''));
const STACKS = { 'img-30': ['S3', 'S4', 'S5', 'S6'], 'img-36': ['S4', 'S3', 'S5', 'S6', 'S7', 'S8', 'S9', 'S10', 'S11'] };

// ---- Earlier independent readings, read from their own files. Index maps are fixed by hand from each file's stack
// descriptions and x positions (left to right); a reading of a stack's FULL height (not its visible part) is marked.
const prior = {};
const put = (photo, stack, source, value, kind = 'visible') => ((prior[`${photo}:${stack}`] ??= [])).push({ source, value, kind });
{
  const d = readJson(path.join(REPO, 'reports/mutaa-manual-vs-backend-20261031/manual-consensus.json'));
  const face = photo => d.flatMap(e => e.consensus?.per_face ?? []).find(f => f.photo === `${photo}.jpeg` && f.stacks.length);
  const map = { 'img-30': { 1: 'S3', 2: 'S4', 3: 'S5', 4: 'S6' },
    'img-36': { 1: 'S4', 2: ['S3', 'full'], 3: 'S5', 4: 'S6', 5: 'S7', 6: 'S8', 7: 'S9', 8: 'S10', 9: ['S11', 'full'] } };
  for (const photo of Object.keys(map)) for (const s of face(photo).stacks) {
    const m = map[photo][s.index]; const [stack, kind] = Array.isArray(m) ? m : [m, 'visible'];
    put(photo, stack, '31 Oct consensus (3 AI counters)', s.filled, kind);
  }
}
{
  const m = readJson(path.join(REPO, 'reports/mutaa-validation-0.5.0-20261101/manual-blind.json'));
  const photo = id => m.photos.find(p => p.photo_id === `L:${id}`);
  const map = {
    'img-30': { counter_1: ['S3', 'S4', 'S5', 'S6'] },
    'img-36': { counter_1: [null, 'S4', 'S3', 'S5', 'S6', 'S7', 'S8', 'S9', 'S10'], counter_2: [null, 'S4', 'S5', 'S6', 'S7', 'S8', 'S9', 'S11', 'S10'] },
  };
  for (const [id, counters] of Object.entries(map)) for (const [c, order] of Object.entries(counters)) {
    const src = photo(id)[c];
    const label = `1 Nov ${c.replace('_', ' ')} (${photo(id)[`${c}_source`]})`;
    // Counter 1's img-36 back stack (S3) lists its 9 visible rows one by one: a visible-part count, though marked not
    // fully countable. Counter 2's S11 says "an estimate, not a direct count" and stays an estimate.
    src.stacks.forEach((s, i) => { if (order[i]) put(id, order[i], label, s.filled_trays,
      s.fully_countable || (id === 'img-36' && c === 'counter_1' && order[i] === 'S3') ? 'visible' : 'estimate'); });
  }
}

// ---- This session's review [V] and the runs.
const review = Object.fromEntries(['img-30', 'img-36'].map(p => [p, readJson(path.join(ROOT, 'review', `${p}.reviewed.json`))]));
const reviewed = (photo, stack) => review[photo].stacks.find(s => s.id === stack);
const runs = readJson(path.join(ROOT, 'run_abc.json'));

// ---- Human tallies.
// --results <dir>: another folder of exports (the self-test uses selftest/, which holds made-up tallies).
const ri = process.argv.indexOf('--results');
const resultsDir = ri > 0 ? path.resolve(process.argv[ri + 1]) : path.join(HERE, 'results');
const loaded = [];
if (fs.existsSync(resultsDir)) for (const f of fs.readdirSync(resultsDir).filter(f => f.endsWith('.json')).sort()) {
  const h = readJson(path.join(resultsDir, f));
  if (h.tool !== 'stack-tally-2') { console.log(`skip ${f}: not a stack-tally-2 export (rebuild index.html and count again)`); continue; }
  for (const p of h.photos) {
    const sha = crypto.createHash('sha256').update(fs.readFileSync(path.join(HERE, 'photos', `${p.photo}.jpg`))).digest('hex');
    if (sha !== p.sha256_photo) throw Error(`${f}: counted on a different ${p.photo} image than manual-check/photos/${p.photo}.jpg`);
  }
  loaded.push({ file: f, counter: h.counter.trim(), session: h.session, exported: h.exported, stacks: h.stacks });
}
// One export per counter: the latest. Two names with one session, or with identical clicks, are not independent.
const byName = new Map();
for (const h of loaded) { const k = h.counter.toLowerCase(); if (!byName.has(k) || byName.get(k).exported < h.exported) byName.set(k, h); }
const humans = [...byName.values()];
for (const h of loaded.filter(h => !humans.includes(h))) console.log(`note: ${h.file} replaced by a later export of ${h.counter}`);
const marksKey = h => JSON.stringify(h.stacks.map(s => s.marks));
for (let i = 0; i < humans.length; i++) for (let j = i + 1; j < humans.length; j++) {
  const [a, b] = [humans[i], humans[j]];
  if (a.session === b.session || marksKey(a) === marksKey(b))
    throw Error(`${a.file} and ${b.file} are one counting session or identical clicks under two names: not independent`);
}

// The other_tray answer: 'clicked' = one tray of another kind is among the clicks (S9's green tray, for example); the
// main-kind count is then one less. 'several' leaves the main-kind count unknown.
const mainCount = s => s.layers === null ? null : s.other_tray === 'several' ? null : s.layers - (s.other_tray === 'clicked' ? 1 : 0);
// Parity: cross-stacked trays alternate two row widths, so the top and bottom trays of the main kind are alike exactly
// when the main-kind count is odd. The page asks for the top tray of the main colour, below any other tray.
function parity(s) {
  const n = mainCount(s);
  if (!['5', '6'].includes(s.top_row) || !['5', '6'].includes(s.bottom_row) || n === null || n === 0) return 'not checkable';
  return (s.top_row === s.bottom_row) === (n % 2 === 1) ? 'consistent' : 'INCONSISTENT';
}
const usable = s => s && s.layers !== null && s.layers > 0 && s.marks?.length === s.layers
  && ['high', 'medium'].includes(s.confidence) && parity(s) !== 'INCONSISTENT';

// Human reference per stack: the usable counts of every counter. Equal -> that value (all trays clicked, any kind);
// any two differ -> disputed. Counts left out (unsure, parity inconsistent, no clicks) are listed, never hidden.
function humanRef(photo, stack) {
  const all = humans.map(h => ({ h, s: h.stacks.find(s => s.photo === photo && s.stack === stack) })).filter(x => x.s);
  const ok = all.filter(x => usable(x.s)), left = all.filter(x => !usable(x.s));
  const dropped = left.map(x => `${x.h.counter} ${x.s.layers ?? 'cannot'} (${x.s.confidence ?? 'no answer'}, parity ${parity(x.s)})`);
  if (!ok.length) return { value: null, main: null, n: 0, dropped, why: humans.length ? 'no usable human count' : 'no human tally yet' };
  // The main-kind count is compared first; whether a tray of another kind is there is a separate answer, so two
  // counters who agree on the main trays but not on an odd tray on top agree on `main` and leave `value` open.
  const mains = [...new Set(ok.map(x => mainCount(x.s)))];
  const list = ok.map(x => `${x.h.counter} ${x.s.layers}${x.s.other_tray === 'clicked' ? ' incl. 1 other' : ''}`).join(' vs ');
  if (mains.length > 1 || mains[0] === null) return { value: null, main: null, n: ok.length, dropped, why: `humans disagree (${list})` };
  const others = [...new Set(ok.map(x => x.s.other_tray === 'clicked'))];
  if (others.length > 1) return { value: null, main: mains[0], n: ok.length, dropped,
    why: `agree on ${mains[0]} of the main kind, not on a tray of another kind (${list})` };
  return { value: mains[0] + (others[0] ? 1 : 0), main: mains[0], n: ok.length, dropped,
    why: ok.length > 1 ? `${ok.length} counters agree` : 'one counter only' };
}

console.log('# 1. Every count of each stack (visible tray layers; [V] AI or human visual, never physical)\n');
for (const photo of Object.keys(STACKS)) {
  console.log(`## ${photo}`);
  for (const stack of STACKS[photo]) {
    const r = reviewed(photo, stack);
    const others = (prior[`${photo}:${stack}`] ?? []).map(p => `${p.source}: ${p.value}${p.kind === 'visible' ? '' : ` (${p.kind})`}`);
    const hum = humans.map(h => { const s = h.stacks.find(x => x.photo === photo && x.stack === stack);
      return s ? `human ${h.counter}: ${s.layers ?? 'cannot count'} [${s.confidence ?? '-'}; parity ${parity(s)}; top ${s.top ?? '-'}, bottom ${s.bottom ?? '-'}; other tray ${s.other_tray ?? '-'}]` : null; }).filter(Boolean);
    console.log(`- ${stack}: this review ${r.visible_layers ?? `>=${r.visible_layers_min}`} | ${others.join(' | ') || 'no earlier count'}${hum.length ? ' | ' + hum.join(' | ') : ''}`);
  }
  console.log('');
}

console.log('# 2. Agreement of this review with the earlier counts (stacks where the earlier count is of the visible part)\n');
for (const src of [...new Set(Object.values(prior).flat().map(p => p.source))]) {
  const rows = Object.entries(prior).flatMap(([k, ps]) => ps.filter(p => p.source === src && p.kind === 'visible').map(p => {
    const [photo, stack] = k.split(':'); return { photo, stack, value: p.value, mine: reviewed(photo, stack).visible_layers }; }));
  const same = rows.filter(r => r.value === r.mine), diff = rows.filter(r => r.value !== r.mine);
  console.log(`- ${src}: ${same.length} of ${rows.length} equal${diff.length ? '; differ: ' + diff.map(r => `${r.photo} ${r.stack} ${r.value} vs ${r.mine}`).join(', ') : ''}`);
}

console.log('\n# 3. Human tallies\n');
if (!humans.length) {
  console.log('None yet. Open reports/stack-review-20261208/manual-check/index.html, count, export, and put the file in');
  console.log('reports/stack-review-20261208/manual-check/results/. Then run this script again.');
  process.exit(0);
}
for (const h of humans) console.log(`- ${h.counter} (${h.file}): ${h.stacks.filter(s => s.confidence).length} of ${h.stacks.length} stacks answered; parity inconsistent on ${h.stacks.filter(s => parity(s) === 'INCONSISTENT').map(s => s.photo + ' ' + s.stack).join(', ') || 'none'}`);

console.log('\n# 4. This review and runs A to C, scored against the human reference\n');
const verdict = [];
for (const set of runs.filter(r => r.set)) {
  const tally = { review: [0, 0], A: [0, 0], Asep: [0, 0], B: [0, 0], C: [0, 0] };
  const lines = [];
  for (const row of set.rows.filter(r => r.role === 'target')) {
    const ref = humanRef(set.photo, row.stack);
    if (ref.value === null) { lines.push(`  ${row.stack}: not scored (${ref.why})`); continue; }
    const cells = Object.fromEntries(Object.keys(tally).map(k => {
      const v = k === 'review' ? row.ref : row[k];
      if (v !== null && v !== undefined) tally[k][v === ref.value ? 0 : 1]++;
      return [k, v];
    }));
    lines.push(`  ${row.stack}: human ${ref.value} (${ref.why}) | review ${cells.review} | A ${cells.A ?? '-'} | A+sep ${cells.Asep ?? '-'} | B ${cells.B ?? '-'} | C ${cells.C ?? '-'}`
      + (ref.dropped.length ? ` | left out: ${ref.dropped.join('; ')}` : ''));
  }
  console.log(`## ${set.set}\n${lines.join('\n')}`);
  console.log('  right / wrong (a reading of "-" is neither):', JSON.stringify(Object.fromEntries(Object.entries(tally).map(([k, [r, w]]) => [k, `${r}/${w}`]))));
}

// The report's claims, each with the stacks it rests on. HOLDS / FAILS needs two or more counters agreeing on every
// stack a claim uses; with one counter it says SUPPORTED / CONTRADICTED (one counter).
console.log('\n# 5. The report\'s claims\n');
const h = (p, s) => humanRef(p, s).value;
const hMain = (p, s) => humanRef(p, s).main;
const claim = (text, need, holds, mainOnly = []) => {
  const refs = need.map(([p, s]) => ({ p, s, r: humanRef(p, s) }));
  const missing = refs.filter(x => (mainOnly.includes(x.s) ? x.r.main : x.r.value) === null);
  const weakest = Math.min(...refs.map(x => x.r.n));
  const dropped = refs.flatMap(x => x.r.dropped.map(d => `${x.p} ${x.s}: ${d}`));
  const word = missing.length ? 'UNDECIDED' : holds() ? (weakest >= 2 ? 'HOLDS' : 'SUPPORTED (one counter)') : (weakest >= 2 ? 'FAILS' : 'CONTRADICTED (one counter)');
  console.log(`- ${word}: ${text} [${refs.map(x => `${x.p} ${x.s} ${(mainOnly.includes(x.s) ? x.r.main : x.r.value) ?? '?'}${mainOnly.includes(x.s) ? ' main kind' : ''} (${x.r.why})`).join('; ')}]`
    + (missing.length ? ` (no human reference for ${missing.map(x => `${x.p} ${x.s}`).join(', ')})` : '')
    + (dropped.length ? ` left out: ${dropped.join('; ')}` : ''));
};
claim('img-30 S4: A (batch-10) reads 19 because the top tray has no box of its own; the stack shows 20', [['img-30', 'S4']], () => h('img-30', 'S4') === 20);
claim('img-30 S6: the frame-cut bottom tray is real, so the counter\'s 19 (A, B and C) is one short', [['img-30', 'S6']], () => h('img-30', 'S6') === 20);
claim('img-36 S4: the short front-left stack shows 10, so A\'s 16 / 17 merged column is wrong', [['img-36', 'S4']], () => h('img-36', 'S4') === 10);
claim('img-36 S3: the back stack above it shows 10 trays (visible part)', [['img-36', 'S3']], () => h('img-36', 'S3') === 10);
claim('img-36 S7: the bottom tray has no box, so A\'s 18 is one short of 19', [['img-36', 'S7']], () => h('img-36', 'S7') === 19);
claim('img-36 S9: 20 orange trays, with one tray of another kind on top as well (21 in all)', [['img-36', 'S9']],
  () => h('img-36', 'S9') === 21 && hMain('img-36', 'S9') === 20);
claim('img-36 S10: the set-back short stack shows 5', [['img-36', 'S10']], () => h('img-36', 'S10') === 5);
// The separator read S9 as 20 (orange only), so its 108 is compared with the main-kind count of S9: whether the green
// tray counts is open question 1 and must not decide this claim.
const front = ['S4', 'S5', 'S6', 'S7', 'S8', 'S9'];
const sepRow = runs.find(r => r.set === 'img-36').rows;
claim('img-36: the separator\'s accepted 108 is wrong at some front stack, S9 taken without any tray of another kind',
  front.map(s => ['img-36', s]), () => front.some(s => (s === 'S9' ? hMain('img-36', s) : h('img-36', s)) !== sepRow.find(r => r.stack === s).Asep),
  ['S9']);
claim('img-36 S9: 20 trays of the main kind (the separator and A read 20)', [['img-36', 'S9']], () => hMain('img-36', 'S9') === 20, ['S9']);
claim('img-36: S5, S6 and S8 show 20 each (the 1 Nov counter 1 read 19)', [['img-36', 'S5'], ['img-36', 'S6'], ['img-36', 'S8']],
  () => ['S5', 'S6', 'S8'].every(s => h('img-36', s) === 20));
