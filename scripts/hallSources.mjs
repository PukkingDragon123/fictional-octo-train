// THE HALL'S SOURCES: downloads the CC0 textures and models (Poly Haven) the control hall is built from (data only, never run).
//   node scripts/hallSources.mjs <dir>      -> <dir>/tex/<id>/{diff,nor,rough,ao}.jpg, <dir>/src/<id>/<id>.gltf + info.json
import fs from 'node:fs';
import path from 'node:path';
import { HALL_MODELS, HALL_TEX } from './hall.list.mjs';
const DL = path.resolve(process.argv[2] || '/tmp/limbo-hall-src');
const get = async (u, j) => { for (let i = 0; ; i++) try { const r = await fetch(u, { headers: { 'User-Agent': 'asset-build/1.0' } }); if (!r.ok) throw new Error(r.status + ' ' + u); return j ? await r.json() : Buffer.from(await r.arrayBuffer()); } catch (e) { if (i > 3) throw e; await new Promise((q) => setTimeout(q, 800 * (i + 1))); } };
const put = (f, b) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, b); };
const info = async (n, dir) => { const m = await get('https://api.polyhaven.com/info/' + n, true); put(path.join(dir, 'info.json'), JSON.stringify({ name: m.name, authors: Object.keys(m.authors ?? {}), dim: m.dimensions })); };
async function tex(n) {
  const dir = path.join(DL, 'tex', n), done = path.join(dir, '.done'); if (fs.existsSync(done)) return;
  const f = await get('https://api.polyhaven.com/files/' + n, true), pick = (k) => f[k]?.['1k']?.jpg?.url ?? f[k]?.['1k']?.png?.url;
  for (const [k, u] of [['diff', pick('Diffuse')], ['nor', pick('nor_gl')], ['rough', pick('Rough')], ['ao', pick('AO')]]) if (u) put(path.join(dir, k + '.jpg'), await get(u));
  await info(n, dir); fs.writeFileSync(done, '1');
}
async function model(n) {
  const dir = path.join(DL, 'src', n), done = path.join(dir, '.done'); if (fs.existsSync(done)) return;
  const f = await get('https://api.polyhaven.com/files/' + n, true), g = (f.gltf['1k'] ?? Object.values(f.gltf)[0]).gltf;
  for (const [p, q] of Object.entries({ [n + '.gltf']: g, ...g.include })) { const to = path.resolve(dir, p); if (!to.startsWith(dir + path.sep)) throw new Error('bad path ' + p); put(to, await get(q.url)); }
  await info(n, dir); fs.writeFileSync(done, '1');
}
const q = [...HALL_TEX.map((n) => [tex, n]), ...[...new Set(Object.values(HALL_MODELS).map((v) => v[0]))].map((n) => [model, n])]; let bad = 0;
await Promise.all([...Array(6)].map(async () => { while (q.length) { const [f, n] = q.shift(); try { await f(n); } catch (e) { bad++; console.log('FAIL', n, e.message); } } })); console.log('sources done', bad ? bad + ' failed' : ''); process.exit(bad ? 1 : 0);
