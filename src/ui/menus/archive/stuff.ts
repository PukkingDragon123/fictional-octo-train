// FURNITURE FOR THE SCENES (round 41): small builders in the lab's faceted kit, used by ./scenes*.ts.
import * as THREE from 'three';
import { at, bolt, C, cbox, gem, glowCard, lathe, prism, tube, crtSet, type FacetBuilder } from '../monitor/props';
import type { Kit } from './kit';

type B = FacetBuilder;
/** several finished props as one thing to be moved: their places are its own */
export function bundle(k: Kit, p: [number, number, number], ...o: THREE.Object3D[]): THREE.Group { const g = new THREE.Group(); for (const q of o) g.add(q); g.position.set(...p); k.g.add(g); return g; }
export const legs = (b: B, x: number, z: number, w: number, d: number, h: number, key: 'metal' | 'wood' | 'chrome' = 'metal', col = 0x4e5a4a, t = 0.05) => { for (const q of [-1, 1]) for (const r of [-1, 1]) b.add(key, cbox(t, h, t, 0.006), col, at(x + q * (w / 2 - t), h / 2, z + r * (d / 2 - t))); };
/** a wooden table, its top at h + 0.025 */
export function table(k: Kit, x: number, z: number, w = 1.2, d = 0.6, h = 0.76, _col = 0) { k.prop((x * 7.3 + w) % 1 > 0.5 ? 'table_b' : 'table', [x, 0, z], 0, [w, h + 0.025, d]); }
/** a wooden crate, s wide, 0.8 s high (an army one when its colour is green) */
export function crate(k: Kit, x: number, y: number, z: number, s = 0.5, r = 0, col = 0xb08a52): THREE.Group { const green = ((col >> 8) & 255) > ((col >> 16) & 255); return k.prop(green ? 'army_crate' : Math.abs(x * 3.7 + z * 5.1 + y) % 1 > 0.5 ? 'crate_b' : 'crate', [x, y, z], (r * 180) / Math.PI, [s, s * 0.8, s * 0.9]); }
/** a steel cot along x, its head at -x: the mattress top is at 0.46 */
export function cot(k: Kit, x: number, z: number, _col = 0, L = 1.95) { k.prop('cot', [x, 0, z], 0, [L + 0.04, 0.95, 0.8]); }
/** a bulb on a cord: its light is the scene's lamp unless told otherwise */
export function bulb(k: Kit, x: number, y: number, z: number, o: { col?: number; k?: number; r?: number; shade?: number; own?: boolean } = {}): THREE.Group {
  const col = o.col ?? 0xffd890, g = k.part((b) => { b.add('rubber', prism(0.006, k.h - y, 4), 0x1a1a18, at(0, -(k.h - y) / 2, 0)); b.add('bakelite', prism(0.03, 0.07, 8), 0xffffff, at(0, -(k.h - y) - 0.03, 0)); if (o.shade) b.add('enamel', lathe([[0.03, 0], [0.2, -0.1], [0.19, -0.11], [0.03, -0.015]], 12), o.shade, at(0, -(k.h - y) - 0.02, 0)); b.add('lamp', gem(0.045, 8, 0.06), col, at(0, -(k.h - y) - 0.11, 0)); }, [x, k.h, z]);
  const gl = glowCard(0.9, 0.9, col, 0.4); gl.position.set(0, -(k.h - y) - 0.11, 0.06); g.add(gl); litGlow(k, gl); if (o.own !== false) k.prac(x, y - 0.12, z, col, o.k ?? 1.6, o.r ?? 3.4, (t) => 0.95 + Math.sin(t * 7) * 0.02); k.tick((_d, t) => { g.rotation.z = Math.sin(t * 0.9 + x) * 0.03; }); return g;
}
/** a glow card inside a part follows the room's light too */
export function litGlow(k: Kit, m: THREE.Mesh) { const mt = m.material as THREE.MeshBasicMaterial, o = mt.opacity; k.tick(() => { mt.opacity = o * k.lit; }); }
export function glow(k: Kit, x: number, y: number, z: number, w: number, h: number, col: number, op: number, flat = false) { const m = glowCard(w, h, col, op); m.position.set(x, y, z); if (flat) m.rotation.x = -Math.PI / 2; k.add(m); return m; }
export function lampStand(k: Kit, x: number, z: number, h = 1.6, col = 0xffd8a0, shade = 0xd8c090) { const b = k.b; b.add('metal', lathe([[0, 0], [0.16, 0], [0.14, 0.03], [0.02, 0.05]], 12), 0x3a3a34, at(x, 0, z)); b.add('brass', prism(0.012, h, 6), 0xc8a050, at(x, h / 2, z)); b.add('lamp', gem(0.05, 8, 0.07), col, at(x, h, z)); b.add('sponge', lathe([[0.1, 0.2], [0.2, -0.06], [0.195, -0.06], [0.095, 0.2]], 12), shade, at(x, h, z)); glow(k, x, h, z + 0.22, 1.1, 1.1, col, 0.35); }
export function shelfWall(k: Kit, x: number, y: number, w: number, items: string[] = []) { const b = k.b; b.add('wood', cbox(w, 0.04, 0.26, 0.006), 0x9a7a50, at(x, y, -1.66), { rep: 0.6 }); for (const q of [-1, 1]) b.add('metal', cbox(0.03, 0.16, 0.2, 0.004), 0x4a4e48, at(x + q * (w / 2 - 0.12), y - 0.09, -1.69)); items.forEach((it, i) => k.item(it, [x - w / 2 + ((i + 0.5) / items.length) * w, y + 0.022, -1.64], [0, (i * 1.7) % 1 - 0.5, 0], 1.25, true)); }
export function rug(k: Kit, x: number, z: number, w: number, d: number, col: number, edge = 0xd8b870) { k.b.add('sponge', cbox(w, 0.014, d, 0.004), edge, at(x, 0.007, z), { rep: 0.4 }); k.b.add('sponge', cbox(w - 0.14, 0.018, d - 0.14, 0.004), col, at(x, 0.009, z), { rep: 0.4 }); }
export function boxes(k: Kit, x: number, z: number, n = 3, seed = 1) { for (let i = 0; i < n; i++) { const s = 0.34 + ((i * 7 + seed) % 4) * 0.05, y = i < 2 ? 0 : 0.36, px = x + (i % 2) * 0.42 - (i > 1 ? 0.2 : 0), r = ((i * 13 + seed) % 7) * 0.06 - 0.2; k.prop('carton', [px, y, z], (r * 180) / Math.PI + (i % 2) * 90, [s, s * 0.82, s * 0.94]); } }
export function monitorSet(k: Kit, x: number, y: number, z: number, w = 0.5, h = 0.42, col = C.beige): { x: number; y: number; z: number; w: number } { const s = crtSet(k.b, x, y + h / 2, z, w, h, { color: col, depth: 0.42 }); const p = s.center; return { x: p.x, y: p.y, z: p.z, w: s.sw }; }
export function pegs(k: Kit, x: number, y: number, w: number, items: string[], h = 0.78) {
  if (!k.fits(x, w / 2 + 0.08)) { const side = Math.sign(x) || 1, room = k.w / 2 - 0.1; w = Math.min(w, room * 2 - 0.1); x = side * Math.min(Math.abs(x), room - w / 2); if (w < 0.7) return; }
  const b = k.b; b.add('paint', cbox(w, h, 0.03, 0.004), 0x4a7a6c, at(x, y, -1.775), { rep: 0.5 }); for (const e of [-1, 1]) { b.add('wood', cbox(w + 0.1, 0.06, 0.06, 0.008), 0xa87440, at(x, y + (e * h) / 2, -1.76), { rep: 0.4 }); b.add('wood', cbox(0.06, h, 0.06, 0.008), 0x9a6838, at(x + (e * w) / 2, y, -1.76), { rep: 0.4 }); }
  // everything hangs head up, its broad side to the room, as large as its board allows
  const bb = new THREE.Box3(), s = new THREE.Vector3(), c = new THREE.Vector3(), n = items.length, cell = (w - 0.12) / n;
  items.forEach((it, i) => {
    const px = x - w / 2 + 0.06 + (i + 0.5) * cell, m = k.item(it, [0, 0, 0]); if (!m) return; m.removeFromParent();
    bb.setFromObject(m).getSize(s); bb.getCenter(c); const turn = s.z > s.x, wide = Math.max(s.x, s.z), f = Math.min((h - 0.16) / s.y, (cell * 1.05) / wide, 1.7);
    const g = new THREE.Group(); m.position.sub(c); g.add(m); g.rotation.y = turn ? Math.PI / 2 : 0; g.scale.setScalar(f); g.position.set(px, y, -1.735 + (Math.min(s.x, s.z) * f) / 2); k.add(g);
    for (const e of [-1, 1]) b.add('chrome', prism(0.008, 0.07, 5), 0xffffff, at(px + e * 0.035, y + (s.y * f) / 2 - 0.05, -1.73, Math.PI / 2));
  });
}
/** a mound asleep under a blanket: it breathes */
export function sleeper(k: Kit, x: number, z: number, s = 1) {
  const g = k.part((b) => { for (const [px, py, pz, r, h] of [[0, 0.28, 0, 0.62, 0.34], [0.55, 0.2, 0.05, 0.42, 0.24], [-0.6, 0.22, 0, 0.44, 0.26]]) b.add('sponge', lathe([[0, h], [r * 0.45, h * 0.93], [r * 0.8, h * 0.6], [r, 0], [r * 1.04, -0.2], [0, -0.2]], 14), 0x5a4a6a, at(px, py, pz), { rep: 0.3 }); for (let i = 0; i < 4; i++) b.add('sponge', cbox(0.05, 0.03, 0.9, 0.01), 0x7a6a8a, at(-0.5 + i * 0.32, 0.55 - Math.abs(i - 1.5) * 0.07, 0.05, 0, 0.1 * i, 0)); }, [x, 0, z]); g.scale.setScalar(s);
  // a long pale hand out of one end, a coil of tail out of the other
  const limb = k.part((b) => { b.add('leather', tube([[0, 0.1, 0], [-0.3, 0.06, 0.12], [-0.55, 0.03, 0.05]], 0.05, 8, 7), 0xd8c0a8); for (let i = 0; i < 4; i++) { b.add('leather', tube([[-0.55, 0.03, 0.05], [-0.68, 0.06, -0.06 + i * 0.07], [-0.84, 0.015, -0.1 + i * 0.1]], 0.017, 6, 5), 0xd8c0a8); b.add('bakelite', cbox(0.07, 0.014, 0.018, 0.004, 0.6), 0x3a2a22, at(-0.87, 0.015, -0.1 + i * 0.1)); } }, [x - 0.85 * s, 0, z + 0.3]); limb.scale.setScalar(s);
  k.tick((_d, t) => { const q = Math.sin(t * 1.15); g.scale.set(s * (1 + q * 0.012), s * (1 + q * 0.055), s * (1 + q * 0.012)); limb.rotation.y = Math.max(0, Math.sin(t * 0.37)) ** 8 * 0.12; if (q > 0.97 && Math.random() < 0.06) k.snd('breath', 0.2, 0.55); });
  return g;
}
export { at, bolt, C, cbox, gem, glowCard, lathe, prism, tube };
