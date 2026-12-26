// THE WRIST TERMINAL'S BODY (round 45): the Blender model (tools/blender/ui/watch.py) put together: a grey case on rubber
// corners, a big tube in a steel hood, and in one tray under it the page keys and the lamp's key, each a real button with its
// picture printed on it, lit from behind while its page is up. A thumb wheel in the right cheek turns the pages, a lamp in
// the left one blinks for messages and danger. Metres, the face at z = 0; it is seen from TILT above, as it was rendered.
import * as THREE from 'three';
import { uiModel, type UiModel } from '../kit/uiModel';
import { DeviceKey, keyModel, pool } from '../kit/deviceKey';
import { Spring } from '../kit/feel';
import { Page } from '../kit/px';
import type { LitU } from '../kit/litMat';
import { makeTube, type Tube } from './tube';

const K = 0.001;
/** the page canvas: whole pixels, about two screen pixels each at 720p */
export const PW = 340, PH = 204, TILT = 0.24;
const SCR = { w: 136, h: 81.6, y: 15, z: -6.6 }, KY = -53.5, KX = [0, 1, 2, 3, 4, 5, 6].map((i) => -77 + i * 20), LX = 77, WHEEL: [number, number, number] = [83.5, 15, -13.5], ALARM: [number, number] = [-83.5, 46];
/** what the pointer (or the hand) can touch */
export type Part = { k: 'key'; i: number } | { k: 'crown' } | { k: 'lamp' } | { k: 'glass'; x: number; y: number } | null;
export interface WatchState { page: number; lamp: boolean; msg: boolean; alarm: number; static_: number; crack: number; wet: number; amber: boolean }

export class WatchBody {
  readonly root = new THREE.Group(); readonly tube: Tube; readonly page = new Page(PW, PH);
  /** the screen's light on the arm */
  readonly glow = new THREE.PointLight(0x9fdcf0, 0, 0.6, 1.6); readonly ready: Promise<void>; power = 0;
  private keys: DeviceKey[] = []; private lampK!: DeviceKey; private wheel = new THREE.Group(); private wheelS = new Spring(0, 300, 0.5); private rock = new Spring(0, 160, 0.12); private bulb!: THREE.MeshBasicMaterial; private halo!: THREE.Mesh; private t = 0; private hot = -1; private v = new THREE.Vector3(); private v2 = new THREE.Vector3(); private inv = new THREE.Matrix4();
  constructor(icons: string[]) {
    this.tube = makeTube(SCR.w * K, SCR.h * K, this.page.cv); this.tube.mesh.position.set(0, SCR.y * K, SCR.z * K); this.root.add(this.tube.mesh); this.glow.position.set(0, SCR.y * K, 0.05); this.root.add(this.glow); this.ready = Promise.all([uiModel('watch'), keyModel()]).then(([m, k]) => this.build(m, k, icons));
  }
  private put(o: THREE.Object3D, x: number, y: number, z: number) { o.position.set(x * K, y * K, z * K); this.root.add(o); return o; }
  private lit: LitU[] = [];
  private build(m: UiModel, km: UiModel, icons: string[]) {
    this.lit = [m.lit, km.lit].filter((l): l is LitU => !!l); for (const q of ['case', 'strap', 'strapr', 'sleeve', 'glove']) if (m.has(q)) this.root.add(m.part(q)); icons.forEach((ic, i) => { const k = new DeviceKey(km, ic); this.put(k.g, KX[i], KY, 0); this.keys.push(k); }); this.lampK = new DeviceKey(km, 'lamp'); this.put(this.lampK.g, LX, KY, 0);
    this.wheel.add(m.part('wheel')); this.put(this.wheel, ...WHEEL); this.bulb = new THREE.MeshBasicMaterial({ color: 0x4a120c }); const dome = new THREE.Mesh(new THREE.SphereGeometry(3 * K, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), this.bulb); dome.rotation.x = Math.PI / 2; this.put(dome, ...ALARM, 0.8);
    this.halo = new THREE.Mesh(new THREE.PlaneGeometry(26 * K, 26 * K), new THREE.MeshBasicMaterial({ map: pool(), color: 0xff4a28, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); this.put(this.halo, ...ALARM, 4.5);
  }
  // ---------------------------------------------------------------- touching it
  /** the part under a ray (in world space) */
  pick(ray: THREE.Ray): Part {
    const inv = this.inv.copy(this.root.matrixWorld).invert(), o = this.v.copy(ray.origin).applyMatrix4(inv), d = this.v2.copy(ray.direction).transformDirection(inv).normalize(), at = (z: number) => { const t = (z * K - o.z) / d.z; return [(o.x + d.x * t) / K, (o.y + d.y * t) / K]; };
    let [x, y] = at(3); if (Math.abs(y - KY) < 10.5) { for (let i = 0; i < this.keys.length; i++) if (Math.abs(x - KX[i]) < 10) return { k: 'key', i }; if (Math.abs(x - LX) < 11) return { k: 'lamp' }; } if (Math.abs(x - WHEEL[0]) < 9 && Math.abs(y - WHEEL[1]) < 23) return { k: 'crown' };
    [x, y] = at(SCR.z + 2); const u = x / SCR.w + 0.5, w = 0.5 - (y - SCR.y) / SCR.h; return u > 0 && u < 1 && w > 0 && w < 1 ? { k: 'glass', x: u * PW, y: w * PH } : null;
  }
  /** where a finger goes for a part (world) */
  spot(p: NonNullable<Part>, out: THREE.Vector3): THREE.Vector3 { const [x, y, z] = p.k === 'key' ? [KX[p.i], KY, 5] : p.k === 'crown' ? [WHEEL[0], WHEEL[1] - 4, 6] : p.k === 'lamp' ? [LX, KY, 5] : [(p.x / PW - 0.5) * SCR.w, SCR.y + (0.5 - p.y / PH) * SCR.h, 1]; return this.root.localToWorld(out.set(x * K, y * K, z * K)); }
  press(p: NonNullable<Part>, dir = 1) { if (p.k === 'key') this.keys[p.i]?.press(); else if (p.k === 'lamp') this.lampK?.press(); else if (p.k === 'crown') this.wheelS.to += dir * 0.63; this.rock.kick(0.5); }
  /** a knock: the keys rattle in their tray */
  jolt(k: number) { this.rock.kick(k * 3); for (const q of this.keys) q.shake(k); this.lampK?.shake(k); }
  hover(p: Part) { this.hot = p?.k === 'key' ? p.i : p?.k === 'lamp' ? 7 : -1; }
  // ---------------------------------------------------------------- every frame
  step(dt: number, s: WatchState) {
    this.t += dt; const t = this.t, on = this.power, u = this.tube.u; this.wheel.rotation.x = this.wheelS.step(dt); this.keys.forEach((k, i) => k.step(dt, i === s.page && on > 0.5, i === this.hot, 0)); this.lampK?.step(dt, s.lamp, this.hot === 7, 0);
    const bl = s.alarm > 0.3 ? 0.5 + 0.5 * Math.sin(t * 16) : s.msg ? Math.max(0, Math.sin(t * 5)) ** 3 : 0; this.bulb?.color.setRGB(0.10 + bl * 1.6, 0.016 + bl * 0.22, 0.01 + bl * 0.08); if (this.halo) (this.halo.material as THREE.MeshBasicMaterial).opacity = bl * 0.8;
    u.uT.value = t % 1000; u.uStatic.value += (s.static_ - u.uStatic.value) * Math.min(1, dt * 10); u.uCrack.value = s.crack; u.uWet.value += (s.wet - u.uWet.value) * Math.min(1, dt * 1.5); u.uHue.value = s.amber ? 1 : 0; this.glow.color.set(s.amber ? 0xffb050 : 0x9fdcf0); const lum = on * (u.uOn.value as number) * (0.94 + 0.03 * Math.sin(t * 23)) * (u.uBright.value as number); this.glow.intensity = 0.05 * lum; for (const l of this.lit) { if (s.amber) l.uScr.value.setRGB(1.15, 0.62, 0.20); else l.uScr.value.setRGB(0.42, 0.78, 0.98); l.uScr.value.multiplyScalar(lum * 0.55); }
  }
  /** how the case gives under a finger (radians) */
  sway(dt: number) { return this.rock.step(dt) * 0.02; }
  dispose() { this.tube.dispose(); for (const k of this.keys) k.dispose(); this.lampK?.dispose(); this.root.removeFromParent(); }
}
