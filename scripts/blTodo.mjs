// The items still waiting for a Blender model (round 38): every registered item id with no tools/blender/item_<id>.py,
// grouped by the item file that defines it and by its category.  node scripts/blTodo.mjs [--done] [--flat]
// (loads the item modules through Vite's SSR loader, so the list is the game's own registry)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = new Set(fs.readdirSync(path.join(ROOT, 'tools/blender')).filter((f) => /^item_\w+\.py$/.test(f)).map((f) => f.slice(5, -3)));
const vite = await createServer({ root: ROOT, logLevel: 'silent', server: { middlewareMode: true, hmr: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
const files = fs.readdirSync(path.join(ROOT, 'src/content/items')).filter((f) => f.endsWith('.ts') && !f.startsWith('_')).sort();
const item = await vite.ssrLoadModule('/src/items/item.ts');
const fileOf = new Map();
for (const f of files) {
  const before = new Set(item.allItemDefs().map((d) => d.key));
  try { await vite.ssrLoadModule('/src/content/items/' + f); } catch (e) { console.error('load', f, String(e).slice(0, 160)); }
  for (const d of item.allItemDefs()) if (!before.has(d.key)) fileOf.set(d.key, f.slice(0, -3));
}
await vite.close();
// a file that imports another registers its items first: the file that names the key wins
const text = Object.fromEntries(files.map((f) => [f.slice(0, -3), fs.readFileSync(path.join(ROOT, 'src/content/items', f), 'utf8')]));
for (const k of fileOf.keys()) { const f = Object.keys(text).find((n) => text[n].includes(`key: '${k}'`)); if (f) fileOf.set(k, f); }
const showDone = process.argv.includes('--done'), flat = process.argv.includes('--flat');
const defs = item.allItemDefs().filter((d) => fileOf.has(d.key) && built.has(d.key) === showDone);
if (flat) { console.log(defs.map((d) => d.key).join(' ')); process.exit(0); }
const by = new Map();
for (const d of defs) { const k = fileOf.get(d.key); if (!by.has(k)) by.set(k, new Map()); const c = by.get(k); if (!c.has(d.cat)) c.set(d.cat, []); c.get(d.cat).push(d.key); }
for (const [f, cats] of by) { console.log(`${f}:`); for (const [c, ks] of cats) console.log(`  ${c} (${ks.length}): ${ks.join(' ')}`); }
console.log(`${showDone ? 'built' : 'to build'}: ${defs.length}  (built ${built.size} of ${fileOf.size})`);
process.exit(0);
