// THE WORK IN HAND (round 43): what is being made, drawn first as the blueprint's outline, then built part by part out
// of the real model as the moves are done (the same splitting build mode uses, src/build/bp/parts.ts); and the piece of
// raw stuff the first move is made on.
import * as THREE from 'three';
import { itemGeometry } from '../../items/itemMeshes';
import { worldMaterial } from '../../gfx/materials';
import { itemParts, type Part } from '../../build/bp/parts';
import { makeItemObj, fitItemObj, standUp, fpMat, type ItemObj } from '../fpKit';

const lineM = new THREE.LineBasicMaterial({ color: 0xf2f9ff, toneMapped: false }), faint = new THREE.LineBasicMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.75, toneMapped: false });
let washM: THREE.MeshLambertMaterial | null = null;
const wash = () => { if (!washM) { const w = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); w.needsUpdate = true; washM = worldMaterial({ noVis: true, noFog: true, noGrid: true, transparent: true, opacity: 0.38, bldTag: 'craftInk' } as never) as THREE.MeshLambertMaterial; washM.map = w; washM.color.setHex(0x4f8fe0); washM.depthWrite = false; } return washM; };
const edges = new Map<string, THREE.EdgesGeometry>();
/** turn an item model to blueprint: white edges and a thin blue wash (missing parts, things not yet makeable) */
export function inkItem(key: string, soft = false): ItemObj {
  const o = makeItemObj(key, fpMat()), g = itemGeometry(key); if (!o.mesh || !g) return o;
  let e = edges.get(key); if (!e) edges.set(key, (e = new THREE.EdgesGeometry(g, 30)));
  const l = new THREE.LineSegments(e, soft ? faint : lineM); l.position.copy(o.mesh.position); l.raycast = () => {}; o.mesh.parent!.add(l); o.mesh.material = wash(); o.mesh.castShadow = false; o.mesh.userData.ink = true; return o;
}

interface Fly { m: THREE.Mesh; p: Part; t: number; dur: number; from: THREE.Vector3; ax: THREE.Vector3; spin: number }
const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _w = new THREE.Vector3();
export class Work {
  readonly g = new THREE.Group(); readonly ghost: ItemObj; private real: THREE.Mesh[] = []; private parts: Part[] = []; private fly: Fly[] = []; private shown = 0; locked = 0; bump = 0; private bv = 0;
  /** `size` = how big it lies on the table */
  constructor(readonly key: string, size = 0.32) {
    this.ghost = inkItem(key); fitItemObj(this.ghost, 0, size, size, size * 0.8, 4); standUp(this.ghost); this.g.add(this.ghost.outer);
    const b = new THREE.Box3().setFromObject(this.ghost.outer); this.ghost.outer.position.y -= b.min.y; this.h = b.max.y - b.min.y; this.w = b.max.x - b.min.x; this.d = b.max.z - b.min.z;
    const gm = this.ghost.mesh;
    if (gm && itemGeometry(key)) { this.parts = itemParts(key); for (const p of this.parts) { const m = new THREE.Mesh(p.geo, fpMat()); m.visible = false; m.castShadow = m.receiveShadow = true; m.position.copy(gm.position); gm.parent!.add(m); this.real.push(m); } }
  }
  /** how tall, wide and deep it lies */
  h = 0.1; w = 0.2; d = 0.2;
  get n() { return this.parts.length; }
  /** bring in parts until `k` of it stands; they come from `from` (this group's space) */
  to(k: number, from: THREE.Vector3): number {
    const want = Math.min(this.parts.length, Math.round(k * this.parts.length)); let c = 0; const mid = this.real[0]?.parent; if (!mid) return 0; mid.updateWorldMatrix(true, false); this.g.updateWorldMatrix(true, false);
    while (this.shown < want) { const p = this.parts[this.shown], m = this.real[this.shown++]; const f = mid.worldToLocal(this.g.localToWorld(_v.copy(from))).clone().sub(m.position).sub(p.c); m.visible = true; this.fly.push({ m, p, t: -c * 0.07, dur: 0.34, from: f, ax: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), spin: 5 + Math.random() * 5 }); c++; }
    return c;
  }
  /** the whole thing is real: the drawing goes */
  whole() { const g = this.ghost.mesh; if (g) { g.visible = false; g.parent!.children.forEach((c) => { if ((c as THREE.LineSegments).isLineSegments) c.visible = false; }); } for (const m of this.real) m.visible = true; if (!this.real.length && g) g.visible = true; }
  /** parts landing this frame (world points) come back through `on` */
  update(dt: number, on: (p: THREE.Vector3) => void) {
    this.bv += (-this.bump * 260 - this.bv * 16) * dt; this.bump += this.bv * dt; this.g.scale.set(1 + this.bump * 0.5, 1 - this.bump, 1 + this.bump * 0.5);
    for (let i = this.fly.length - 1; i >= 0; i--) {
      const f = this.fly[i]; f.t += dt; const k = Math.max(0, Math.min(1, f.t / f.dur)), e = 1 - (1 - k) ** 3, base = this.ghost.mesh!.position; f.m.visible = f.t >= 0;
      _q.setFromAxisAngle(f.ax, (1 - e) * f.spin); const c = f.p.c; f.m.quaternion.copy(_q); f.m.position.copy(base).add(_w.copy(c)).sub(_v.copy(c).applyQuaternion(_q)).addScaledVector(f.from, 1 - e);
      if (k >= 1) { f.m.quaternion.identity(); f.m.position.copy(base); this.fly.splice(i, 1); this.locked++; this.bv += 1.4; on(f.m.localToWorld(_v.copy(c)).clone()); }
    }
  }
  hit(k = 1) { this.bv += 2.2 * k; }
  get flying() { return this.fly.length; }
}
