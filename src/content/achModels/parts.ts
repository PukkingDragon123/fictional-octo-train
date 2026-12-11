// Prefabs for the achievement models (round 34): bigger pieces several icons share, built from the kit (kit.ts):
// flames, smoke, chains, dials, coins, books, sheets, bulbs, tags, crates, grips, jars, stripes. Each icon still
// composes its own subject (unit.ts, inhab.ts, lab.ts, field.ts, press.ts, craft.ts, hotel.ts, gate.ts, secret.ts).
import * as THREE from 'three';
import { type AchModel, type V3, mat, part, group, box, cyl, tor, ball, lathe, pipe, slab, circle, labelTex } from './kit';

export const PI = Math.PI;
/** a model from a builder: the root group handed in, the camera's yaw / pitch (degrees), the frame fill */
export const A = (f: (g: THREE.Group) => void, yaw = 20, pitch = -10, fill = 0.8): AchModel => ({
  build: () => { const r = new THREE.Group(); f(r); return r; },
  view: { yaw, pitch, fov: 30, fill },
});
export const gold = () => mat('brass', 0xffcc50);
const TX = new Map<string, THREE.Texture>();
function cv(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, key: string): THREE.Texture {
  const hit = TX.get(key); if (hit) return hit;
  const e = document.createElement('canvas'); e.width = w; e.height = h; draw(e.getContext('2d')!);
  const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  TX.set(key, t); return t;
}
/** a material with a painted texture */
export const tmat = (t: THREE.Texture, rough = 0.6, metal = 0, emissive = false) => emissive ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: t, roughness: rough, metalness: metal });
/** hazard stripes */
export const stripes = (a = '#e8b52a', b = '#17150f', n = 8) => cv(256, 64, (c) => { c.fillStyle = a; c.fillRect(0, 0, 256, 64); c.fillStyle = b; const w = 256 / n; for (let x = -w; x < 300; x += w) { c.beginPath(); c.moveTo(x, 64); c.lineTo(x + w / 2, 64); c.lineTo(x + w, 0); c.lineTo(x + w / 2, 0); c.fill(); } }, 'str' + a + b + n);
/** a ruled sheet with marks (a note, a contract, a page) */
export const sheet = (seed: number, ink = '#2a2418', bg = '#efe6cc') => cv(128, 160, (c) => { c.fillStyle = bg; c.fillRect(0, 0, 128, 160); c.strokeStyle = ink; c.lineWidth = 2; let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let y = 22; y < 150; y += 13) { let x = 12; while (x < 112) { const w = 6 + r() * 24; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < w && x + k < 116; k += 3) c.lineTo(x + k, y - 2 + Math.sin(k + r() * 3) * 2.5); c.stroke(); x += w + 6; } } }, 'sh' + seed + ink + bg);
/** blueprint paper: white lines on blue */
export const blueprint = () => cv(256, 256, (c) => { c.fillStyle = '#1e4a8a'; c.fillRect(0, 0, 256, 256); c.strokeStyle = 'rgba(200,230,255,0.35)'; c.lineWidth = 1; for (let i = 0; i < 256; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 256); c.moveTo(0, i); c.lineTo(256, i); c.stroke(); } c.strokeStyle = '#e8f4ff'; c.lineWidth = 3; c.strokeRect(40, 50, 120, 90); c.beginPath(); c.arc(170, 170, 40, 0, PI * 2); c.moveTo(40, 200); c.lineTo(220, 200); c.moveTo(60, 50); c.lineTo(160, 140); c.stroke(); }, 'bp');
/** a lit screen: a trace or a blob on glass */
export const screen = (bg: string, fg: string, kind: 'blob' | 'grid' | 'bars') => cv(128, 96, (c) => { c.fillStyle = bg; c.fillRect(0, 0, 128, 96); c.fillStyle = fg; c.strokeStyle = fg; if (kind === 'blob') { c.beginPath(); c.ellipse(64, 54, 22, 30, 0, 0, PI * 2); c.fill(); c.fillRect(40, 70, 48, 26); c.fillStyle = bg; c.fillRect(56, 44, 5, 5); c.fillRect(68, 44, 5, 5); } if (kind === 'grid') { c.lineWidth = 2; for (let i = 8; i < 128; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 96); c.stroke(); } for (let i = 8; i < 96; i += 16) { c.beginPath(); c.moveTo(0, i); c.lineTo(128, i); c.stroke(); } } if (kind === 'bars') for (let i = 0; i < 8; i++) c.fillRect(8 + i * 15, 90 - (20 + ((i * 37) % 60)), 10, 20 + ((i * 37) % 60)); for (let y = 0; y < 96; y += 3) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(0, y, 128, 1); } }, 'sc' + bg + fg + kind);

/** a flame: three nested glowing teardrops */
export function flame(g: THREE.Object3D, p: V3, s = 1, cols = [0xff5a18, 0xffa030, 0xfff2c0]) {
  const f = group(g, p, [0, 0, 0], s);
  const tear = (r: number, h: number) => lathe([[0, 0], [r * 0.8, h * 0.12], [r, h * 0.3], [r * 0.7, h * 0.6], [r * 0.25, h * 0.88], [0, h]], 16);
  cols.forEach((c, i) => { const o = part(f, tear(0.06 - i * 0.017, 0.2 - i * 0.05), mat('glow', c), [0, i * 0.008, 0.002 * i]); o.castShadow = false; });
  return f;
}
const SMOKE = new THREE.MeshStandardMaterial({ color: 0xc8ccd0, roughness: 1, transparent: true, opacity: 0.55, depthWrite: false });
/** a rising plume of puffs */
export function smoke(g: THREE.Object3D, p: V3, n = 5, s = 0.05, col?: number) {
  const m = col ? new THREE.MeshStandardMaterial({ color: col, roughness: 1, transparent: true, opacity: 0.6, depthWrite: false }) : SMOKE;
  for (let i = 0; i < n; i++) { const o = part(g, ball(s * (1 + i * 0.35), 12, 8), m, [p[0] + Math.sin(i * 1.9) * s * 0.8, p[1] + i * s * 1.5, p[2] + Math.cos(i * 1.3) * s * 0.5]); o.castShadow = false; }
}
/** a chain of links along a polyline */
export function chain(g: THREE.Object3D, pts: V3[], link = 0.035, m = mat('steel')) {
  const curve = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)));
  const n = Math.max(2, Math.round(curve.getLength() / (link * 1.5)));
  const geo = tor(link * 0.55, link * 0.16, 14, 6);
  for (let i = 0; i <= n; i++) {
    const t = i / n, at = curve.getPointAt(t), tg = curve.getTangentAt(t);
    const o = part(g, geo, m, [at.x, at.y, at.z]);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), tg);
    o.rotateX(i % 2 ? PI / 2 : 0); o.scale.set(1.5, 1, 1);
  }
}
/** a round gauge / clock face facing +z: brass bezel, enamel face, ticks, a needle at `ang` (0 = up), a glass */
export function dial(g: THREE.Object3D, p: V3, r: number, ang = 0.6, o: { face?: number; bezel?: THREE.Material; red?: boolean; depth?: number } = {}) {
  const d = group(g, p);
  part(d, cyl(r * 1.12, r * 1.15, o.depth ?? r * 0.3, 40), o.bezel ?? mat('brass'), [0, 0, -(o.depth ?? r * 0.3) / 2], [PI / 2, 0, 0]);
  part(d, cyl(r, r, 0.01, 40), mat('enamel', o.face ?? 0xf2ecd8), [0, 0, 0.002], [PI / 2, 0, 0]);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; part(d, box(r * 0.04, r * (i % 3 ? 0.1 : 0.18), 0.006, 0.001), mat('dark', 0x16181a), [Math.sin(a) * r * 0.82, Math.cos(a) * r * 0.82, 0.01], [0, 0, -a]); }
  if (o.red) part(d, tor(r * 0.8, r * 0.05, 24, 4, PI / 2), mat('enamel', 0xc8301e), [0, 0, 0.008], [0, 0, -PI / 4]);
  const nd = group(d, [0, 0, 0.018], [0, 0, -ang]);
  part(nd, box(r * 0.07, r * 0.85, 0.008, 0.002), mat('enamel', 0xb82a1a), [0, r * 0.35, 0]);
  part(d, cyl(r * 0.09, r * 0.09, 0.02, 12), mat('brass'), [0, 0, 0.02], [PI / 2, 0, 0]);
  part(d, ball(r, 24, 8, ), mat('glass'), [0, 0, 0], [0, 0, 0], [1, 1, 0.18]);
  return d;
}
/** a coin facing +z */
export function coin(g: THREE.Object3D, p: V3, r: number, rot: V3 = [0, 0, 0], m = gold()) {
  const c = group(g, p, rot);
  part(c, cyl(r, r, r * 0.16, 32), m, [0, 0, 0], [PI / 2, 0, 0]);
  part(c, tor(r * 0.86, r * 0.05, 32, 6), m, [0, 0, r * 0.08]);
  part(c, cyl(r * 0.45, r * 0.45, r * 0.2, 6), m, [0, 0, 0.0], [PI / 2, 0, 0]);
  return c;
}
/** a hardback book: boards, page block, spine bands; `open` 0..1 splays the boards */
export function book(g: THREE.Object3D, p: V3, rot: V3, w: number, h: number, d: number, color: number) {
  const b = group(g, p, rot);
  const cover = mat('cloth', color);
  part(b, box(w, h, 0.012, 0.004), cover, [0, 0, d / 2]); part(b, box(w, h, 0.012, 0.004), cover, [0, 0, -d / 2]);
  part(b, box(0.016, h, d + 0.012, 0.006), cover, [-w / 2, 0, 0]);
  part(b, box(w - 0.02, h - 0.02, d - 0.008, 0.002), mat('paper', 0xf0e6c8), [0.006, 0, 0]);
  for (const y of [-h * 0.35, h * 0.35]) part(b, box(0.02, 0.012, d + 0.018, 0.002), gold(), [-w / 2, y, 0]);
  return b;
}
/** a flat sheet (paper, card) facing +z with a painted face */
export function leaf(g: THREE.Object3D, p: V3, rot: V3, w: number, h: number, t: THREE.Texture | number, th = 0.004) {
  const m = typeof t === 'number' ? mat('paper', t) : tmat(t, 0.9);
  return part(g, box(w, h, th, th * 0.4), m, p, rot);
}
/** a light bulb (screw base down), lit or dark */
export function bulb(g: THREE.Object3D, p: V3, s: number, lit: boolean, rot: V3 = [0, 0, 0]) {
  const b = group(g, p, rot, s);
  part(b, lathe([[0, 0], [0.05, 0], [0.05, 0.08], [0.055, 0.1], [0, 0.1]], 20), mat('steel', 0xc0c4c8));
  for (let i = 0; i < 4; i++) part(b, tor(0.052, 0.006, 20, 5), mat('steel', 0xd8dcdc), [0, 0.015 + i * 0.018, 0], [PI / 2, 0, 0]);
  part(b, lathe([[0.04, 0.1], [0.06, 0.14], [0.11, 0.22], [0.12, 0.3], [0.09, 0.37], [0, 0.39]], 28), lit ? mat('glow', 0xfff2b0) : mat('glass'));
  if (!lit) part(b, pipe([[-0.02, 0.12, 0], [-0.03, 0.22, 0], [0, 0.26, 0], [0.03, 0.22, 0], [0.02, 0.12, 0]], 0.004, 20, 4), mat('copper'));
  return b;
}
/** a tag (card with a punched hole) facing +z */
export function tag(g: THREE.Object3D, p: V3, rot: V3, w: number, h: number, m: THREE.Material, hole = true) {
  const t = group(g, p, rot);
  const pts: [number, number][] = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2 - w * 0.2], [w * 0.3, h / 2], [-w * 0.3, h / 2], [-w / 2, h / 2 - w * 0.2]];
  part(t, slab(pts, 0.01, 0.002, hole ? [circle(w * 0.1, 12, 0, h / 2 - w * 0.22).reverse()] : []), m);
  if (hole) part(t, tor(w * 0.11, w * 0.025, 16, 5), gold(), [0, h / 2 - w * 0.22, 0]);
  return t;
}
/** a wooden crate */
export function crate(g: THREE.Object3D, p: V3, rot: V3, w: number, h: number, d: number, wood = 0xb88a52) {
  const c = group(g, p, rot);
  part(c, box(w * 0.96, h * 0.96, d * 0.96, 0.004), mat('wood', 0x5a3a1e));
  const pl = mat('wood', wood);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) part(c, box(w * 0.98, h * 0.3, 0.02, 0.004), pl, [0, -h / 3 + (i * h) / 3, s * d / 2]);
    part(c, box(0.02, h * 0.98, d * 0.98, 0.004), pl, [s * w / 2, 0, 0]);
    part(c, box(w * 0.98, 0.02, d * 0.98, 0.004), pl, [0, s * h / 2, 0]);
    part(c, box(w * 0.12, h, 0.03, 0.004), mat('wood', 0x9a6a3a), [-w * 0.42, 0, s * d * 0.51]);
    part(c, box(w * 0.12, h, 0.03, 0.004), mat('wood', 0x9a6a3a), [w * 0.42, 0, s * d * 0.51]);
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) part(c, box(0.05, 0.05, 0.05, 0.006), mat('dark'), [x * w / 2, y * h / 2, d / 2]);
  return c;
}
/** a grip along +y: a cylinder banded with rings */
export function grip(g: THREE.Object3D, p: V3, rot: V3, len: number, r: number, m: THREE.Material, bands = 5, bm = mat('rubber')) {
  const h = group(g, p, rot);
  part(h, cyl(r, r, len, 20), m);
  for (let i = 0; i < bands; i++) part(h, tor(r * 1.02, r * 0.18, 20, 5), bm, [0, -len / 2 + ((i + 0.5) * len) / bands, 0], [PI / 2, 0, 0]);
  return h;
}
/** glass seen through: only its far wall drawn (so nothing inside is washed out), glints on the near side */
export const glassB = () => { const k = 'gb'; let m = MB.get(k); if (!m) { m = new THREE.MeshPhysicalMaterial({ color: 0xe8fff8, roughness: 0.08, transparent: true, opacity: 0.3, depthWrite: false, envMapIntensity: 0.35, side: THREE.BackSide }); MB.set(k, m); } return m; };
export const fluidB = (c: number) => { const k = 'f' + c; let m = MB.get(k); if (!m) { m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.3, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.BackSide }); MB.set(k, m); } return m; };
const MB = new Map<string, THREE.Material>();
const HI = new THREE.MeshBasicMaterial({ color: 0xf0fff8, transparent: true, opacity: 0.7, toneMapped: false });
/** vertical glints on the near side of a glass cylinder (radius r, height h from y0) */
export function glints(g: THREE.Object3D, r: number, y0: number, h: number) {
  for (const [a, w] of [[-0.62, 0.11], [-0.46, 0.04], [0.7, 0.05]] as [number, number][]) part(g, box(w * r, h, 0.004, 0.001), HI, [Math.sin(a) * r * 1.01, y0 + h / 2, Math.cos(a) * r * 1.01], [0, a, 0]).castShadow = false;
}
/** a jar (glass, optional fluid, lid) standing on y = 0 */
export function jar(g: THREE.Object3D, p: V3, r: number, h: number, fluid?: number, lid = mat('brass')) {
  const j = group(g, p);
  part(j, lathe([[r * 0.95, 0], [r, 0.01], [r, h * 0.85], [r * 0.85, h * 0.95], [r * 0.8, h]], 40), glassB());
  glints(j, r, h * 0.1, h * 0.7);
  if (fluid !== undefined) part(j, cyl(r * 0.94, r * 0.94, h * 0.7, 32), fluidB(fluid), [0, h * 0.36, 0]);
  part(j, cyl(r * 0.86, r * 0.86, h * 0.1, 32), lid, [0, h + h * 0.04, 0]);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * PI * 2; part(j, box(0.006, h * 0.08, 0.008, 0.001), lid, [Math.sin(a) * r * 0.87, h + h * 0.04, Math.cos(a) * r * 0.87], [0, a, 0]); }
  return j;
}
/** sound or signal arcs facing +z round a centre, opening toward `dir` (radians in the xy plane) */
export function waves(g: THREE.Object3D, p: V3, dir: number, n = 3, r0 = 0.12, step = 0.08, col = [0xfff4c0, 0xffd060, 0xe8a030]) {
  for (let k = 0; k < n; k++) { const o = part(g, tor(r0 + k * step, 0.014 - k * 0.002, 32, 6, 1.2), mat('glow', col[k % col.length]), p, [0, 0, dir - 0.6]); o.castShadow = false; }
}
/** a lit lamp jewel in a chrome bezel facing +z */
export function jewel(g: THREE.Object3D, p: V3, r: number, color: number) {
  part(g, cyl(r * 1.25, r * 1.35, r * 0.8, 16), mat('chrome'), p, [PI / 2, 0, 0]);
  part(g, ball(r, 14, 10), mat('glow', color), [p[0], p[1], p[2] + r * 0.4]);
}
/** a label band round a cylinder (radius r) facing +z */
export function band(g: THREE.Object3D, p: V3, r: number, h: number, seed: number, col = '#b8402a', arc = 1.6) {
  part(g, new THREE.CylinderGeometry(r, r, h, 32, 1, true, -arc / 2, arc), new THREE.MeshStandardMaterial({ map: labelTex(seed, { band: col }), roughness: 0.9, side: THREE.DoubleSide }), p);
}
export { mat, part, group, box, cyl, tor, ball, lathe, pipe, slab, circle };
