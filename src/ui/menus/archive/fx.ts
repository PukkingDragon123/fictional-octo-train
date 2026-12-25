// SPARKS, PUFFS AND FALLING DUST for every live room of the Archive (round 41), in two instanced draws.
import * as THREE from 'three';

interface P { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; life: number; s: number; c: THREE.Color; g: number; floor: number }
const MAXS = 260, MAXP = 200, M = new THREE.Matrix4(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
function puffTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 16; const c = cv.getContext('2d')!, im = c.createImageData(16, 16);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5) / 8 + (((x * 7 + y * 13) % 5) - 2) * 0.05, a = d < 0.45 ? 255 : d < 0.7 ? 150 : d < 0.9 ? 60 : 0, o = (y * 16 + x) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = 255; im.data[o + 3] = a; }
  c.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; return t;
}
export class Fx {
  group = new THREE.Group();
  private s: P[] = []; private p: P[] = []; private sm: THREE.InstancedMesh; private pm: THREE.InstancedMesh; private tex = puffTex();
  constructor() {
    this.sm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.016, 0.016, 0.016), new THREE.MeshBasicMaterial({ color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }), MAXS);
    this.pm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, opacity: 0.32, depthWrite: false }), MAXP);
    for (const m of [this.sm, this.pm]) { m.frustumCulled = false; for (let i = 0; i < m.count; i++) { m.setMatrixAt(i, HIDE); m.setColorAt(i, new THREE.Color(1, 1, 1)); } this.group.add(m); }
    this.sm.renderOrder = 6; this.pm.renderOrder = 5;
  }
  spark(x: number, y: number, z: number, n: number, spread = 1, col = 0xffb050, floor = -1e9, dir = 0) {
    const c = new THREE.Color(col).multiplyScalar(5);
    for (let i = 0; i < n && this.s.length < MAXS; i++) this.s.push({ x, y, z, vx: (Math.random() - 0.5) * 2.6 * spread + dir * (1 + Math.random() * 2), vy: Math.random() * 2.2 * Math.min(1.4, spread), vz: (Math.random() - 0.3) * 2 * spread, t: 0, life: 0.3 + Math.random() * 0.55, s: 0.6 + Math.random(), c, g: 7, floor });
  }
  puff(x: number, y: number, z: number, col: number, life = 2, size = 0.12, rise = 0.25) {
    if (this.p.length >= MAXP) this.p.shift();
    this.p.push({ x, y, z, vx: (Math.random() - 0.5) * 0.16, vy: rise * (0.8 + Math.random() * 0.4), vz: (Math.random() - 0.5) * 0.12, t: 0, life: life * (0.8 + Math.random() * 0.4), s: size, c: new THREE.Color(col), g: 0, floor: -1e9 });
  }
  /** plaster dust let go from a ceiling */
  fall(x0: number, x1: number, y: number, z0: number, z1: number, n: number, floor: number) {
    for (let i = 0; i < n && this.p.length < MAXP; i++) this.p.push({ x: x0 + Math.random() * (x1 - x0), y: y - Math.random() * 0.1, z: z0 + Math.random() * (z1 - z0), vx: (Math.random() - 0.5) * 0.1, vy: -0.2 - Math.random() * 0.5, vz: 0, t: -Math.random() * 0.4, life: 1.4 + Math.random() * 1.4, s: 0.05 + Math.random() * 0.12, c: new THREE.Color(0xe8dcb8), g: 0.5, floor });
  }
  tick(dt: number, cam: THREE.Camera) {
    const step = (l: P[], m: THREE.InstancedMesh, puff: boolean) => {
      for (let i = l.length - 1; i >= 0; i--) { const q = l[i]; q.t += dt; if (q.t >= q.life) { l.splice(i, 1); continue; } if (q.t < 0) continue; q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < q.floor + 0.02) { q.y = q.floor + 0.02; q.vy *= -0.35; q.vx *= 0.6; } }
      for (let i = 0; i < m.count; i++) {
        const q = l[i]; if (!q || q.t < 0) { m.setMatrixAt(i, HIDE); continue; }
        const u = q.t / q.life, s = puff ? q.s * (0.5 + u * 1.6) * (u > 0.7 ? (1 - u) / 0.3 : 1) : q.s * (1 - u * 0.7);
        if (puff) { M.makeRotationFromQuaternion(cam.quaternion); M.scale(V.set(s, s, s)); } else { const a = Math.atan2(q.vy, q.vx); M.makeRotationZ(a); M.scale(V.set(s * (1 + Math.min(4, Math.hypot(q.vx, q.vy) * 1.2)), s, s)); }
        M.setPosition(q.x, q.y, q.z); m.setMatrixAt(i, M); m.setColorAt(i, q.c);
      }
      m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true;
    };
    const has = this.s.length + this.p.length; if (!has && !this.live) return; this.live = has > 0;
    step(this.s, this.sm, false); step(this.p, this.pm, true);
  }
  private live = true;
  dispose() { this.tex.dispose(); for (const m of [this.sm, this.pm]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.dispose(); } }
}
const V = new THREE.Vector3();
