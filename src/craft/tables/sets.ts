// WHAT STANDS ON EACH TABLE (round 43). Table space: x to the right, y up off the boards, z toward the unit; the top runs
// from z -0.36 to 0.36 and off both sides, a rack stands behind it where the things that can be made hang. Big surfaces
// are painted here (fpTex), the tools of the trade are Blender models (tools/blender/fam_build.py, set_*) and items.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/modelBuilder';
import { blBuild } from '../../items/glbModels';
import { fpMat, fpGlow, makeItemObj, fitItemObj } from '../fpKit';
import { itemModelPending, loadItemModel } from '../../items/glbModels';
import { pixMat, type TexKind, type PixMatOpts } from '../fpTex';
import { ink, shade, shadowBlob, WorkLamp } from '../fpScene';
import { Shape } from '../shapes';
import type { Kind, Move } from './kinds';

export interface SetUp {
  g: THREE.Group; kind: Kind; lamps: WorkLamp[];
  /** where a move is made (default the middle of the mat) */
  at: Partial<Record<Move, THREE.Vector3>>;
  /** moving parts of the tools */
  part: Record<string, THREE.Object3D>;
  /** the rack: middle, how far apart, how many across; `tone` holds back what hangs right under the lamp */
  rack: { y: number; dy: number; dx: number; z: number; nx: number; ny: number; x?: number; lie?: boolean; tone?: number };
  tick?: (t: number, dt: number) => void;
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** a Blender model (or one part of it) as a mesh in the close-up's material */
export function bl(name: string, part?: string, glow = 0): THREE.Mesh {
  const mb = new ModelBuilder(); blBuild(mb, name, part, glow); const m = new THREE.Mesh(mb.build(), glow ? fpGlow() : fpMat()); m.castShadow = !glow; m.receiveShadow = true; return m;
}

class Dress {
  g = new THREE.Group(); part: Record<string, THREE.Object3D> = {}; private sh = new Map<string, { s: Shape; k: TexKind; o?: PixMatOpts }>();
  /** a painted surface to add shapes to */
  s(k: TexKind, uv = 5, o?: PixMatOpts): Shape { const id = k + uv + JSON.stringify(o ?? ''); let e = this.sh.get(id); if (!e) this.sh.set(id, (e = { s: new Shape(uv), k, o })); return e.s; }
  put(o: THREE.Object3D, x: number, y: number, z: number, yaw = 0, s = 1, blob = 0) { const g = new THREE.Group(); g.add(o); g.position.set(x, y, z); g.rotation.y = yaw; g.scale.setScalar(s); this.g.add(g); if (blob) { const b = shadowBlob(blob, blob * 0.7, 0.5); b.position.set(x, y + 0.0016, z); this.g.add(b); } return g; }
  /** a tool model with its named moving parts kept apart */
  tool(name: string, parts: string[], x: number, y: number, z: number, yaw = 0, s = 1, blob = 0, glow?: string) {
    const g = new THREE.Group(); if (!parts.length && !glow) g.add(bl(name)); else { g.add(bl(name, 'main')); for (const p of parts) { const m = bl(name, p); g.add(m); this.part[p] = m; } if (glow) { const m = bl(name, glow, 1); g.add(m); this.part[name + '_glow'] = m; } }
    this.part[name] = this.put(g, x, y, z, yaw, s, blob); return this.part[name];
  }
  item(key: string, x: number, y: number, z: number, size: number, yaw = 0, stand = false) {
    const o = makeItemObj(key), g = this.put(o.outer, x, y, z, yaw);
    const fit = () => { fitItemObj(o, 0, size, size, size, 3); o.outer.position.set(0, 0, 0); if (stand) { o.outer.rotateX(-Math.PI / 2); return; } g.remove(o.outer); o.outer.position.y = -new THREE.Box3().setFromObject(o.outer).min.y; g.add(o.outer); };
    fit(); if (itemModelPending(key)) void loadItemModel(key).then(fit); return g; // (its real model may still be on its way: it is fitted anew)
  }
  done(kind: Kind, r: Partial<SetUp> & { lamp: [THREE.Vector3, THREE.Vector3, number, number][] }): SetUp {
    for (const { s, k, o } of this.sh.values()) this.g.add(new THREE.Mesh(s.build(), pixMat(k, o)));
    ink(this.g, 0.0024); shade(this.g);
    const lamps = r.lamp.map(([a, b, c, i], n) => new WorkLamp(this.g, a, b, { color: c, intensity: i, angle: 1.05, dist: 4, shadow: n === 0, mapSize: 1024 }));
    for (const l of lamps) l.spot.decay = 0.6; // (a soft fall-off: what hangs close to the lamp is not burnt out by it)
    return { g: this.g, kind, lamps, at: r.at ?? {}, part: this.part, rack: r.rack ?? { y: 0.415, dy: 0.2, dx: 0.225, z: -0.29, nx: 5, ny: 2 }, tick: r.tick };
  }
}
/** a rack's frame: posts, a top rail, a shelf along it with things on */
function frame(d: Dress, wood: TexKind, tint: number, back: TexKind, btint: number, uv = 5) {
  const f = d.s(wood, 4), b = d.s(back, uv);
  for (const x of [-1.16, 1.16]) f.box(x, 0, -0.37, 0.08, 0.66, 0.06, tint, 0.008);
  f.box(0, 0.62, -0.37, 2.4, 0.045, 0.06, tint, 0.006); f.box(0, 0, -0.355, 2.3, 0.035, 0.05, tint, 0.006); b.box(0, 0.03, -0.385, 2.3, 0.6, 0.014, btint, 0.002);
}
/** pegs the made things hang from */
function pegs(d: Dress, k: TexKind = 'brass', x0 = 0, dx = 0.225, nx = 5, y0 = 0.505, dy = 0.2) { const p = d.s(k, 8); for (let r = 0; r < 2; r++) for (let i = 0; i < nx; i++) { const x = x0 + (i - (nx - 1) / 2) * dx, y = y0 - r * dy; p.rod([x, y, -0.376], [x, y + 0.006, -0.315], 0.0045, 0xffffff, 6); p.dome(x, y + 0.006, -0.313, 0.008, 0xffffff); } }

const board = (d: Dress, k: TexKind, tints: number[], uv = 2.3) => { const s = d.s(k, uv), n = tints.length, w = 0.74 / n; for (let i = 0; i < n; i++) s.jbox(0, -0.06, -0.37 + w * (i + 0.5), 2.7, 0.06, w - 0.002, tints[i], 0.0022, 11 + i); };

function wood(): SetUp {
  const d = new Dress(); board(d, 'bench', [0xffffff, 0xf4e6d6, 0xe6d6c4]); frame(d, 'plank', 0xe8d8c0, 'pegboard', 0xffffff); pegs(d, 'steel');
  d.s('steel', 6).box(0, -0.07, 0.374, 2.7, 0.075, 0.012, 0xd8d8d0, 0.003);
  d.tool('set_vise', ['jaw', 'bar'], -0.42, 0, 0.02, 0.5, 1.45, 0.34); d.tool('set_bins', [], -0.86, 0.045, -0.3, 0.1, 1.05); d.tool('set_lamp', [], 0.93, 0, -0.16, 2.9, 1.25, 0.24, 'glow');
  d.item('saw', -0.98, 0.35, -0.33, 0.34, 0, true); d.item('hammer', 0.62, 0.0, -0.17, 0.25, 0.7); d.item('pliers', 0.72, 0, 0.14, 0.17, -0.5); d.item('screwdriver', 0.52, 0, 0.24, 0.17, 1.9); d.item('tape_measure', 0.9, 0, 0.12, 0.09, 0.4); d.item('glue', -0.62, 0, -0.24, 0.12, 0.2); d.item('nails', 0.5, 0, -0.27, 0.11, 0.3);
  const st = d.s('steel', 6), h = d.s('handle', 9), g = d.s('galv', 6);
  for (let i = 0; i < 4; i++) { const x = 0.7 + i * 0.07, l = 0.15 + i * 0.028; st.box(x, 0.52 - l, -0.366, 0.018, l, 0.006, 0xffffff, 0.002); st.ring(x, 0.53, -0.363, 0.016, 0.006, 0xffffff, 8); st.ring(x, 0.51 - l, -0.363, 0.018, 0.007, 0xffffff, 8); }
  for (let i = 0; i < 3; i++) { h.box(1.0 + (i - 1) * 0.045, 0.4, -0.35, 0.022, 0.1, 0.022, [0xe05038, 0xf0b030, 0x4a90d0][i], 0.006); st.cyl(1.0 + (i - 1) * 0.045, 0.27, -0.35, 0.0045, 0.13, 0xffffff, 6); }
  g.lathe(0.36, 0, -0.27, [[0, 0], [0.045, 0], [0.047, 0.005], [0.047, 0.08], [0.05, 0.085], [0, 0.085]], 0xffffff, 10);
  for (let i = 0; i < 12; i++) st.rod([0.36 + Math.sin(i * 2.3) * 0.028, 0.06, -0.27 + Math.cos(i * 1.7) * 0.028], [0.36 + Math.sin(i * 2.3) * 0.036, 0.105 + (i % 3) * 0.007, -0.27 + Math.cos(i * 1.7) * 0.036], 0.003, 0xc8c8c0, 4);
  const dust = d.s('plank', 9, { color: 0xfff0d0 });
  for (let i = 0; i < 110; i++) { const a = i * 2.39996, r = Math.sqrt(i / 110) * 0.2; dust.gem(-0.36 + Math.cos(a) * r * 1.4, 0.002, 0.1 + Math.sin(a) * r * 0.8, 0.004 + (i % 4) * 0.0016, i % 3 ? 0xf6e2b8 : 0xdcbc8c, 0.4, i, [1.5, 0.35, 1.1]); }
  for (let i = 0; i < 16; i++) dust.lathe(-0.2 + Math.sin(i * 4.1) * 0.55, 0.004, 0.14 + Math.cos(i * 2.7) * 0.2, [[0.005, 0], [0.015, 0.004], [0.007, 0.01]], 0xffeec8, 6, [Math.PI / 2, i, 0.3]);
  return d.done('wood', { at: { saw: V(-0.38, 0.27, 0.05), file: V(-0.38, 0.27, 0.05), hone: V(0, 0.02, 0.08) }, lamp: [[V(0.62, 0.62, 0.12), V(-0.1, 0, 0.02), 0xffd08a, 11], [V(-1.0, 0.75, 0.3), V(-0.2, 0.1, -0.1), 0xffe6c0, 5]] });
}

function sew(): SetUp {
  const d = new Dress(); board(d, 'plank', [0xffe2b8, 0xf8d8ac, 0xf0cc9e]); frame(d, 'plank', 0xd8b080, 'burlap', 0xf2dcc0, 4); pegs(d, 'brass', -0.04, 0.195, 4, 0.54, 0.19);
  // a brass rule let into the front edge
  const br = d.s('brass', 8); br.box(0, 0.0005, 0.345, 2.6, 0.002, 0.03, 0xffffff, 0.0008); const bk = d.s('rubber', 8); for (let i = -60; i <= 60; i++) bk.box(i * 0.02, 0.0026, 0.345 - (i % 5 ? 0.004 : 0), 0.0016, 0.0008, i % 5 ? 0.01 : 0.02, 0x201810, 0.0002);
  d.tool('set_sew', ['wheel', 'needle'], 0.55, 0, -0.1, 0, 1.6, 0.6); d.tool('set_rolls', [], -0.8, 0, -0.14, 0.25, 1.35, 0.5); d.tool('set_spools', [], 0.98, 0, -0.2, -0.3, 1.2, 0.4); d.tool('set_lamp', [], -0.7, 0, -0.24, 0.9, 1.15, 0.2, 'glow');
  d.item('scissors', 0.72, 0, 0.18, 0.2, 0.6); d.item('sewing_kit', -0.9, 0, 0.2, 0.15, 0.5); d.item('chalk', 0.55, 0, 0.27, 0.06, 1.1); d.item('tape_measure', 0.9, 0, 0.2, 0.09, 0.2);
  // a tomato pin cushion, bunting of swatches on the board, folded cloth
  const fe = d.s('felt', 6), st = d.s('steel', 6); fe.gem(-0.6, 0.026, 0.06, 0.045, 0xe04838, 0.05, 4, [1, 0.7, 1]); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.012 + (i % 4) * 0.007, x = -0.6 + Math.cos(a) * r, z = 0.06 + Math.sin(a) * r; st.rod([x, 0.045, z], [x + Math.cos(a) * 0.012, 0.085 + (i % 3) * 0.006, z + Math.sin(a) * 0.012], 0.0014, 0xffffff, 4); fe.gem(x + Math.cos(a) * 0.012, 0.087 + (i % 3) * 0.006, z + Math.sin(a) * 0.012, 0.0055, [0xf8d040, 0x50b0e8, 0xf4f0e0, 0x70d070][i % 4], 0.1, i); }
  const cv = d.s('canvas', 6); [0x4a90b8, 0xe0a040, 0xc85a4a, 0x7aa860].forEach((c, i) => { cv.jbox(0.75 + i * 0.1, 0.4 - (i % 2) * 0.05, -0.37, 0.085, 0.13, 0.006, c, 0.004, i + 2, [0, 0, (i - 1.5) * 0.05]); cv.jbox(-1.0, 0.0 + i * 0.022, 0.02, 0.24, 0.022, 0.16, [0xe8d8b8, 0x5a88b0, 0xc86a50, 0x86a868][i], 0.004, i + 9, [0, 0.2 + i * 0.04, 0]); });
  for (let i = 0; i < 9; i++) d.s('handle', 9).cyl(-0.98 + (i % 5) * 0.075, i < 5 ? 0.5 : 0.36, -0.35, 0.02, 0.055, [0xd84a3a, 0x3a88c8, 0xe8b838, 0x58a058, 0xe8e0d0, 0x8a58a8, 0xe07838, 0x38a0a0, 0x504840][i], 8);
  const m = d.part.set_sew, w = d.part.wheel;
  // the wheel turns about its own shaft
  const sh = new THREE.Group(); w.parent!.add(sh); sh.position.set(0.186, 0.25, 0); w.position.set(-0.186, -0.25, 0); sh.add(w); d.part.wheel = sh; void m;
  return d.done('sew', { rack: { x: -0.04, y: 0.45, dy: 0.19, dx: 0.195, z: -0.29, nx: 4, ny: 2, tone: 0.6 }, at: { stitch: V(0.55 - 0.137 * 1.6, 0.012, -0.1), cut: V(-0.1, 0.004, 0.1), rip: V(-0.1, 0.02, 0.1) }, lamp: [[V(-0.4, 0.6, 0), V(0.1, 0, 0.05), 0xffd694, 8.4], [V(0.8, 0.8, 0.35), V(0.2, 0, -0.1), 0xffeacc, 5.5]] });
}

function med(): SetUp {
  const d = new Dress(); const en = d.s('enamelTop', 1.5); en.jbox(0, -0.05, 0, 2.7, 0.05, 0.74, 0xb0bac8, 0.001, 3); d.s('stainless', 4).box(0, -0.055, 0.374, 2.7, 0.06, 0.012, 0xffffff, 0.003);
  frame(d, 'stainless', 0xffffff, 'tile', 0x6fb8a8, 4); pegs(d, 'chrome', 0.08, 0.215);
  d.tool('set_bottles', [], -0.86, 0.02, -0.3, 0.12, 1.3); d.tool('set_burner', [], 0.0, 0, -0.16, 0.5, 1.25, 0.22); d.tool('set_mortar', ['bowl', 'pestle'], -0.42, 0, 0.06, 0, 1.5, 0.26); d.tool('set_tray', [], 0.6, 0, 0.12, 0.12, 1.25, 0.42); d.tool('set_lamp', [], 0.98, 0, -0.2, 2.8, 1.2, 0.2, 'glow');
  d.part.pestle.position.set(0.02, 0.02, 0); d.part.pestle.rotation.z = -0.5;
  d.item('scalpel', 0.52, 0.026, 0.1, 0.15, 1.2); d.item('syringe', 0.62, 0.026, 0.15, 0.15, 1.5); d.item('bandage', 0.72, 0.026, 0.09, 0.08, 0.4); d.item('disinfectant', -0.72, 0, 0.16, 0.15, 0.3); d.item('painkillers', -0.94, 0, 0.18, 0.1, -0.4);
  // a rack of tubes in five colours
  const w = d.s('plank', 6), g = d.s('chrome', 6, { transparent: true, opacity: 0.35, metal: 0 }); w.box(0.62, 0.0, -0.2, 0.36, 0.016, 0.08, 0xe8c898, 0.004); w.box(0.62, 0.07, -0.2, 0.36, 0.014, 0.08, 0xe8c898, 0.004); for (const x of [0.45, 0.79]) w.box(x, 0, -0.2, 0.016, 0.08, 0.08, 0xd8b888, 0.004);
  const liq = d.s('felt', 4, { glow: 0 }); [0xe84a5a, 0x40b8e8, 0x80d850, 0xf0c030, 0xb060e0, 0xf08030].forEach((c, i) => { const x = 0.485 + i * 0.054; g.cyl(x, 0.01, -0.2, 0.017, 0.15, 0xe8f8ff, 8); liq.cyl(x, 0.012, -0.2, 0.0135, 0.06 + (i * 37 % 5) * 0.011, c, 8); });
  // a red cross tin, gauze rolls, cotton in a jar
  const re = d.s('enamelRed', 5), cr = d.s('enamelCream', 5); cr.jbox(-1.02, 0, -0.04, 0.2, 0.1, 0.14, 0xffffff, 0.002, 6); re.box(-1.02, 0.03, 0.033, 0.06, 0.018, 0.004, 0xff6a5a, 0.001); re.box(-1.02, 0.009, 0.033, 0.018, 0.06, 0.004, 0xff6a5a, 0.001);
  const rg = d.s('rag', 6); for (let i = 0; i < 4; i++) { rg.cyl(0.9 + (i % 2) * 0.07, i > 1 ? 0.056 : 0, 0.02 + (i > 1 ? 0.0 : (i % 2) * 0.03), 0.032, 0.055, 0xffffff, 10); }
  // the flame
  const fl = new THREE.Mesh(new Shape(4).lathe(0, 0, 0, [[0, 0], [0.012, 0.012], [0.014, 0.026], [0.006, 0.058], [0, 0.072]], 0xffffff, 6).build(), new THREE.MeshBasicMaterial({ color: 0x58b8ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
  const fi = new THREE.Mesh(new Shape(4).lathe(0, 0, 0, [[0, 0], [0.006, 0.008], [0.007, 0.018], [0, 0.04]], 0xffffff, 6).build(), new THREE.MeshBasicMaterial({ color: 0xeafcff, transparent: true, opacity: 0.95, depthWrite: false })); const f = new THREE.Group(); f.add(fl, fi); f.position.set(0.03, 0.118, 0.02); d.part.set_burner.add(f); d.part.flame = f; f.userData.noInk = fl.userData.noInk = fi.userData.noInk = true;
  return d.done('med', { rack: { x: 0.08, y: 0.415, dy: 0.2, dx: 0.215, z: -0.29, nx: 5, ny: 2 }, at: { grind: V(-0.42, 0.06, 0.06), pour: V(0.02, 0.0, 0.1), stir: V(0.02, 0.0, 0.1), wrap: V(0.05, 0.03, 0.12), cut: V(0.05, 0.004, 0.1) }, tick: (t) => { f.scale.set(1 + Math.sin(t * 31) * 0.08, 1 + Math.sin(t * 23) * 0.14 + Math.sin(t * 57) * 0.06, 1); }, lamp: [[V(0.66, 0.66, 0.05), V(-0.05, 0, 0.05), 0xf2f8ff, 4.6], [V(-0.8, 0.8, 0.3), V(-0.2, 0, -0.1), 0xffe6c8, 3.4]] });
}

function elec(): SetUp {
  const d = new Dress(); board(d, 'masonite', [0xe8c89a, 0xdcb888], 3); frame(d, 'galv', 0xd8e0e8, 'pegboard', 0xb8c8d0); pegs(d, 'chrome', -0.085, 0.208);
  const mat = d.s('felt', 4, { color: 0x3aa878 }); mat.jbox(0, 0, 0.08, 1.0, 0.006, 0.44, 0xffffff, 0.001, 2); const ln = d.s('enamelCream', 4); for (let i = -9; i <= 9; i++) ln.box(i * 0.05, 0.0062, 0.08, 0.0012, 0.0006, 0.42, 0xd8fff0, 0.0002); for (let i = -4; i <= 4; i++) ln.box(0, 0.0062, 0.08 + i * 0.05, 0.96, 0.0006, 0.0012, 0xd8fff0, 0.0002);
  d.tool('set_bins', [], -0.92, 0.045, -0.3, 0.12, 1.15); d.tool('set_scope', [], 0.86, 0, -0.2, -0.35, 1.45, 0.4, 'screen'); d.tool('set_solder', ['iron'], -0.62, 0, -0.06, 0.25, 1.4, 0.3); d.tool('set_lens', ['head'], 0.57, 0, -0.21, -0.4, 1.35, 0.24, 'glow'); d.part.head.position.set(0.1, 0.31, 0.06); d.part.set_lens_glow.position.set(0.1, 0.31, 0.06);
  d.part.iron.position.set(0.105, 0.05, 0.03); d.part.iron.rotation.z = -0.35;
  d.item('screwdriver', 0.66, 0, 0.17, 0.17, 1.2); d.item('pliers', 0.8, 0, 0.1, 0.16, -0.3); d.item('multimeter', -0.92, 0, 0.12, 0.17, 0.35); d.item('duct_tape', 0.96, 0, 0.18, 0.1, 0.2);
  // coils of coloured wire on the board, resistors and valves spilled over the mat's corner, a circuit board
  const wr = d.s('rubber', 8, { color: 0xffffff }); [0xe04838, 0x3a90e0, 0xf0c030, 0x40b060].forEach((c, i) => { for (let k = 0; k < 3; k++) wr.ring(0.68 + (i % 2) * 0.13, 0.5 - Math.floor(i / 2) * 0.14, -0.36 + k * 0.007, 0.045 - k * 0.003, 0.0055, c, 12); });
  const cer = d.s('enamelCream', 6), st = d.s('chrome', 6); for (let i = 0; i < 9; i++) { const x = -0.4 + (i % 4) * 0.045, z = 0.23 + Math.floor(i / 4) * 0.03, a = i * 1.3; cer.capsule(x, 0.012, z, 0.006, 0.026, [0xe8c890, 0x70b8e0, 0xd86a4a][i % 3], [Math.PI / 2, 0, a]); st.rod([x - Math.sin(a) * 0.024, 0.011, z - Math.cos(a) * 0.024], [x + Math.sin(a) * 0.024, 0.011, z + Math.cos(a) * 0.024], 0.0014, 0xffffff, 4); }
  d.tool('set_tray', [], 0.6, 0, 0.0, 0.2, 0.7, 0.2);
  const scr = d.part.set_scope_glow;
  return d.done('elec', { rack: { x: -0.085, y: 0.415, dy: 0.2, dx: 0.208, z: -0.29, nx: 5, ny: 2 }, at: { solder: V(0, 0.02, 0.09), screw: V(0, 0.03, 0.09), pry: V(0, 0.03, 0.09) }, tick: (t) => { if (scr) scr.visible = Math.sin(t * 40) > -0.96; }, lamp: [[V(0.42, 0.62, 0.06), V(0, 0, 0.08), 0xf4f6ff, 10], [V(-0.9, 0.8, 0.3), V(-0.3, 0, -0.1), 0xffd8a0, 6]] });
}

function research(): SetUp {
  const d = new Dress(); board(d, 'handle', [0xf0c898, 0xe8bc8a, 0xdcae7c], 3); frame(d, 'plank', 0xc89868, 'burlap', 0xe8c898, 4);
  const bl0 = d.s('felt', 4, { color: 0x4a9a68 }); bl0.jbox(0, 0, 0.09, 0.9, 0.006, 0.44, 0xffffff, 0.001, 2); const le = d.s('leather', 5); for (const x of [-0.45, 0.45]) le.box(x, 0, 0.09, 0.05, 0.009, 0.45, 0xb87848, 0.002);
  d.tool('set_lens', ['head'], 0.47, 0, -0.24, -0.4, 1.35, 0.24, 'glow'); d.part.head.position.set(0.1, 0.31, 0.06); d.part.set_lens_glow.position.set(0.1, 0.31, 0.06); d.tool('set_micro', [], -0.66, 0, -0.12, 0.5, 1.6, 0.24); d.tool('set_tray', [], 0.72, 0, 0.12, -0.1, 1.35, 0.46); d.tool('set_lamp', [], 0.98, 0, -0.2, 2.8, 1.25, 0.2, 'glow'); d.tool('set_bottles', [], -1.0, 0.02, -0.3, 0.15, 1.15);
  d.item('notebook', -0.72, 0, 0.17, 0.24, 0.12); d.item('pencil', -0.55, 0, 0.2, 0.15, 0.5); d.item('tape_measure', 0.6, 0, -0.12, 0.09, 0.5); d.item('coffee_brewed', -0.98, 0, 0.1, 0.12, 0.3); d.item('specimen_jar', 0.62, 0, -0.28, 0.17, 0.3); d.item('glow_jar', 0.74, 0, -0.29, 0.15, 0.1);
  // the board behind: notes, drawings, red string between pins
  const pa = d.s('cardboard', 5, { color: 0xffffff }), pin = d.s('enamelRed', 6), tw = d.s('enamelRed', 9), pn = d.s('rubber', 5); const P: [number, number, number, number][] = [[0.72, 0.42, 0.13, 0.16], [0.92, 0.3, 0.15, 0.11], [1.04, 0.5, 0.11, 0.13], [0.72, 0.2, 0.12, 0.1]];
  P.forEach(([x, y, w, h], i) => { pa.jbox(x, y - h / 2, -0.372, w, h, 0.003, [0xfff4d8, 0xe0ecff, 0xfff0c8, 0xf4e8d0][i], 0.0015, i + 3, [0, 0, (i - 1.5) * 0.04]); for (let k = 0; k < 5; k++) pn.box(x - 0.01, y + h / 2 - 0.035 - k * 0.02, -0.3695, w * (0.7 - (k * 37 % 3) * 0.14), 0.004, 0.001, 0x3a4a6a, 0.0002); pin.dome(x, y + h / 2 - 0.012, -0.367, 0.009, 0xffffff, [0, 0, 0]); if (i) tw.rod([P[i - 1][0], P[i - 1][1] + P[i - 1][3] / 2 - 0.012, -0.363], [x, y + h / 2 - 0.012, -0.363], 0.002, 0xffffff, 4); });
  pegs(d, 'brass', -0.09, 0.18, 5);
  return d.done('research', { rack: { x: -0.09, y: 0.415, dy: 0.2, dx: 0.18, z: -0.29, nx: 5, ny: 2, tone: 0.68 }, at: { pry: V(0, 0.05, 0.09) }, lamp: [[V(0.66, 0.66, 0.05), V(0, 0, 0.06), 0xffd898, 10.5], [V(-0.8, 0.8, 0.3), V(-0.3, 0, -0.1), 0xe8f0ff, 5.5]] });
}

/** the mat: a canvas roll unrolled on the carpet, loops and pockets sewn along its far half */
function mat(): SetUp {
  const d = new Dress(), c = d.s('canvas', 3.4), h = d.s('tarp', 4), le = d.s('leather', 5), br = d.s('brass', 8);
  c.jbox(0, 0, 0, 1.72, 0.012, 0.86, 0xd8d4c0, 0.003, 5); h.box(0, 0.0, -0.44, 1.76, 0.014, 0.05, 0x9ab070, 0.004); h.box(0, 0.0, 0.44, 1.76, 0.014, 0.05, 0x9ab070, 0.004); for (const x of [-0.87, 0.87]) h.box(x, 0, 0, 0.04, 0.014, 0.92, 0x9ab070, 0.004);
  // the far end still curls; two straps
  c.cyl(-0.9, 0.05, 0, 0.0, 0.0001, 0xffffff, 6); h.capsule(0, 0.04, -0.5, 0.045, 1.74, 0xa8bc7c, [0, 0, Math.PI / 2]); for (const x of [-0.55, 0.55]) { le.box(x, 0.004, -0.02, 0.05, 0.014, 0.99, 0xc88850, 0.003); le.ring(x, 0.04, -0.5, 0.05, 0.012, 0xc88850, 10, [0, Math.PI / 2, 0]); br.ring(x, 0.022, 0.4, 0.024, 0.005, 0xffffff, 6, [Math.PI / 2, 0, 0]); }
  // the pocket strip where the things lie: dark felt, sewn down in a dozen squares, a leather lip on each
  const fe = d.s('felt', 4, { color: 0x4a6a58 }), st = d.s('burlap', 9); fe.jbox(0, 0.012, -0.235, 1.26, 0.006, 0.43, 0xffffff, 0.002, 4); for (let r = 0; r < 3; r++) le.jbox(0, 0.017, -0.445 + r * 0.208, 1.27, 0.005, 0.013, 0xb87844, 0.001, r + 2); for (let i = 0; i <= 6; i++) le.box((i - 3) * 0.208, 0.017, -0.235, 0.008, 0.005, 0.41, 0xb87844, 0.001);
  for (let i = 0; i < 44; i++) st.box(-0.6 + i * 0.028, 0.0185, -0.028, 0.014, 0.001, 0.003, 0xfff0c0, 0.0003);
  d.item('knife_hunting', 0.72, 0.014, -0.06, 0.24, 0.1); d.item('rope', -0.73, 0.014, -0.1, 0.2, 0.4); d.item('pliers', 0.74, 0.014, 0.2, 0.17, -0.4); d.item('matches', -0.76, 0.014, 0.14, 0.09, 0.5); d.item('needle', 0.67, 0.014, 0.33, 0.08, 0.9);
  d.tool('set_mortar', ['bowl', 'pestle'], -0.7, 0.012, 0.32, 0, 1.1, 0.2); d.part.pestle.position.set(0.02, 0.02, 0); d.part.pestle.rotation.z = -0.5;
  const la = d.item('lantern', 1.06, 0, -0.24, 0.42, 0.4, true); la.position.y = 0.2;
  return d.done('mat', { rack: { y: 0.03, dy: 0.208, dx: 0.208, z: -0.34, nx: 6, ny: 2, lie: true }, lamp: [[V(0.95, 0.75, -0.1), V(-0.1, 0, 0.05), 0xffdcaa, 12], [V(-0.8, 0.9, 0.5), V(0, 0, 0), 0xffe8c8, 6]] });
}

const MAKE: Record<Kind, () => SetUp> = { wood, sew, med, elec, research, mat, cook: wood };
const made = new Map<Kind, SetUp>();
export function setFor(k: Kind): SetUp { let s = made.get(k); if (!s) made.set(k, (s = MAKE[k]())); return s; }
