// THE FILE OF AN INHABITANT (round 43): three nails in an old post at the picture's edge. On each hangs the photograph
// the player took, swinging a little, and from behind it its page of the file opens. A bare nail is a photograph still
// to take, and what it would pay. A print or a page under the pointer comes up close.
// They are paper in the round: they curl, swing from the nail, and stir as the pointer passes.
import * as THREE from 'three';
import { creatureFile, type CreatureCell } from '../../../game/archive';
import type { Board, Piece } from './board';
import { portrait } from './nodes';
import { CLOCK, POINTER, RAMP, Type } from './type';

const lines = (c: CanvasRenderingContext2D, s: string, w: number) => { const out: string[] = []; let l = ''; for (const q of s.split(/\s+/)) { if (l && c.measureText(l + ' ' + q).width > w) { out.push(l); l = q; } else l = l ? l + ' ' + q : q; } if (l) out.push(l); return out; };
const rnd = (s: number) => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
/** old paper: its fibres, a ring, a torn foot, the fold */
function paper(c: CanvasRenderingContext2D, W: number, H: number, seed: number, col: [number, number, number]) {
  const r = rnd(seed * 977 + 5), p = 2; for (let y = 0; y < H; y += p) for (let x = 0; x < W; x += p) { const edge = Math.min(x, y, W - x - p), torn = H - 7 + Math.round(Math.sin(x * 0.11 + seed) * 2 + r() * 3); if (y > torn) continue; const k = (edge < 3 ? 0.84 : edge < 8 ? 0.94 : 1) * (0.965 + r() * 0.06) * (y > torn - 4 ? 0.82 : 1); c.fillStyle = `rgb(${(col[0] * k) | 0},${(col[1] * k) | 0},${(col[2] * k) | 0})`; c.fillRect(x, y, p, p); }
  c.strokeStyle = 'rgba(140,90,40,.2)'; c.lineWidth = 4; c.beginPath(); c.arc(W * (0.55 + r() * 0.4), H * (0.3 + r() * 0.6), 22, 0, 7); c.stroke(); c.fillStyle = 'rgba(90,110,140,.2)'; for (let y = 46; y < H - 14; y += 18) c.fillRect(12, y, W - 20, 1);
}
function page(W: number, H: number, head: string, body: string[], seed: number): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d')!; paper(c, W, H, seed, [[238, 226, 192], [232, 220, 184], [242, 231, 202]][seed % 3] as [number, number, number]); c.textBaseline = 'alphabetic'; c.fillStyle = '#2a1c12'; c.font = '32px Alagard'; const wide = () => c.measureText(head).width > W - 26; if (wide()) head = head.split(/ \/ |, | \(/)[0]; if (wide()) c.font = '16px Alagard'; c.fillText(head, 14, 31);
  c.font = '16px Alagard'; const all = body.flatMap((b, i) => lines(c, b, W - 26).map((l) => [l, i] as const)), fit = all.length > 4 ? 5 : 4, lh = fit > 4 ? 16 : 18; let y = fit > 4 ? 53 : 57; all.slice(0, fit).forEach(([l, i], n) => { c.fillStyle = i ? '#6e4a28' : '#2e2118'; c.fillText(n === fit - 1 && all.length > fit ? l.replace(/[ .,;:]*$/, '...') : l, 14, y); y += lh; }); return cv;
}
function photo(url: string, W: number, H: number, seed: number, done: () => void, kind = ''): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d')!, r = rnd(seed + 3); for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const e = Math.min(x, y, W - 2 - x, H - 2 - y), k = (e < 2 ? 0.82 : 1) * (0.97 + r() * 0.04); c.fillStyle = `rgb(${(248 * k) | 0},${(243 * k) | 0},${(228 * k) | 0})`; c.fillRect(x, y, 2, 2); } c.fillStyle = '#100f0c'; c.fillRect(8, 8, W - 16, H - 32);
  const im = new Image(); im.onload = () => { c.imageSmoothingEnabled = false; const pw = W - 16, ph = H - 32, k = Math.max(pw / im.width, ph / im.height), sw = pw / k, sh = ph / k; c.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, 8, 8, pw, ph); c.fillStyle = 'rgba(255,240,200,.08)'; c.fillRect(8, 8, pw, ph / 3); for (let i = 0; i < 7; i++) { c.fillStyle = 'rgba(255,250,230,.35)'; c.fillRect(8 + r() * pw, 8 + r() * ph, 1 + r() * 9, 1); } done(); }; if (url) im.src = url; else if (kind) void portrait(kind).then((q) => { if (!q) return; const g = c.createRadialGradient(W / 2, H / 2, 8, W / 2, H / 2, W * 0.6); g.addColorStop(0, '#93a69c'); g.addColorStop(1, '#232b2a'); c.fillStyle = g; c.fillRect(8, 8, W - 16, H - 32); const z = (H - 34) * (0.96 + (seed % 5) * 0.08); c.imageSmoothingEnabled = false; c.save(); c.beginPath(); c.rect(8, 8, W - 16, H - 32); c.clip(); c.drawImage(q, W / 2 - z / 2 + ((seed % 7) - 3) * 3, 8 + (H - 32) / 2 - z / 2, z, z); c.restore(); done(); }); return cv;
}
const V = /* glsl */`
uniform vec4 uRoll; uniform vec2 uSize; varying vec2 vU; varying vec3 vN, vW;
void main() {
  // a sheet held along one edge: it leaves it at an angle and bends as it goes (x = held at the left, y = held at the top)
  vU = uv; vec3 p = vec3(uv.x * uSize.x, -(1.0 - uv.y) * uSize.y, 0.0); float s = p.x, A = uRoll.x, C = uRoll.y + 1e-5, th = A + C * s; vec3 n = vec3(-sin(th), 0.0, cos(th)); p.x = (sin(th) - sin(A)) / C; p.z = -(cos(th) - cos(A)) / C;
  float d = -p.y, t2 = uRoll.z + uRoll.w * d; p.z += (uRoll.z * d + uRoll.w * d * d * 0.5); n = normalize(n + vec3(0.0, sin(t2), 0.0)); vec4 q = modelViewMatrix * vec4(p, 1.0); vW = q.xyz; vN = normalMatrix * n; gl_Position = projectionMatrix * q;
}`;
const F = /* glsl */`
uniform sampler2D map; uniform vec2 uSize, uPix; uniform vec3 uP; uniform float uShade; varying vec2 vU; varying vec3 vN, vW;
void main() {
  if (uShade > 0.5) { vec2 e = min(vU, 1.0 - vU) * uSize; float a = smoothstep(0.0, 16.0, min(e.x, e.y)); gl_FragColor = vec4(0.0, 0.0, 0.0, a * 0.5); return; }
  vec2 t = vU * uPix, f = fwidth(t), i = floor(t - 0.5) + 0.5, r = clamp((fract(t - 0.5) - 0.5) / max(f, 1e-4) + 0.5, 0.0, 1.0); vec4 c = texture2D(map, (i + r) / uPix); if (c.a < 0.4) discard; vec3 N = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0); float k = dot(N, normalize(vec3(-0.4, 0.55, 0.75))), near = exp(-dot(vW.xy - uP.xy, vW.xy - uP.xy) / (uP.z * uP.z * 1.6));
  vec3 b = gl_FrontFacing ? c.rgb : vec3(0.42, 0.33, 0.2); gl_FragColor = vec4(b * (0.34 + 0.72 * max(0.0, k)) + b * near * 0.16, 1.0);
  #include <colorspace_fragment>
}`;
const GEO = new THREE.PlaneGeometry(1, 1, 12, 10); GEO.userData.keep = true;
/** a sheet of paper and the shade it throws */
class Sheet {
  readonly g = new THREE.Group(); readonly m: THREE.Mesh; readonly sh: THREE.Mesh; readonly roll = { value: new THREE.Vector4() }; private tex: THREE.CanvasTexture;
  constructor(cv: HTMLCanvasElement, readonly w: number, readonly h: number) {
    this.tex = new THREE.CanvasTexture(cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.generateMipmaps = true; const mk = (shade: number) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: F, side: THREE.DoubleSide, transparent: true, depthWrite: shade < 0.5, uniforms: { map: { value: this.tex }, uRoll: this.roll, uSize: { value: new THREE.Vector2(w, h) }, uPix: { value: new THREE.Vector2(cv.width, cv.height) }, uP: POINTER, uTime: CLOCK, uShade: { value: shade } } });
    this.m = new THREE.Mesh(GEO, mk(0)); this.sh = new THREE.Mesh(GEO, mk(1)); this.sh.position.set(7, -10, -14); this.sh.scale.setScalar(1); this.m.frustumCulled = this.sh.frustumCulled = false; this.sh.renderOrder = -2; this.g.add(this.sh, this.m);
  }
  fresh() { this.tex.needsUpdate = true; }
  dispose() { this.tex.dispose(); (this.m.material as THREE.Material).dispose(); (this.sh.material as THREE.Material).dispose(); this.g.removeFromParent(); }
}
interface Row { g: THREE.Group; ph: Sheet | null; pg: Sheet | null; nail: Piece; pay: { p: Piece; t: Type } | null; scrap: Sheet | null; a: number; v: number; big: [number, number]; seed: number }
/** where things lie: the i-th nail, and what may be pointed at there */
export const NAIL = (i: number): [number, number] => [107, 120 + i * 140];
export class Files {
  readonly g = new THREE.Group(); private id = ''; private n = -1; private rows: Row[] = []; private t = 0; /** the row and sheet under the pointer: 0 the print, 1 the page */ hover: [number, number] | null = null; has: ('print' | 'nail')[] = [];
  constructor(readonly bd: Board) { bd.g.add(this.g); }
  /** true when what hangs there has changed */
  set(c: CreatureCell | null): boolean {
    const f = c ? creatureFile(c.id) : null; if ((c?.id ?? '') === this.id && (f?.shots ?? -1) === this.n) return false; this.id = c?.id ?? ''; this.n = f?.shots ?? -1; this.clear(); this.t = 0; this.hover = null; if (!c || !f || !f.met) return true; let s = 0; for (const q of c.id) s = (s * 31 + q.charCodeAt(0)) >>> 0;
    const P: [string, string[]][] = [[f.cls ?? '', [f.what ?? '', ...f.notes.slice(0, 1)]], [f.rule?.name ?? 'Habits', [f.rule?.text ?? f.notes.join(' '), ...(f.rule ? f.notes : [])]], ['Weakness', [f.weak ?? '', f.perk ? `+${Math.round(f.perk.dmg * 100)}% harm to it. It notices you ${Math.round(f.perk.notice * 100)}% later.` : '']]];
    for (let i = 0; i < 3; i++) {
      const g = new THREE.Group(), [x, y] = NAIL(i); g.position.set(x, -y, 0); this.g.add(g); const nail = this.bd.piece('nail', 17); nail.g.position.set(0, 0, 20); g.add(nail.g); const r: Row = { g, ph: null, pg: null, nail, pay: null, scrap: null, a: 0, v: 2.4 + i * 0.5, big: [0, 0], seed: s + i * 7 }; this.has.push(i < f.shots ? 'print' : 'nail');
      if (i < f.shots) { r.pg = new Sheet(page(246, 134, P[i][0], P[i][1].filter(Boolean), (s + i) % 97), 246, 134); g.add(r.pg.g); const ph: Sheet = (r.ph = new Sheet(photo(f.prints[i]?.url ?? '', 142, 126, s + i, () => ph.fresh(), c.species), 142, 126)); g.add(r.ph.g); }
      else { const cv = document.createElement('canvas'); cv.width = 30; cv.height = 22; const q = cv.getContext('2d')!; paper(q, 30, 40, s + i, [232, 220, 184]); q.globalCompositeOperation = 'destination-in'; q.beginPath(); [[2, 0], [28, 0], [30, 10], [22, 13], [18, 21], [12, 12], [5, 17], [0, 8]].forEach(([a, b]) => q.lineTo(a, b)); q.fill(); r.scrap = new Sheet(cv, 30, 22); g.add(r.scrap.g); const p = this.bd.piece('flask', 34), t = new Type({ px: 2.2, ramp: RAMP.green }).say('+' + c.photoRp[i]); p.g.position.set(48, -2, 12); t.position.set(70, 18, 8); g.add(p.g, t); r.pay = { p, t }; }
      this.rows.push(r);
    } return true;
  }
  /** the pointer brushing past stirs them */
  stir(i: number, v: number) { const r = this.rows[i]; if (r) r.v += Math.max(-3, Math.min(3, v)); }
  tick(dt: number, T: number, show: boolean) {
    this.t += show ? dt : -dt * 5; this.t = Math.max(0, this.t); this.g.visible = this.t > 0.02; if (!this.g.visible) return; const e = (u: number) => { u = Math.max(0, Math.min(1, u)); return 1 - (1 - u) ** 3; };
    this.rows.forEach((r, i) => {
      const t = this.t - 0.1 - i * 0.13, d = e(t / 0.35), hv = this.hover?.[0] === i ? this.hover[1] : -1; r.v += (-r.a * 26 - r.v * 1.7 + Math.sin(T * 0.9 + r.seed) * 0.35) * dt; r.a += r.v * dt; r.nail.tick(dt, 0, false); r.g.visible = t > 0; r.g.position.y = -NAIL(i)[1] + (1 - d) * 30; for (const k of [0, 1]) r.big[k] += ((hv === k ? 1 : 0) - r.big[k]) * (1 - Math.exp(-13 * dt));
      if (r.ph) { const b = r.big[0], s = 1 + b * 1.05, S = r.ph; S.g.scale.setScalar(s); S.g.rotation.set(0, b * -0.02, (r.a * 0.16 + ((r.seed % 7) - 3) * 0.012) * (1 - b)); const px = -S.w / 2 * (1 - b) - b * 66, py = 9 + b * (i === 2 ? 150 : 8); S.g.position.set(px + Math.sin(S.g.rotation.z) * -9, py, 6 + b * 60); S.roll.value.set(-0.06, 0.0012 * (1 - b), 0.02 + r.a * 0.05, 0.0022 * (1 - b) + Math.sin(T * 1.1 + r.seed) * 0.0004); }
      if (r.pg) { const o = e((t - 0.26) / 0.5), b = r.big[1], S = r.pg; S.g.scale.setScalar(1 + b * 0.55); S.g.position.set(66, 4 + b * (i === 2 ? 60 : 4), -6 + b * 60); S.g.rotation.z = r.a * -0.03 - ((r.seed % 7) - 3) * 0.005; S.roll.value.set(1.75 * (1 - o) - 0.1 + r.a * 0.04, (1 - o) * 0.012 + (0.0011 + Math.sin(T * 0.8 + r.seed) * 0.0003) * (1 - b), 0, 0.0004); S.g.visible = o > 0.01; }
      if (r.scrap) { r.scrap.g.position.set(-15, 7, 5); r.scrap.g.rotation.z = r.a * 0.3; r.scrap.roll.value.set(0, 0.012, 0.1, 0.02); } if (r.pay) { r.pay.p.tick(dt, T, false, r.seed); r.pay.t.u.uIn.value = Math.max(0, t - 0.1); }
    });
  }
  private clear() { for (const r of this.rows) { r.ph?.dispose(); r.pg?.dispose(); r.scrap?.dispose(); r.nail.dispose(); r.pay?.p.dispose(); r.pay?.t.dispose(); r.g.removeFromParent(); } this.rows = []; this.has = []; }
  dispose() { this.clear(); this.g.removeFromParent(); }
}
