// THE PRINT (round 40): what comes out of the camera after a photograph that counts. A white instant card is pushed
// out of the slot on top of the camera, pops free, tumbles once under its own weight, is caught in front of the eyes,
// develops from black, and goes into the pocket. All in the hands' own scene (src/fp), card and picture in the game's
// pixels. No text but the name written under the picture.
//   makeThumb(canvas, w, h, ...)   the small picture itself (160 x 120, a data URL and the canvas)
//   new PrintDrop(parent, thumb, caption, slot, done)   .update(dt)   .rush()   .dispose()
import * as THREE from 'three';
import { G } from '../game/G';

export const TW = 160, TH = 120;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** crop the frame out of the drawn picture and make it an instant photograph: small, few levels, the blacks lifted warm */
export function makeThumb(src: HTMLCanvasElement, sx: number, sy: number, sw: number, sh: number): { cv: HTMLCanvasElement; url: string } {
  const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH;
  const c = cv.getContext('2d', { willReadFrequently: true })!;
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'medium';
  c.drawImage(src, sx, sy, sw, sh, 0, 0, TW, TH);
  const im = c.getImageData(0, 0, TW, TH), d = im.data;
  // expose for the subject: a unit frames what it photographs, so the meter reads the middle of the picture (its brighter
  // fifth), and only then holds back for a white wall round it
  const hist = new Uint32Array(256), all = new Uint32Array(256); let inN = 0;
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) { const i = (y * TW + x) * 4, m = Math.max(d[i], d[i + 1], d[i + 2]); all[m]++; if (Math.abs(x / TW - 0.5) < 0.2 && Math.abs(y / TH - 0.5) < 0.3) { hist[m]++; inN++; } }
  const top = (h: Uint32Array, k: number) => { let n = 0, q = 255; for (; q > 12 && n < k; q--) n += h[q]; return q; };
  const subj = top(hist, inN * 0.2), hi = top(all, TW * TH * 0.04), gain = Math.max(0.7, Math.min(6, 158 / subj, Math.max(1.9, 300 / Math.max(40, hi)))), L = 14;
  // what is still in shadow is lifted before it is printed
  const lift = subj * gain < 120 ? 0.74 : 0.94;
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const i = (y * TW + x) * 4, r = Math.hypot(x / TW - 0.5, y / TH - 0.5);
    const vig = 1 - Math.max(0, r - 0.38) * 0.9, dit = (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 0.7;
    for (let k = 0; k < 3; k++) {
      let v = Math.pow(Math.min(1, (d[i + k] * gain * vig) / 255), lift);
      v = v * v * (3 - 2 * v) * 0.35 + v * 0.65;
      v = [0.075, 0.06, 0.07][k] + v * [0.925, 0.92, 0.86][k];
      d[i + k] = (Math.max(0, Math.min(L, Math.round(v * L + dit))) / L) * 255;
    }
  }
  c.putImageData(im, 0, 0);
  let url = '';
  try { url = cv.toDataURL('image/webp', 0.88); if (!url.startsWith('data:image/webp')) url = cv.toDataURL('image/jpeg', 0.86); } catch { /* blocked: no picture kept */ }
  return { cv, url };
}

// ---------------------------------------------------------------- the card
const CW = 200, CH = 172, PX = 20, PY = 14;
function face(pic: HTMLCanvasElement, caption: string): (k: number) => HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
  const c = cv.getContext('2d')!;
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const paper = document.createElement('canvas'); paper.width = CW; paper.height = CH;
  const p = paper.getContext('2d')!;
  p.fillStyle = '#efeadb'; p.fillRect(0, 0, CW, CH);
  for (let i = 0; i < 900; i++) { p.fillStyle = rnd() < 0.5 ? 'rgba(120,104,70,.10)' : 'rgba(255,255,255,.35)'; p.fillRect((rnd() * CW) | 0, (rnd() * CH) | 0, 2, 1); }
  p.fillStyle = 'rgba(255,255,255,.75)'; p.fillRect(0, 0, CW, 2); p.fillRect(0, 0, 2, CH);
  p.fillStyle = 'rgba(96,80,52,.42)'; p.fillRect(0, CH - 3, CW, 3); p.fillRect(CW - 3, 0, 3, CH);
  p.fillStyle = 'rgba(60,48,30,.7)'; p.fillRect(PX - 2, PY - 2, TW + 4, 2); p.fillRect(PX - 2, PY - 2, 2, TH + 4);
  p.fillStyle = 'rgba(255,255,255,.8)'; p.fillRect(PX - 2, PY + TH, TW + 4, 2); p.fillRect(PX + TW, PY - 2, 2, TH + 4);
  return (k) => {
    c.drawImage(paper, 0, 0);
    c.drawImage(pic, PX, PY);
    // it comes up out of the emulsion: green black, then brown, then all of it
    const a = Math.max(0, 1 - k * 1.25);
    if (a > 0) { c.fillStyle = `rgba(${Math.round(18 + 40 * k)},${Math.round(26 + 10 * k)},22,${a})`; c.fillRect(PX, PY, TW, TH); }
    if (caption && k > 0.35) {
      c.font = "22px 'Alagard', serif"; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = `rgba(38,34,48,${Math.min(1, (k - 0.35) * 2)})`;
      c.fillText(caption, CW / 2, PY + TH + 20, CW - 24);
    }
    return cv;
  };
}

type Phase = 'eject' | 'fly' | 'hold' | 'pocket' | 'done';
const HOLD = 1.55;
export class PrintDrop {
  phase: Phase = 'eject';
  readonly card = new THREE.Group();
  private t = 0; private dev = 0;
  private vel = new THREE.Vector3(); private spin = new THREE.Vector3();
  private tex: THREE.CanvasTexture; private draw: (k: number) => HTMLCanvasElement;
  private geo: THREE.BoxGeometry; private mats: THREE.Material[];
  constructor(private parent: THREE.Object3D, pic: HTMLCanvasElement, caption: string, private slot: () => THREE.Vector3, private done: () => void) {
    this.draw = face(pic, caption);
    this.tex = new THREE.CanvasTexture(this.draw(0));
    this.tex.magFilter = THREE.NearestFilter; this.tex.minFilter = THREE.LinearFilter; this.tex.generateMipmaps = false; this.tex.colorSpace = THREE.SRGBColorSpace;
    const W = 0.36, H = (W * CH) / CW;
    this.geo = new THREE.BoxGeometry(W, H, 0.007);
    const edge = new THREE.MeshLambertMaterial({ color: 0xcfc8b4 }), back = new THREE.MeshLambertMaterial({ color: 0x2a2a30 });
    const front = new THREE.MeshLambertMaterial({ map: this.tex, emissive: 0xffffff, emissiveMap: this.tex, emissiveIntensity: 0.62 });
    this.mats = [edge, back, front];
    const m = new THREE.Mesh(this.geo, [edge, edge, edge, edge, front, back]); m.frustumCulled = false;
    this.card.add(m); this.card.scale.setScalar(0.62);
    parent.add(this.card);
    this.place(0); G.audio?.ui?.('cam_eject', 0.9);
  }
  /** the camera is going down: no more looking at it, into the pocket */
  rush() { if (this.phase !== 'pocket' && this.phase !== 'done') { this.phase = 'pocket'; this.t = 0; this.vel.set(0, 0.25, 0); } }
  private place(k: number) { const s = this.slot(); this.card.position.set(s.x, s.y - 0.12 + k * 0.17, s.z); this.card.rotation.set(-0.16, 0, 0); }
  update(dt: number) {
    if (this.phase === 'done') return;
    this.t += dt;
    const c = this.card, p = c.position, r = c.rotation;
    if (this.phase === 'eject') {
      // the rollers push it out in little steps
      const k = Math.min(1, this.t / 0.42);
      this.place(Math.floor(k * 9) / 9);
      if (k >= 1) { this.phase = 'fly'; this.t = 0; this.vel.set(0.12, 0.95, 0.28); this.spin.set(-7.5, 0.8, 1.6); G.audio?.ui?.('cam_print', 0.8); }
    } else if (this.phase === 'fly') {
      this.vel.y -= 3.1 * dt;
      p.addScaledVector(this.vel, dt); r.x += this.spin.x * dt; r.y += this.spin.y * dt; r.z += this.spin.z * dt;
      if (this.t > 0.5) { this.phase = 'hold'; this.t = 0; r.x = ((r.x + Math.PI) % (Math.PI * 2)) - Math.PI; this.vel.multiplyScalar(0.5); }
    } else if (this.phase === 'hold') {
      // caught: a stiff spring takes it to the eyes, still swinging
      const K = 95, D = 11, gx = 0.0, gy = 0.035, gz = -0.92;
      this.vel.x += ((gx - p.x) * K - this.vel.x * D) * dt; this.vel.y += ((gy - p.y) * K - this.vel.y * D) * dt; this.vel.z += ((gz - p.z) * K - this.vel.z * D) * dt;
      p.addScaledVector(this.vel, dt);
      const sway = Math.sin(this.t * 2.1) * 0.03;
      this.spin.x += ((-0.06 - r.x) * 80 - this.spin.x * 8) * dt; this.spin.y += ((sway - r.y) * 80 - this.spin.y * 9) * dt; this.spin.z += ((0.035 + sway * 0.4 - r.z) * 70 - this.spin.z * 7) * dt;
      r.x += this.spin.x * dt; r.y += this.spin.y * dt; r.z += this.spin.z * dt;
      c.scale.setScalar(Math.min(1, 0.62 + this.t * 2.2));
      const dv = Math.min(1, this.t / 0.95);
      if (dv !== this.dev) { this.dev = dv; this.draw(dv); this.tex.needsUpdate = true; }
      if (this.t > HOLD) { this.phase = 'pocket'; this.t = 0; this.vel.set(-0.05, 0.42, 0.1); G.audio?.ui?.('cam_pocket', 0.9); }
    } else {
      this.vel.y -= 6.5 * dt; this.vel.x += 1.1 * dt;
      p.addScaledVector(this.vel, dt); r.x += dt * 1.4; r.z -= dt * 1.1;
      if (this.t > 0.55) { this.phase = 'done'; this.done(); }
    }
  }
  dispose() { this.phase = 'done'; this.parent.remove(this.card); this.geo.dispose(); this.tex.dispose(); for (const m of this.mats) m.dispose(); }
}
