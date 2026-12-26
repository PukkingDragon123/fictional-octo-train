// THE HALL (the main menu's room, src/ui/menus/hall): builds public/models/hall from tools/blender/hall.
//   BLENDER_PY=/path/to/python-with-bpy node scripts/hallModels.mjs <work dir> [sources | tiles | things [name ...] | light [floor ...] | pack | credits]
// With no step: all of them, in that order. sources downloads the CC0 textures and models (scripts/hall.list.mjs); things makes
// every model (what no library has is modelled in things.py, the rest are the found ones, made light and pixelled); light lays
// out each floor and has Cycles light it once (HALL_Q: how well, .8 is what ships, ten minutes a floor; HALL_ONLY=slab: only the
// slab under it again); pack puts it in one file.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { HALL_MODELS, HALL_TEX } from './hall.list.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), PYD = path.join(ROOT, 'tools/blender/hall'), OUT = path.join(ROOT, 'public/models/hall'), PY = process.env.BLENDER_PY || path.join(ROOT, 'tools/blender/.venv/bin/python');
const [dir, step, ...names] = process.argv.slice(2); if (!dir) { console.error('usage: node scripts/hallModels.mjs <work dir> [step] [name ...]'); process.exit(1); }
const D = path.resolve(dir), env = { ...process.env, HALL_SRC: D, HALL_WORK: path.join(D, 'work'), HALL_LIST: path.join(D, 'list.json') }; fs.mkdirSync(env.HALL_WORK, { recursive: true }); fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(env.HALL_LIST, JSON.stringify(HALL_MODELS));
const run = (cmd, a) => { const r = spawnSync(cmd, a, { env, stdio: 'inherit' }); if (r.status !== 0) process.exit(r.status ?? 1); }, on = (s) => !step || step === s;
if (on('sources')) run(process.execPath, [path.join(ROOT, 'scripts/hallSources.mjs'), D]);
if (on('tiles')) run(PY, [path.join(PYD, 'tiles.py'), D, path.join(OUT, 'tiles.webp')]);
if (on('things')) run(PY, [path.join(PYD, 'things.py'), ...(step ? names : [])]);
if (on('light')) for (const f of step && names.length ? names : ['0', '1', '2']) run(PY, [path.join(PYD, 'room.py'), OUT, f]);
if (on('pack')) run(PY, [path.join(PYD, 'pack.py'), OUT]);
if (on('credits')) {
  const b = fs.readFileSync(path.join(OUT, 'things.bin')), used = new Set(Object.keys(JSON.parse(b.subarray(8, 8 + b.readUInt32LE(4)).toString('utf8'))));
  const src = (k, n) => { try { const i = JSON.parse(fs.readFileSync(path.join(D, k, n, 'info.json'), 'utf8')); return `${i.name} by ${i.authors.join(', ')}, https://polyhaven.com/a/${n}, CC0 1.0`; } catch { return `https://polyhaven.com/a/${n}, CC0 1.0`; } };
  fs.writeFileSync(path.join(OUT, 'CREDITS.md'), `# The control hall (the main menu's room): credits and licences\n\nMade with headless Blender by scripts/hallModels.mjs. The room, the slab, the consoles, chairs, tape drives, cabinets, the great screen, the airlock and everything not in the table are modelled for this project (tools/blender/hall/things.py, room.py) and dressed in the textures below.\n\n| Model | Source / licence |\n|---|---|\n${Object.entries(HALL_MODELS).filter(([k]) => used.has(k)).map(([k, v]) => `| ${k} | ${src('src', v[0])} |`).join('\n')}\n\n| Texture | Source / licence |\n|---|---|\n${HALL_TEX.map((t) => `| ${t} | ${src('tex', t)} |`).join('\n')}\n`); console.log('credits', used.size, 'things');
}
