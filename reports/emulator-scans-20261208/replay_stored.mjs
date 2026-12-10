// Replay the five stored staging answers of 8 Dec 2026 offline: the saved detections go through the Worker's own
// post-inference path (modelDiagnostics), as gallery uploads with the stored declaration, and the block is compared
// with what staging returned. No network, no inference.
//   node reports/emulator-scans-20261208/replay_stored.mjs [path/to/dist/index.js]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { capturesFor, replayViews, VIEWS } from '../../cloudflare-worker/test/replay_benchmark.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const dist = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(HERE, '../../cloudflare-worker/dist/index.js');
const worker = await import(pathToFileURL(dist).href);
const reasons = b => b.conflicts.map(c => c.reason).sort();
for (const f of fs.readdirSync(path.join(HERE, 'raw')).filter(f => f.endsWith('.json')).sort()) {
  const { result } = JSON.parse(fs.readFileSync(path.join(HERE, 'raw', f), 'utf8'));
  const views = Object.fromEntries(VIEWS.map(v => [v, { detections: result.views[v].detections, image: result.views[v].image }]));
  const decl = result.block.declaration?.x ? { declaration: result.block.declaration } : {};
  const b = replayViews(worker, views, {}, capturesFor('uploaded_photo'), decl).block;
  const s = result.block;
  const same = b.status === s.status && b.width === s.width && b.depth === s.depth && b.total_trays === s.total_trays
    && JSON.stringify(reasons(b)) === JSON.stringify(reasons(s));
  console.log(`${f}: staging ${s.status} ${s.width}x${s.depth} total ${s.total_trays} | replay ${b.status} ${b.width}x${b.depth} total ${b.total_trays} | ${same ? 'SAME' : 'DIFFERS'}`);
  if (!same) {
    const only = (a, c) => reasons(a).filter(r => !reasons(c).includes(r));
    for (const r of only(b, s)) console.log('   replay only :', r.slice(0, 160));
    for (const r of only(s, b)) console.log('   staging only:', r.slice(0, 160));
  }
}
