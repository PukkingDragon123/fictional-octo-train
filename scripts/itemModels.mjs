// THE ITEM MODELS' CONVERTER (round 38). Real-world items whose model comes from a CC0 source (Poly Haven) are
// downloaded, cleaned and baked here into small game-ready .glb files the game reads at boot
// (src/items/glbModels.ts). Everything else keeps its procedural model.
//
//   node scripts/itemModels.mjs --dl <empty download dir> [key ...]
//
// Per item (scripts/itemModels.list.mjs):
//   1. the Poly Haven glTF (1k textures) into its own folder under --dl (downloads are data, never run)
//   2. the nodes it wants (a collection's one piece), every transform baked in, one primitive per material,
//      welded (gltf-transform), and simplified to a triangle budget (meshoptimizer, attribute-aware)
//   3. a one-texture-per-material bake: base colour x ambient occlusion x a cavity / edge term from the normal map,
//      so the detail the PBR maps carried reads in the game's flat-lit pixel pipeline; 512 px JPEG (PNG with alpha)
//   4. a surface class per material for the close-up look (src/items/itemLook.ts), from its metalness and name;
//      single-material models are split into metal / non-metal primitives by the metalness map
//   5. turned to the item conventions (long things along +X with the grip at -X, lying on their broadest side,
//      containers upright), scaled when asked, centred on x / z and resting on y = 0
//   -> public/models/items/<key>.glb, src/items/glbManifest.ts (key -> version, size) and public/models/CREDITS.md
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import { NodeIO, Document } from '@gltf-transform/core';
import { weld, simplify, dedup, prune } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { ITEM_MODELS } from './itemModels.list.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'public/models/items');
const args = process.argv.slice(2);
const dlAt = args.indexOf('--dl');
const DL = dlAt >= 0 ? path.resolve(args.splice(dlAt, 2)[1]) : path.join(os.tmpdir(), 'limbo-item-src');
const only = new Set(args.filter((a) => !a.startsWith('--')));
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(DL, { recursive: true });

const SURF = { matte: 0, steel: 1, paint: 2, plastic: 3, rubber: 4, cloth: 5, leather: 6, paper: 7, wood: 8, glass: 9, wet: 10, organic: 11, ceramic: 12, glow: 13, rust: 14, liquid: 15 };

// ------------------------------------------------------------------ download
async function getJson(url) { const r = await fetch(url); if (!r.ok) throw new Error(r.status + ' ' + url); return r.json(); }
async function download(url, file) {
  if (fs.existsSync(file) && fs.statSync(file).size > 0) return;
  const r = await fetch(url); if (!r.ok) throw new Error(r.status + ' ' + url);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
}
async function fetchPolyHaven(id, res) {
  const dir = path.join(DL, id);
  const files = await getJson(`https://api.polyhaven.com/files/${id}`);
  const info = await getJson(`https://api.polyhaven.com/info/${id}`);
  const g = files.gltf[res] ?? files.gltf['1k'] ?? Object.values(files.gltf)[0];
  const main = path.join(dir, path.basename(g.gltf.url));
  await download(g.gltf.url, main);
  for (const [rel, f] of Object.entries(g.gltf.include ?? {})) {
    const to = path.resolve(dir, rel);
    if (!to.startsWith(dir + path.sep)) throw new Error('bad include path ' + rel);
    await download(f.url, to);
  }
  return { main, info };
}

// ------------------------------------------------------------------ small maths
const M = {
  mul(a, b) { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; },
  rot(ax, deg) {
    const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    if (ax === 'x') return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1];
    if (ax === 'y') return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1];
    return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  },
  scale(k) { return [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1]; },
  trans(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; },
  apply(m, x, y, z) { return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]; },
  applyN(m, x, y, z) {
    // inverse transpose of the upper 3x3 (enough for rotations, uniform scale and the odd mirror)
    const a = m[0], b = m[1], c = m[2], d = m[4], e = m[5], f = m[6], g = m[8], h = m[9], i = m[10];
    const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, D = -(b * i - c * h), E = a * i - c * g, F = -(a * h - b * g), G = b * f - c * e, H = -(a * f - c * d), I = a * e - b * d;
    const nx = A * x + D * y + G * z, ny = B * x + E * y + H * z, nz = C * x + F * y + I * z;
    const l = Math.hypot(nx, ny, nz) || 1;
    return [nx / l, ny / l, nz / l];
  },
  det3(m) { return m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]); },
};

// ------------------------------------------------------------------ texture bake
async function rawOf(tex, w, h) {
  const img = tex.getImage();
  let s = sharp(Buffer.from(img)).ensureAlpha();
  if (w) s = s.resize(w, h, { fit: 'fill' });
  const { data, info } = await s.raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}
/** base colour x AO x cavity, and the metalness / roughness averages (whole map and per-texel for splitting) */
async function bakeMaterial(mat, o) {
  const pbr = { metal: mat.getMetallicFactor(), rough: mat.getRoughnessFactor() };
  const baseTex = mat.getBaseColorTexture();
  const fac = mat.getBaseColorFactor();
  if (!baseTex) return { png: null, ...pbr, metalAt: null, alpha: false, factor: fac };
  const base = await rawOf(baseTex);
  const W = base.w, H = base.h, n = W * H;
  const occTex = mat.getOcclusionTexture(), mrTex = mat.getMetallicRoughnessTexture(), norTex = mat.getNormalTexture();
  const occ = occTex ? await rawOf(occTex, W, H) : null;
  const mr = mrTex ? await rawOf(mrTex, W, H) : null;
  const nor = norTex ? await rawOf(norTex, W, H) : null;
  const out = Buffer.alloc(n * 4);
  // cavity: divergence of the tangent-space normal (+ on ridges and edges, - in creases), lightly blurred
  let cav = null;
  if (nor) {
    cav = new Float32Array(n);
    const nx = (i) => nor.data[i * 4] / 127.5 - 1, ny = (i) => nor.data[i * 4 + 1] / 127.5 - 1;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      cav[i] = (nx(i + 1) - nx(i - 1)) * 0.5 + (ny(i - W) - ny(i + W)) * 0.5;
    }
    const b = new Float32Array(n);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; b[i] = (cav[i] * 4 + cav[i - 1] + cav[i + 1] + cav[i - W] + cav[i + W]) / 8; }
    cav = b;
  }
  const aoK = o.ao ?? 0.8, cavK = o.cavity ?? 3.2, bright = o.bright ?? 1, sat = o.sat ?? 1.06;
  let metalSum = 0, roughSum = 0, alpha = false;
  const metalAt = mr ? new Float32Array(n) : null;
  for (let i = 0; i < n; i++) {
    let r = base.data[i * 4] / 255, g = base.data[i * 4 + 1] / 255, b = base.data[i * 4 + 2] / 255;
    let a = base.data[i * 4 + 3];
    if (a < 250) {
      // cut-outs (a perforated chimney, a fringe): the item pipeline has no alpha test, so the holes are
      // painted in as shadow instead, unless the list keeps the alpha
      if (e.alpha === 'keep') alpha = true;
      else { const t = a / 255; r = r * t + 0.05 * (1 - t); g = g * t + 0.045 * (1 - t); b = b * t + 0.04 * (1 - t); a = 255; }
    }
    r *= fac[0] ** (1 / 2.2); g *= fac[1] ** (1 / 2.2); b *= fac[2] ** (1 / 2.2);
    let k = bright;
    if (occ) { const ao = occ.data[i * 4] / 255; k *= 1 - aoK + aoK * ao; }
    if (cav) k *= 1 + Math.max(-0.32, Math.min(0.26, cav[i] * cavK));
    let metal = pbr.metal, rough = pbr.rough;
    if (mr) { rough *= mr.data[i * 4 + 1] / 255; metal *= mr.data[i * 4 + 2] / 255; metalAt[i] = metal; }
    metalSum += metal; roughSum += rough;
    // bare metal reads flat without reflections: a touch darker and more contrasty, the polish kept as a lift
    if (metal > 0.5) k *= 0.86 + (1 - rough) * 0.18;
    const l = (r + g + b) / 3;
    r = l + (r - l) * sat; g = l + (g - l) * sat; b = l + (b - l) * sat;
    out[i * 4] = Math.max(0, Math.min(255, Math.round(r * k * 255)));
    out[i * 4 + 1] = Math.max(0, Math.min(255, Math.round(g * k * 255)));
    out[i * 4 + 2] = Math.max(0, Math.min(255, Math.round(b * k * 255)));
    out[i * 4 + 3] = a;
  }
  const size = o.tex ?? 512;
  const s = sharp(out, { raw: { width: W, height: H, channels: 4 } }).resize(Math.min(size, W), Math.min(size, Math.round((size * H) / W)), { kernel: 'lanczos3', fit: 'fill' });
  const png = alpha ? await s.png({ compressionLevel: 9 }).toBuffer() : await s.removeAlpha().jpeg({ quality: 90, mozjpeg: true }).toBuffer();
  return { png, mime: alpha ? 'image/png' : 'image/jpeg', metal: metalSum / n, rough: roughSum / n, metalAt, W, H, alpha, factor: [1, 1, 1, fac[3]] };
}

function surfOf(name, metal, rough, e) {
  for (const [re, s] of Object.entries(e.surf ?? {})) if (new RegExp(re, 'i').test(name)) return s;
  if (/glass|lens|bulb/i.test(name)) return 'glass';
  if (/rubber|tyre|tire/i.test(name)) return 'rubber';
  if (/wood|handle|plank/i.test(name)) return 'wood';
  if (/leather|strap/i.test(name)) return 'leather';
  if (/cloth|fabric|canvas/i.test(name)) return 'cloth';
  if (/paper|label|card/i.test(name)) return 'paper';
  if (/plastic/i.test(name)) return 'plastic';
  if (metal > 0.5) return rough > 0.75 ? 'rust' : 'steel';
  return e.defaultSurf ?? (rough > 0.75 ? 'matte' : 'plastic');
}

// ------------------------------------------------------------------ one item
async function convert(e) {
  const t0 = Date.now();
  const { main, info } = await fetchPolyHaven(e.ph, e.res ?? '1k');
  const io = new NodeIO();
  const src = await io.read(main);
  const root = src.getRoot();
  const scene = root.getDefaultScene() ?? root.listScenes()[0];
  const keep = e.nodes ? new RegExp(e.nodes, 'i') : null;
  const drop = e.drop ? new RegExp(e.drop, 'i') : null;
  // gather triangles per material, transforms baked
  const groups = new Map();
  const visit = (node, chain) => {
    const names = [...chain, node.getName()];
    const mesh = node.getMesh();
    if (mesh && (!keep || names.some((n) => keep.test(n))) && !(drop && names.some((n) => drop.test(n)))) {
      const wm = node.getWorldMatrix();
      for (const prim of mesh.listPrimitives()) {
        if (prim.getMode() !== 4) continue;
        const mat = prim.getMaterial();
        if (e.dropMat && new RegExp(e.dropMat, 'i').test(mat?.getName() ?? '')) continue;
        const P = prim.getAttribute('POSITION'), N = prim.getAttribute('NORMAL'), T = prim.getAttribute('TEXCOORD_0'), I = prim.getIndices();
        if (!P) continue;
        let g = groups.get(mat);
        if (!g) { g = { mat, pos: [], nor: [], uv: [], idx: [] }; groups.set(mat, g); }
        const base = g.pos.length / 3, flip = M.det3(wm) < 0;
        const v = [0, 0, 0], n = [0, 0, 0], u = [0, 0];
        for (let i = 0; i < P.getCount(); i++) {
          P.getElement(i, v); g.pos.push(...M.apply(wm, v[0], v[1], v[2]));
          if (N) { N.getElement(i, n); g.nor.push(...M.applyN(wm, n[0], n[1], n[2])); } else g.nor.push(0, 1, 0);
          if (T) { T.getElement(i, u); g.uv.push(u[0], u[1]); } else g.uv.push(0, 0);
        }
        const ids = I ? Array.from(I.getArray()) : [...Array(P.getCount()).keys()];
        for (let k = 0; k < ids.length; k += 3) {
          if (flip) g.idx.push(base + ids[k], base + ids[k + 2], base + ids[k + 1]);
          else g.idx.push(base + ids[k], base + ids[k + 1], base + ids[k + 2]);
        }
      }
    }
    for (const c of node.listChildren()) visit(c, names);
  };
  for (const n of scene.listChildren()) visit(n, []);
  if (!groups.size) throw new Error('no geometry kept for ' + e.key);
  // connected pieces (by shared positions) can be dropped: a stand, a spare part lying beside the item
  if (e.keepPart) for (const g of groups.values()) {
    const par = new Int32Array(g.pos.length / 3).map((_, i) => i);
    const find = (i) => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
    const at = new Map();
    for (let i = 0; i < par.length; i++) {
      const k = `${Math.round(g.pos[i * 3] * 1e5)},${Math.round(g.pos[i * 3 + 1] * 1e5)},${Math.round(g.pos[i * 3 + 2] * 1e5)}`;
      const j = at.get(k); if (j === undefined) at.set(k, i); else par[find(i)] = find(j);
    }
    for (let k = 0; k < g.idx.length; k += 3) { par[find(g.idx[k + 1])] = find(g.idx[k]); par[find(g.idx[k + 2])] = find(g.idx[k]); }
    const comp = new Map();
    for (let k = 0; k < g.idx.length; k += 3) {
      const r = find(g.idx[k]);
      let c = comp.get(r);
      if (!c) { c = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], tris: 0 }; comp.set(r, c); }
      c.tris++;
      for (let j = 0; j < 3; j++) { const v = g.idx[k + j]; for (let a = 0; a < 3; a++) { c.min[a] = Math.min(c.min[a], g.pos[v * 3 + a]); c.max[a] = Math.max(c.max[a], g.pos[v * 3 + a]); } }
    }
    for (const c of comp.values()) { c.size = c.max.map((v, a) => v - c.min[a]); c.center = c.max.map((v, a) => (v + c.min[a]) / 2); c.keep = !!e.keepPart(c); }
    if (process.env.PARTS) for (const c of comp.values()) console.log('  part', c.tris, 'tris', c.min.map((v) => v.toFixed(3)).join(','), '..', c.max.map((v) => v.toFixed(3)).join(','), c.keep ? 'keep' : 'drop');
    const idx = [];
    for (let k = 0; k < g.idx.length; k += 3) if (comp.get(find(g.idx[k])).keep) idx.push(g.idx[k], g.idx[k + 1], g.idx[k + 2]);
    g.idx = idx;
  }
  for (const [m, g] of groups) if (!g.idx.length) groups.delete(m);
  // keep only the vertices the kept triangles use (bounds, orientation and scale come from them)
  for (const g of groups.values()) {
    const map = new Map(), pos = [], nor = [], uv = [];
    g.idx = g.idx.map((i) => {
      let j = map.get(i);
      if (j === undefined) { j = map.size; map.set(i, j); pos.push(g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]); nor.push(g.nor[i * 3], g.nor[i * 3 + 1], g.nor[i * 3 + 2]); uv.push(g.uv[i * 2], g.uv[i * 2 + 1]); }
      return j;
    });
    g.pos = pos; g.nor = nor; g.uv = uv;
  }

  // orientation: the listed turns, then long axis on X and the broadest side down ('lie') or upright ('up')
  let all = [];
  for (const g of groups.values()) all = all.concat(g.pos);
  const bounds = (m) => {
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < all.length; i += 3) { const p = M.apply(m, all[i], all[i + 1], all[i + 2]); for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); } }
    return { mn, mx, size: mx.map((v, k) => v - mn[k]) };
  };
  let m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  for (const [ax, deg] of e.rot ?? []) m = M.mul(M.rot(ax, deg), m);
  const orient = e.orient ?? 'lie';
  if (orient !== 'keep') {
    const s = bounds(m).size;
    const ax = [0, 1, 2];
    if (orient === 'lie') {
      // longest -> x, shortest -> y (whole quarter turns)
      const order = ax.slice().sort((a, b) => s[b] - s[a]); // [long, mid, short]
      const turns = { '0,2,1': [], '0,1,2': [['x', 90]], '1,2,0': [['z', 90]], '1,0,2': [['z', 90], ['x', 90]], '2,0,1': [['y', 90]], '2,1,0': [['y', 90], ['x', 90]] };
      for (const [a, d] of turns[order.join(',')] ?? []) m = M.mul(M.rot(a, d), m);
    } else if (orient === 'up' && s[2] > s[0]) m = M.mul(M.rot('y', 90), m);
  }
  for (const [ax, deg] of e.post ?? []) m = M.mul(M.rot(ax, deg), m);
  let bb = bounds(m);
  const L0 = Math.max(...bb.size);
  if (e.len) m = M.mul(M.scale(e.len / L0), m);
  bb = bounds(m);
  m = M.mul(M.trans(-(bb.mn[0] + bb.mx[0]) / 2, -bb.mn[1], -(bb.mn[2] + bb.mx[2]) / 2), m);
  bb = bounds(m);

  // the output document
  const doc = new Document();
  const buf = doc.createBuffer();
  const mesh = doc.createMesh(e.key);
  const node = doc.createNode(e.key).setMesh(mesh);
  doc.createScene().addChild(node);
  const texCache = new Map();
  let matI = 0;
  for (const g of groups.values()) {
    const name = g.mat?.getName() ?? 'default';
    const bake = g.mat ? await bakeMaterial(g.mat, e) : { png: null, metal: 0, rough: 0.8, factor: [0.8, 0.8, 0.8, 1] };
    let tex = null;
    if (bake.png) {
      tex = texCache.get(g.mat);
      if (!tex) { tex = doc.createTexture(name).setImage(bake.png).setMimeType(bake.mime); texCache.set(g.mat, tex); }
    }
    // split by the metalness map: metal and non-metal triangles get their own surface class
    const parts = [];
    if (bake.metalAt && !(e.surf && Object.keys(e.surf).some((re) => new RegExp(re, 'i').test(name)))) {
      const at = (u, v) => { const x = Math.min(bake.W - 1, Math.max(0, Math.floor((u - Math.floor(u)) * bake.W))), y = Math.min(bake.H - 1, Math.max(0, Math.floor((v - Math.floor(v)) * bake.H))); return bake.metalAt[y * bake.W + x]; };
      const met = [], non = [];
      for (let k = 0; k < g.idx.length; k += 3) {
        let s = 0;
        for (let j = 0; j < 3; j++) { const vi = g.idx[k + j]; s += at(g.uv[vi * 2], g.uv[vi * 2 + 1]); }
        const a = g.idx[k], b = g.idx[k + 1], c = g.idx[k + 2];
        const cu = (g.uv[a * 2] + g.uv[b * 2] + g.uv[c * 2]) / 3, cv = (g.uv[a * 2 + 1] + g.uv[b * 2 + 1] + g.uv[c * 2 + 1]) / 3;
        s = (s + at(cu, cv) * 2) / 5;
        (s > 0.5 ? met : non).push(a, b, c);
      }
      if (met.length) parts.push({ idx: met, surf: surfOf(name + ' metal', 1, bake.rough, e) });
      if (non.length) parts.push({ idx: non, surf: surfOf(name, 0, bake.rough, { ...e, defaultSurf: e.nonMetal ?? e.defaultSurf }) });
    } else parts.push({ idx: g.idx, surf: surfOf(name, bake.metal, bake.rough, e) });
    for (const p of parts) {
      // compact this part's vertices, turned into the item frame
      const remap = new Map(), pos = [], nor = [], uv = [], idx = [];
      for (const vi of p.idx) {
        let j = remap.get(vi);
        if (j === undefined) {
          j = pos.length / 3; remap.set(vi, j);
          pos.push(...M.apply(m, g.pos[vi * 3], g.pos[vi * 3 + 1], g.pos[vi * 3 + 2]));
          nor.push(...M.applyN(m, g.nor[vi * 3], g.nor[vi * 3 + 1], g.nor[vi * 3 + 2]));
          uv.push(g.uv[vi * 2], g.uv[vi * 2 + 1]);
        }
        idx.push(j);
      }
      if (M.det3(m) < 0) for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
      const mat = doc.createMaterial(`${name}#${matI++}`).setBaseColorFactor(bake.factor).setRoughnessFactor(bake.rough).setMetallicFactor(p.surf === 'steel' ? 1 : 0)
        .setDoubleSided(!!g.mat?.getDoubleSided()).setAlphaMode(bake.alpha ? 'MASK' : 'OPAQUE');
      if (tex) mat.setBaseColorTexture(tex);
      mat.setExtras({ surf: SURF[p.surf] ?? 0 });
      const prim = doc.createPrimitive().setMaterial(mat)
        .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(pos)).setBuffer(buf))
        .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(nor)).setBuffer(buf))
        .setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(new Float32Array(uv)).setBuffer(buf))
        .setIndices(doc.createAccessor().setType('SCALAR').setArray(pos.length / 3 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx)).setBuffer(buf));
      mesh.addPrimitive(prim);
    }
  }
  const tris0 = mesh.listPrimitives().reduce((s, p) => s + p.getIndices().getCount() / 3, 0);
  const budget = e.tris ?? 6000;
  await MeshoptSimplifier.ready;
  await doc.transform(weld(), ...(tris0 > budget ? [simplify({ simplifier: MeshoptSimplifier, ratio: budget / tris0, error: e.error ?? 0.002, lockBorder: false })] : []), dedup(), prune());
  const tris = doc.getRoot().listMeshes()[0].listPrimitives().reduce((s, p) => s + p.getIndices().getCount() / 3, 0);
  doc.getRoot().getAsset().generator = 'Limbo Phobia item converter (scripts/itemModels.mjs)';
  const glb = await io.writeBinary(doc);
  fs.writeFileSync(path.join(OUT, e.key + '.glb'), glb);
  const size = bb.size.map((v) => +v.toFixed(4));
  console.log(`${e.key.padEnd(18)} ${e.ph.padEnd(26)} tris ${String(tris0).padStart(6)} -> ${String(tris).padStart(5)}  size ${size.join(' x ')}  ${(glb.byteLength / 1024).toFixed(0)} KB  ${Date.now() - t0} ms`);
  return { key: e.key, v: crypto.createHash('sha1').update(glb).digest('hex').slice(0, 10), size, tris, ph: e.ph, name: info.name, authors: Object.keys(info.authors ?? {}).join(', ') };
}

// ------------------------------------------------------------------ run
const manPath = path.join(ROOT, 'src/items/glbManifest.ts');
const prev = {};
if (fs.existsSync(manPath)) for (const m of fs.readFileSync(manPath, 'utf8').matchAll(/^  \w+: (\{.*\}),$/gm)) { const d = JSON.parse(m[1]); prev[d.key] = d; }
const done = { ...prev };
for (const e of ITEM_MODELS) {
  if (only.size && !only.has(e.key)) continue;
  try { done[e.key] = await convert(e); } catch (err) { console.error('FAILED', e.key, err.message); }
}
// only listed items stay in the manifest
for (const k of Object.keys(done)) if (!ITEM_MODELS.some((e) => e.key === k)) delete done[k];
const sorted = Object.fromEntries(Object.keys(done).sort().map((k) => [k, done[k]]));
fs.writeFileSync(manPath, `// GENERATED by scripts/itemModels.mjs: the items whose model is a converted CC0 model (public/models/items/<key>.glb).
// v: content hash (cache key), size: x / y / z in metres, tris: triangles, ph: the Poly Haven asset it came from.
export interface GlbEntry { key: string; v: string; size: number[]; tris: number; ph: string; name: string; authors: string }
export const GLB_MODELS: Record<string, GlbEntry> = {
${Object.entries(sorted).map(([k, d]) => `  ${k}: ${JSON.stringify(d)},`).join('\n')}
};
`);
const rows = Object.values(sorted).map((d) => `| ${d.key}.glb | ${d.name} | ${d.authors} | https://polyhaven.com/a/${d.ph} | CC0 1.0 |`);
fs.writeFileSync(path.join(ROOT, 'public/models/CREDITS.md'), `# Item models: credits and licences

The real-world item models in \`items/\` are converted from Poly Haven assets (https://polyhaven.com), released under
CC0 1.0 (public domain, https://creativecommons.org/publicdomain/zero/1.0/). No attribution is required; the authors
are credited with thanks. Each was cut to the part the item needs, simplified, re-textured (base colour with its
ambient occlusion and normal-map cavity baked in, 512 px) and turned to the game's item frame by
\`scripts/itemModels.mjs\` (list: \`scripts/itemModels.list.mjs\`). Every other item model is built in code by the game.

| file | Poly Haven asset | author(s) | source page | licence |
|---|---|---|---|---|
${rows.join('\n')}
`);
console.log('manifest', Object.keys(sorted).length, 'models');
