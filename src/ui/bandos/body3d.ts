// THE WRIST UNIT'S BODY (round 44): the Blender model (tools/blender/ui/watch.py) put together and brought to life. The
// case, its straps and cables, and everything on it that moves: seven page keys with their enamel pictures, a drum behind
// a brass slot that rolls the page's name round, the crown, the lamp's rocker, the signal toggle, three needles on the
// unit's real vitals, the works turning behind their porthole, a beacon and a whip antenna. Metres, the face at z = 0.
import * as THREE from 'three';
import { uiModel, uiLit, type UiModel } from '../kit/uiModel';
import { Spring, clamp, motion } from '../kit/feel';
import { Page } from '../kit/px';
import { makeTube, type Tube } from './tube';

const K = 0.001;
/** the page canvas: whole pixels, about two screen pixels each at 720p */
export const PW = 252, PH = 180;
export const KEY_AT: [number, number][] = [...[0, 1, 2, 3].map((i) => [-79.5, 35.5 - i * 21] as [number, number]), ...[0, 1, 2].map((i) => [79.5, 35.5 - i * 21] as [number, number])];
const SCR = { w: 114, h: 82, y: 4, z: -7.2 }, NEED = [-24, 0, 24], GAUGE_Y = -52.5;
/** what the pointer (or the hand) can touch */
export type Part = { k: 'key'; i: number } | { k: 'crown' } | { k: 'lamp' } | { k: 'tog' } | { k: 'glass'; x: number; y: number } | { k: 'drum' } | null;
export interface WatchState { page: number; vit: [number, number, number]; lamp: boolean; msg: boolean; alarm: number; static_: number; crack: number; wet: number; amber: boolean }
export interface PageFace { name: string; icon: (size: number) => HTMLCanvasElement | null }

const texOf = (cv: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t; };

export class WatchBody {
  readonly root = new THREE.Group();
  readonly tube: Tube; readonly page = new Page(PW, PH);
  /** the screen's light on the arm and the case */
  readonly glow = new THREE.PointLight(0x4dff9a, 0, 0.6, 1.6);
  readonly ready: Promise<void>;
  private keys: { g: THREE.Group; s: Spring; face: THREE.MeshStandardMaterial }[] = [];
  private drum = new THREE.Group(); private drumS = new Spring(0, 190, 0.42); private crown = new THREE.Group(); private crownS = new Spring(0, 300, 0.5);
  private rocker = new THREE.Group(); private rockS = new Spring(0, 520, 0.5); private tog = new THREE.Group(); private togS = new Spring(0, 520, 0.45);
  private needles: { g: THREE.Group; s: Spring }[] = []; private gears: [THREE.Group, number][] = []; private ant = new THREE.Group(); private antS = new Spring(0, 160, 0.12); private antX = new Spring(0, 140, 0.12);
  private bulb!: THREE.MeshBasicMaterial; private lampM!: THREE.MeshBasicMaterial; private t = 0; private spin = 0; private hot = -1; private cur = 0; private faces: PageFace[] = [];
  power = 0;

  constructor(r: THREE.WebGLRenderer, faces: PageFace[]) {
    this.faces = faces; this.tube = makeTube(SCR.w * K, SCR.h * K, this.page.cv);
    this.tube.mesh.position.set(0, SCR.y * K, SCR.z * K); this.root.add(this.tube.mesh);
    this.glow.position.set(0, SCR.y * K, 0.05); this.root.add(this.glow);
    this.ready = uiModel('watch').then((m) => { uiLit(m, r); this.build(m); });
  }
  private put(o: THREE.Object3D, x: number, y: number, z: number) { o.position.set(x * K, y * K, z * K); this.root.add(o); return o; }
  private build(m: UiModel) {
    for (const n of ['case', 'strap', 'cables']) this.root.add(m.part(n));
    KEY_AT.forEach(([x, y], i) => {
      const g = new THREE.Group(); g.add(m.part('key'));
      const cv = new Page(64, 35), mat = new THREE.MeshStandardMaterial({ map: texOf(cv.cv), roughness: 0.4, emissive: 0xffffff, emissiveMap: null, emissiveIntensity: 0 });
      const f = new THREE.Mesh(new THREE.PlaneGeometry(20 * K, 11 * K), mat); f.position.z = 3.52 * K; g.add(f); this.put(g, x, y, 0);
      this.keys.push({ g, s: new Spring(0, 700, 0.55), face: mat }); this.paintKey(i, cv);
    });
    // the name drum: seven enamel plates round a barrel
    const n = this.faces.length, dh = 9.6, R = dh / 2 / Math.tan(Math.PI / n), strip = new Page(248, 46 * n); 
    this.faces.forEach((f, i) => { const y = i * 46; strip.box(0, y, 248, 46, '#e6dcb8'); strip.box(0, y, 248, 2, '#fff8dc'); strip.box(0, y + 43, 248, 3, '#a4956a'); strip.box(6, y + 6, 236, 1, '#b8a878'); strip.box(6, y + 38, 236, 1, '#b8a878'); const w = strip.text(f.name, 124 + 14, y + 6, '#1d150a', { size: 32, align: 'c' }); const ic = f.icon(28); if (ic) strip.img(ic, 124 + 14 - w / 2 - 36, y + 8); });
    const st = texOf(strip.cv); for (let i = 0; i < n; i++) { const pg = new THREE.PlaneGeometry(62 * K, dh * K), uv = pg.attributes.uv as THREE.BufferAttribute; for (let j = 0; j < 4; j++) uv.setY(j, 1 - (i + 1 - uv.getY(j)) / n); const p = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ map: st, roughness: 0.5 })), a = (i / n) * Math.PI * 2; p.rotation.x = a; p.position.set(0, -Math.sin(a) * R * K, Math.cos(a) * R * K); this.drum.add(p); }
    const caps = new THREE.Mesh(new THREE.CylinderGeometry(R * K * 0.98, R * K * 0.98, 61.5 * K, n), new THREE.MeshStandardMaterial({ color: 0x2a2416 })); caps.rotation.z = Math.PI / 2; this.drum.add(caps); this.put(this.drum, 0, 57.9, -R - 0.6);
    this.crown.add(m.part('crown')); this.put(this.crown, 104.5, 6, -15);
    this.rocker.add(m.part('rocker')); this.put(this.rocker, 79.5, -27.5, 0);
    this.lampM = new THREE.MeshBasicMaterial({ color: 0x3a2c10 }); const pip = new THREE.Mesh(new THREE.CircleGeometry(1.5 * K, 6), this.lampM); pip.position.set(-7.4 * K, 0, 5.2 * K); this.rocker.add(pip);
    this.tog.add(m.part('toggle')); this.put(this.tog, 62, 54.5, 1);
    for (const x of NEED) { const g = new THREE.Group(); g.add(m.part('needle')); this.put(g, x, GAUGE_Y, -3.4); this.needles.push({ g, s: new Spring(0, 60, 0.35) }); this.dial(x); }
    for (const [p, x, y, z, k] of [['gear_a', 57.4, -54.6, -9, 1], ['gear_b', 64.6, -49.6, -9.4, -1.6], ['gear_c', 63.8, -57.4, -7.6, 2.05]] as const) { const g = new THREE.Group(); g.add(m.part(p)); this.put(g, x, y, z); this.gears.push([g, k]); }
    const lens = new THREE.Mesh(new THREE.CircleGeometry(8.6 * K, 28), new THREE.MeshStandardMaterial({ color: 0xbfe0d0, transparent: true, opacity: 0.13, roughness: 0.05, metalness: 0.2, envMap: this.env(m), envMapIntensity: 3 })); this.put(lens, 60.5, GAUGE_Y, 1.4);
    // the beacon: a red glass dome in its cage
    this.bulb = new THREE.MeshBasicMaterial({ color: 0x5a1008 }); const dome = new THREE.Mesh(new THREE.SphereGeometry(4.6 * K, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), this.bulb); dome.rotation.x = Math.PI / 2; dome.scale.y = 1.35; this.put(dome, -62, 54.5, 1.4); this.put(m.part('cage'), -62, 54.5, 2.2);
    this.ant.add(m.part('antenna')); this.put(this.ant, 84, 70, -16);
  }
  private env(m: UiModel) { return m.mats[0]?.envMap ?? null; }
  private dial(x: number) {
    const i = NEED.indexOf(x), p = new Page(56, 56), c = p.c; c.clearRect(0, 0, 56, 56); p.disc(28, 28, 27, '#b9ab80'); p.disc(28, 28, 26, '#efe6c4'); p.disc(29, 30, 24, '#f7efd2'); const col = ['#b5301c', '#6a4a9a', '#2f7a34'][i];
    for (let a = 0; a <= 20; a++) { const t = -2.2 + (a / 20) * 4.4 - Math.PI / 2, r0 = a % 5 ? 23 : 20; p.line(28 + Math.cos(t) * r0, 28 + Math.sin(t) * r0, 28 + Math.cos(t) * 26, 28 + Math.sin(t) * 26, a < 5 ? '#b5301c' : '#2a2116'); }
    // its sign: a drop, a head, a tin
    const G = [['...#...', '..###..', '..###..', '.#####.', '#######', '#######', '.#####.'], ['.#####.', '#######', '#######', '######.', '.####..', '..###..', '..###..'], ['#######', '.#...#.', '.#####.', '.#####.', '.#####.', '.#...#.', '#######']][i];
    G.forEach((r, y) => [...r].forEach((ch, k) => { if (ch === '#') p.box(21 + k * 2, 32 + y * 2, 2, 2, col); }));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(16.6 * K, 16.6 * K), new THREE.MeshStandardMaterial({ map: texOf(p.cv), transparent: true, roughness: 0.6 })); this.put(f, x, GAUGE_Y, -5.3);
    const g = new THREE.Mesh(new THREE.CircleGeometry(8.4 * K, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.04 })); this.put(g, x, GAUGE_Y, 0.8);
  }
  private paintKey(i: number, p: Page) {
    p.clear('#2b3122'); p.box(0, 0, 64, 2, '#12150e'); p.box(0, 33, 64, 2, '#565e42'); p.box(0, 0, 2, 35, '#1a1e13'); const ic = this.faces[i].icon(32); if (ic) p.img(ic, 32 - ic.width / 2, 17 - ic.height / 2); (this.keys[i].face.map as THREE.Texture).needsUpdate = true; this.keys[i].face.emissiveMap = this.keys[i].face.map; this.keys[i].face.needsUpdate = true;
  }
  repaint() { this.keys.forEach((k, i) => { const cv = (k.face.map as THREE.CanvasTexture).image as HTMLCanvasElement; this.paintKey(i, new Page(64, 35, cv)); }); }
  // ---------------------------------------------------------------- touching it
  /** the part under a ray (in world space) */
  pick(ray: THREE.Ray): Part {
    const inv = this.tmpM.copy(this.root.matrixWorld).invert(), o = this.v.copy(ray.origin).applyMatrix4(inv), d = this.v2.copy(ray.direction).transformDirection(inv).normalize();
    const at = (z: number) => { const t = (z * K - o.z) / d.z; return [(o.x + d.x * t) / K, (o.y + d.y * t) / K]; };
    let [x, y] = at(4); if (x > 101 && x < 124 && Math.abs(y - 6) < 17) return { k: 'crown' };
    for (let i = 0; i < KEY_AT.length; i++) if (Math.abs(x - KEY_AT[i][0]) < 14 && Math.abs(y - KEY_AT[i][1]) < 9.6) return { k: 'key', i };
    if (Math.abs(x - 79.5) < 14 && Math.abs(y + 27.5) < 9.6) return { k: 'lamp' };
    if (Math.hypot(x - 62, y - 56) < 7) return { k: 'tog' };
    if (Math.abs(x) < 33 && Math.abs(y - 56.2) < 8) return { k: 'drum' };
    [x, y] = at(SCR.z + 2); const u = x / SCR.w + 0.5, w = 0.5 - (y - SCR.y) / SCR.h;
    return u > 0 && u < 1 && w > 0 && w < 1 ? { k: 'glass', x: u * PW, y: w * PH } : null;
  }
  /** where a finger goes for a part (world) */
  spot(p: NonNullable<Part>, out: THREE.Vector3): THREE.Vector3 {
    const [x, y, z] = p.k === 'key' ? [KEY_AT[p.i][0], KEY_AT[p.i][1], 5] : p.k === 'crown' ? [111, 6, 0] : p.k === 'lamp' ? [79.5, -27.5, 6] : p.k === 'tog' ? [62, 58, 12] : p.k === 'drum' ? [0, 56, 4] : [(p.x / PW - 0.5) * SCR.w, SCR.y + (0.5 - p.y / PH) * SCR.h, 1];
    return this.root.localToWorld(out.set(x * K, y * K, z * K));
  }
  press(p: NonNullable<Part>, dir = 1) {
    if (p.k === 'key' && this.keys[p.i]) this.keys[p.i].s.set(-3.4); else if (p.k === 'crown') { this.crownS.to += dir * 0.52; this.antX.kick(1.4 * dir); }
    this.antS.kick(0.8);
  }
  /** a knock: the antenna and the needles shiver */
  jolt(k: number) { this.antS.kick(k * 6); this.antX.kick((Math.random() - 0.5) * k * 8); for (const n of this.needles) n.s.kick((Math.random() - 0.5) * k * 6); }
  hover(p: Part) { this.hot = p?.k === 'key' ? p.i : -1; }
  private v = new THREE.Vector3(); private v2 = new THREE.Vector3(); private tmpM = new THREE.Matrix4();
  // ---------------------------------------------------------------- every frame
  step(dt: number, s: WatchState) {
    this.t += dt; const t = this.t, on = this.power, n = this.faces.length, u = this.tube.u;
    let d = s.page - (((this.cur % n) + n) % n); if (d > n / 2) d -= n; if (d < -n / 2) d += n; if (d) { this.cur += d; this.drumS.to = this.cur; }
    this.drum.rotation.x = -this.drumS.step(dt) * (Math.PI * 2) / n;
    this.crown.rotation.x = this.crownS.step(dt); this.rockS.to = s.lamp ? 0.2 : -0.2; this.rocker.rotation.y = this.rockS.step(dt); this.togS.to = s.amber ? 0.42 : -0.42; this.tog.rotation.x = this.togS.step(dt);
    this.lampM?.color.set(s.lamp ? 0xffd45a : 0x4a3810);
    this.keys.forEach((k, i) => { const cur = i === s.page && on > 0.5; k.s.to = cur ? -1.7 : i === this.hot ? 0.9 : 0; k.g.position.z = k.s.step(dt) * K; k.face.emissiveIntensity += ((cur ? 1.15 : i === this.hot ? 0.6 : 0.2 * on) - k.face.emissiveIntensity) * Math.min(1, dt * 12); });
    this.needles.forEach((q, i) => { q.s.to = 2.2 - clamp(s.vit[i]) * 4.4 * Math.min(1, on * 1.5 + 0.0); q.g.rotation.z = q.s.step(dt) + (motion() > 0.2 ? Math.sin(t * 11 + i * 2) * 0.012 * (1 + s.alarm * 5) : 0); });
    this.spin += dt * (0.5 + this.power * 0.9 + Math.abs(this.crownS.vel) * 0.5 + s.alarm * 3); for (const [g, k] of this.gears) g.rotation.z = Math.floor(this.spin * k * 14) / 14;
    const bl = s.alarm > 0.3 ? 0.5 + 0.5 * Math.sin(t * 16) : s.msg ? Math.max(0, Math.sin(t * 5)) ** 3 : 0; this.bulb?.color.setRGB(0.18 + bl * 2.6, 0.03 + bl * 0.35, 0.02 + bl * 0.14);
    this.ant.rotation.x = clamp(this.antS.step(dt) * 0.12, -0.5, 0.5); this.ant.rotation.z = clamp(this.antX.step(dt) * 0.12, -0.5, 0.5) - 0.12;
    u.uT.value = t % 1000; u.uStatic.value += (s.static_ - u.uStatic.value) * Math.min(1, dt * 10); u.uCrack.value = s.crack; u.uWet.value += (s.wet - u.uWet.value) * Math.min(1, dt * 1.5); u.uHue.value = s.amber ? 1 : 0;
    this.glow.color.set(s.amber ? 0xffb050 : 0x5affa0); this.glow.intensity = on * (0.03 + 0.003 * Math.sin(t * 23)) * (u.uBright.value as number);
  }
  dispose() { this.tube.dispose(); this.root.removeFromParent(); }
}
