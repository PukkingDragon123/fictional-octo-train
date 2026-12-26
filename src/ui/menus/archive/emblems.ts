// THE BRANCHES (round 43): seven emblems on one chain down the web's outer edge, each a thing that stands for its branch.
// The one the web is turned to burns and turns; one with something to claim rattles.
import * as THREE from 'three';
import { loadProp } from '../props/glb';
import { BRANCHES, BRANCH_COL, type Branch } from './branches';
import type { Glows } from './glows';
import type { Line } from './cables';
import { nodeU, webTree, type NodeU } from './webmat';

const EXT = import.meta.env.VITE_SANDBOXED ? '.glb.txt' : '.glb', B = import.meta.env.BASE_URL, X = 0.9, Y0 = 0.7, DY = 0.262;
interface E { k: Branch; g: THREE.Group; o: THREE.Object3D | null; u: NodeU; az: number; wz: number; turn: number; big: number; lit: number; y: number; col: THREE.Color; p: THREE.Vector3 }
export class Emblems {
  readonly g = new THREE.Group(); private es: E[] = []; on: Branch = 'unit'; hover: Branch | '' = ''; call = new Set<Branch>(); private chain: Line = { a: new THREE.Vector3(), b: new THREE.Vector3(), kind: 2, r: 0.01, col: new THREE.Color(), la: 0.5, lb: 0.5, cur: 0, run: 1, from: 0, fa: 1, fb: 1, seed: 0, sag: 0, sway: 0 }; private hx = 1; private hy = 1; dead = false;
  constructor(low: boolean) { BRANCHES.forEach((b, i) => { const g = new THREE.Group(), e: E = { k: b.key, g, o: null, u: nodeU(), az: 0, wz: 0, turn: 0, big: 1, lit: 0.4, y: Y0 - i * DY, col: new THREE.Color(BRANCH_COL[b.key]), p: new THREE.Vector3() }; this.g.add(g); this.es.push(e); loadProp(`${B}models/tree/em_${b.key}${EXT}`, low).then((m) => { if (this.dead) return; webTree(m, e.u); m.position.y = -0.5; g.add(m); e.o = m; }).catch((x) => console.warn('[archive] emblem', b.key, x)); }); }
  tick(dt: number, t: number, hx: number, hy: number, dist: number, acc: THREE.Vector3, G: Glows, ox: number, oy: number, fade: number) {
    this.hx = hx; this.hy = hy; for (const e of this.es) {
      const on = e.k === this.on, hv = e.k === this.hover, cl = this.call.has(e.k); e.wz += (-e.az * 40 - e.wz * 2.4 - acc.x * 2 + Math.sin(t * 0.9 + e.y * 9) * 0.5 + (cl && Math.sin(t * 2 + e.y * 7) > 0.8 ? Math.sin(t * 60) * 30 : 0)) * dt; e.az = Math.max(-0.8, Math.min(0.8, e.az + e.wz * dt)); e.big += ((on ? 1.3 : hv ? 1.16 : 1) - e.big) * (1 - Math.exp(-9 * dt)); e.lit += ((on ? 1.25 : hv ? 1.0 : 0.62) - e.lit) * (1 - Math.exp(-9 * dt)); e.turn += on ? dt * 0.7 : (Math.round(e.turn / 6.2832) * 6.2832 + 0.35 * Math.sin(t * 0.4 + e.y * 5) - e.turn) * (1 - Math.exp(-3 * dt));
      const s = 0.105 * hy * e.big; e.g.position.set(X * hx, e.y * hy, -dist + 0.06); e.g.scale.setScalar(s * 1.35); e.g.rotation.z = e.az; if (e.o) e.o.rotation.y = e.turn; e.u.uLit.value = e.lit * fade; e.u.uFade.value = fade; e.u.uRim.value.copy(e.col).multiplyScalar(on ? 0.9 : 0.35); e.p.copy(e.g.position); if (on || cl) G.put(X * hx - ox, e.y * hy - oy - s * 0.65, -0.05, s * 4.2, e.col, (on ? 0.34 : 0.16 + 0.14 * Math.sin(t * 4)) * fade);
    }
  }
  /** the chain they hang on, in the web's own frame */
  line(ox: number, oy: number, dist: number): Line { const l = this.chain; l.a.set(X * this.hx - ox, 1.2 * this.hy - oy, 0.02); l.b.set(X * this.hx - ox, -1.2 * this.hy - oy, 0.02); void dist; return l; }
  pick(nx: number, ny: number): Branch | '' { if (Math.abs(nx - X) > 0.075) return ''; const e = this.es.find((q) => ny < q.y + 0.03 && ny > q.y - DY + 0.03); return e?.k ?? ''; }
  /** under each: where its name goes (0..1 across and down) */
  spots(): { k: Branch; x: number; y: number }[] { return this.es.map((e) => ({ k: e.k, x: (X + 1) / 2, y: (1 - (e.y - 0.105 * 1.35 * e.big - 0.012)) / 2 })); }
  dispose() { this.dead = true; this.g.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m?.userData.own) m.dispose(); }); }
}
