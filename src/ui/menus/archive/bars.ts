// THE HEADER AND THE FOOTER (round 49): two girders across the screen. From the upper one hang a turning medal with the
// branch's emblem, its name, and the two counters in their cases; on the lower one stand the seven branches' own emblems
// and the way out. Behind the tree turns the Institute's great wheel.
import * as THREE from 'three';
import { BRANCHES, BRANCH_COL, type Branch } from './branches';
import type { Board } from './board';
import type { Iron, Many } from './iron';
import { look, nodeMat, nodeModel, type Look } from './nodes';
import { RAMP, Type } from './type';

const Z = 92, M = new THREE.Matrix4(), PITCH = 114;
interface Tab { k: Branch; g: THREE.Group; in: THREE.Group; look: Look; name: Type; big: number; hop: number; vh: number; yaw: number }
export class Bars {
  readonly top = new THREE.Group(); readonly foot = new THREE.Group(); private beam: Many | null = null; private lip: Many | null = null; private medal: THREE.Group | null = null; private em = new THREE.Group(); private emLook = look(); private emKey = ''; readonly name = new Type({ px: 2.6, ramp: RAMP.gold, align: 'l', deep: 2.4 }); readonly tabs: Tab[] = []; readonly cases: THREE.Group[] = []; private wheels: { g: THREE.Object3D; s: number }[] = []; private dead = false; seen = 0; private flip = 0;
  constructor(readonly bd: Board) {
    bd.g.add(this.top, this.foot); this.top.add(this.em, this.name); for (const b of BRANCHES) { const g = new THREE.Group(), i = new THREE.Group(), l = look(), name = new Type({ px: 1.5, ramp: RAMP.cream, align: 'c', deep: 1.4 }).say(b.name); g.add(i, name); this.foot.add(g); this.tabs.push({ k: b.key, g, in: i, look: l, name, big: 1, hop: 0, vh: 0, yaw: 0 }); nodeModel('b_' + b.key).then((m) => { if (this.dead) return; const o = new THREE.Mesh(m.geo, nodeMat(m.map, m.mr, l)); o.scale.setScalar(Math.min(42, 23 / m.r)); i.add(o); }).catch((e) => console.warn('[archive] emblem', b.key, e)); }
  }
  dress(I: Iron) {
    this.beam = I.many('beam', 20); this.lip = I.many('lip', 20); this.top.add(this.beam.g); this.foot.add(this.lip.g); this.medal = I.one('medal'); this.medal.scale.setScalar(0.7); this.top.add(this.medal); for (let i = 0; i < 2; i++) { const c = I.one('box'); c.scale.setScalar(0.96); this.top.add(c); this.cases.push(c); }
    // the great wheel, and a smaller one that it drives
    const wheel = (k: string, r: number, x: number, y: number, s: number) => { const g = I.one(k); g.scale.setScalar(r / 100); g.userData.at = [x, y]; g.position.z = -320; this.bd.back.add(g); this.wheels.push({ g, s }); }; wheel('wheel', 430, 0.45, 0.52, 0.018); wheel('pinion', 236, 0.93, 0.27, -0.033); this.lay();
  }
  lay() {
    const b = this.bd; b.at(0, 0, Z, this.top); b.at(0, -b.H, Z, this.foot); if (!this.beam || !this.lip) return; const n = Math.min(20, Math.ceil(b.W / 160) + 1); for (let i = 0; i < n; i++) { M.makeScale(1000, 1000, 1000).setPosition(80 + i * 160, -21, 0); this.beam.at(i, M); this.beam.light(i, 0, 0, 0, 0.9); M.makeScale(1000, 1000, 1000).setPosition(80 + i * 160, 4, 0); this.lip.at(i, M); this.lip.light(i, 0, 0, 0, 0.9); } this.beam.done(n); this.lip.done(n);
    this.medal!.position.set(50, -42, 10); this.em.position.set(50, -42, 20); this.name.position.set(98, -4, 0); this.cases.forEach((c, i) => c.position.set(b.W - 90 - i * 172, -31, 8)); this.tabs.forEach((t, i) => t.g.position.set(b.W / 2 + (i - 3) * PITCH, 0, 0)); for (const w of this.wheels) { const [x, y] = w.g.userData.at as number[]; w.g.position.x = b.W * x; w.g.position.y = -b.H * y; }
  }
  /** the branch that is up */
  set(k: Branch) { if (this.emKey === k) return; this.emKey = k; this.flip = 1; this.name.say(BRANCHES.find((b) => b.key === k)!.name); this.name.u.uIn.value = 0; nodeModel('b_' + k).then((m) => { if (this.dead || this.emKey !== k) return; this.em.clear(); const o = new THREE.Mesh(m.geo, nodeMat(m.map, m.mr, this.emLook)); o.scale.setScalar(Math.min(40, 22 / m.r)); this.em.add(o); }).catch(() => undefined); }
  /** the branch under a point of the screen */
  at = (nx: number, ny: number): Branch | '' => { const b = this.bd, x = ((nx + 1) / 2) * b.W, y = ((1 - ny) / 2) * b.H; if (y < b.H - 74) return ''; const i = Math.round((x - b.W / 2) / PITCH + 3); return Math.abs(x - b.W / 2 - (i - 3) * PITCH) < 38 ? this.tabs[i]?.k ?? '' : ''; };
  tabRect(i: number) { return { x: this.bd.W / 2 + (i - 3) * PITCH - 40, y: this.bd.H - 72, w: 80, h: 72 }; }
  tapped(k: Branch) { const t = this.tabs.find((q) => q.k === k); if (t) t.vh += 150; }
  tick(dt: number, t: number, on: Branch, hover: Branch | '', call: Set<Branch>) {
    this.seen = Math.min(1, this.seen + dt * 2); const d = (1 - this.seen) ** 3 * 90; this.set(on); if (this.medal) { this.medal.rotation.z = -t * 0.16; this.lay(); this.top.position.y += d; this.foot.position.y -= d; } this.flip *= Math.exp(-5 * dt); this.em.rotation.y = this.flip * 5 + Math.sin(t * 0.6) * 0.25; this.emLook.uLit.value = 1.15; this.emLook.uRim.value.setHex(BRANCH_COL[on]).multiplyScalar(0.8); this.name.u.uIn.value += dt; for (const w of this.wheels) w.g.rotation.z = t * w.s;
    this.tabs.forEach((q, i) => { const o = q.k === on, hv = q.k === hover, ca = call.has(q.k); q.vh += (-q.hop * 150 - q.vh * 8) * dt; q.hop += q.vh * dt; if (ca && Math.sin(t * 2 + i) > 0.86) q.vh += Math.sin(t * 60) * 500 * dt; q.big += ((o ? 1.18 : hv ? 1.1 : 0.94) - q.big) * (1 - Math.exp(-10 * dt)); q.in.position.set(0, 50 + q.hop + (q.big - 1) * 18, 14); q.in.scale.setScalar(q.big); q.in.rotation.y = o ? Math.sin(t * 0.9) * 0.55 : Math.sin(t * 0.6 + i) * 0.12; q.look.uLit.value += ((o ? 1.2 : hv ? 1.1 : 0.72) - q.look.uLit.value) * (1 - Math.exp(-9 * dt)); q.look.uGrey.value += ((o || hv ? 0 : 0.42) - q.look.uGrey.value) * (1 - Math.exp(-9 * dt)); q.look.uRim.value.setHex(BRANCH_COL[q.k]).multiplyScalar(o ? 0.8 : ca ? 0.5 + 0.4 * Math.sin(t * 4) : 0.08); q.name.position.set(0, 27, 0); q.name.ramp(o ? RAMP.gold : hv || ca ? RAMP.cream : RAMP.steel); });
  }
  dispose() { this.dead = true; this.beam?.dispose(); this.lip?.dispose(); this.name.dispose(); for (const q of this.tabs) q.name.dispose(); this.top.removeFromParent(); this.foot.removeFromParent(); this.bd.back.clear(); }
}
