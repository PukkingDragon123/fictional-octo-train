// WORDS IN THE ROUND (round 43): the game's own pixel letters, cut out of metal a pixel at a time. Every pixel of a
// letter is a small block: its upper edge catches the lamp, its lower one is in shade, its sides are dark, and a plate a
// pixel wider stands behind it, so it reads over any scene. Letters hang by their tops: they swing in one by one, shake
// when the current is on, light up from the foot as a hold fills them, and shine where the pointer passes.
//   new Type({ px: 4.5, ramp: RAMP.gold, max: 620 }).say('Blade')     .w .h (design pixels)
import * as THREE from 'three';

export type Ramp = [number, number, number];
/** top, middle and foot of a letter's face */
export const RAMP = {
  gold: [0xfffbe6, 0xffdc8c, 0xd8923a] as Ramp, cream: [0xfffaea, 0xf2e6c6, 0xcdb88c] as Ramp, steel: [0xe8e4d6, 0xb0aa98, 0x767062] as Ramp, green: [0xf0fff2, 0xb0f4c0, 0x54b880] as Ramp, blue: [0xf0fbff, 0xb0e0ff, 0x5a9ccc] as Ramp, red: [0xffe8d8, 0xff9a70, 0xc84828] as Ramp, dim: [0xc4bea8, 0x989078, 0x645e4c] as Ramp,
};
const UP = 12, H = 17; // the baseline from the cell's top, the cell's height
interface Glyph { adv: number; pos: number[]; nor: number[]; top: number }
const cache = new Map<string, Glyph>(); let pen: CanvasRenderingContext2D | null = null;
/** drawn by hand, a pixel a character: what the font has no letter for */
const OWN: Record<string, string[]> = { '\u2192': ['...#...', '...##..', '######.', '#######', '######.', '...##..', '...#...'] };
function bits(ch: string): { w: number; on: (x: number, y: number) => boolean; adv: number } {
  const own = OWN[ch]; if (own) { const w = own[0].length; return { w, adv: w + 1, on: (x, y) => own[y - 5]?.[x] === '#' }; }
  if (!pen) { const cv = document.createElement('canvas'); cv.width = 32; cv.height = 24; pen = cv.getContext('2d', { willReadFrequently: true })!; } const c = pen; c.font = '16px Alagard'; c.textBaseline = 'alphabetic'; c.clearRect(0, 0, 32, 24); c.fillStyle = '#fff'; c.fillText(ch, 4, UP + 1); const d = c.getImageData(0, 0, 32, 24).data; return { w: 26, adv: Math.round(c.measureText(ch).width), on: (x, y) => x > -4 && x < 28 && y > -2 && y < 22 && d[((y + 1) * 32 + x + 4) * 4 + 3] > 110 };
}
/** one letter as blocks: x right, y up from the baseline, z out; nor = nx, ny, nz, what (-1..1 a face and its edge, 2 a side, 3 the plate) */
function glyph(ch: string, deep: number, plate: boolean): Glyph {
  const key = ch + '|' + deep + plate, had = cache.get(key); if (had) return had; const b = bits(ch), g: Glyph = { adv: b.adv, pos: [], nor: [], top: UP };
  const quad = (p: number[], n: [number, number, number], w: number) => { g.pos.push(...p); g.nor.push(...n, w); }, Y = (y: number) => UP - y;
  for (let y = -1; y < 20; y++) for (let x = -3; x < b.w; x++) {
    if (!b.on(x, y)) continue; const u = !b.on(x, y - 1), d = !b.on(x, y + 1), l = !b.on(x - 1, y), r = !b.on(x + 1, y), e = u ? 1 : d ? -1 : l ? 0.5 : r ? -0.5 : 0, z = deep, X = x + 1, t = Y(y), f = Y(y + 1); quad([x, f, z, X, f, z, X, t, z, x, t, z], [0, 0, 1], e);
    if (u) quad([x, t, z, X, t, z, X, t, 0, x, t, 0], [0, 1, 0], 2); if (d) quad([x, f, 0, X, f, 0, X, f, z, x, f, z], [0, -1, 0], 2); if (l) quad([x, f, 0, x, f, z, x, t, z, x, t, 0], [-1, 0, 0], 2); if (r) quad([X, f, z, X, f, 0, X, t, 0, X, t, z], [1, 0, 0], 2);
  }
  if (plate) for (let y = -2; y < 21; y++) for (let x = -4; x < b.w + 1; x++) { let on = false; for (let i = -1; i < 2 && !on; i++) for (let j = -1; j < 2 && !on; j++) on = b.on(x + i, y + j); if (!on) continue; let X = x + 1; for (; X < b.w + 1; X++) { let o = false; for (let i = -1; i < 2 && !o; i++) for (let j = -1; j < 2 && !o; j++) o = b.on(X + i, y + j); if (!o) break; } const t = Y(y), f = Y(y + 1); quad([x, f, 0, X, f, 0, X, t, 0, x, t, 0], [0, 0, 1], 3); x = X; }
  cache.set(key, g); return g;
}
const V = /* glsl */`
attribute vec4 aN; attribute vec3 aL; uniform float uIn, uOut, uTime, uShake, uTurn; varying vec3 vN, vW; varying vec4 vI; varying vec2 vG;
void main() {
  float t = max(0.0, uIn - aL.y * 0.022), sw = exp(-5.5 * t) * cos(13.0 * t) * 1.7, a = sw + sin(uTime * 1.25 + aL.y * 0.8 + aL.x * 0.05) * 0.035 + uShake * sin(uTime * 61.0 + aL.y * 5.1) * 0.22 + uTurn;
  float o = clamp(uOut * 1.7 - aL.y * 0.018, 0.0, 1.0); a -= o * 1.7; float ca = cos(a), sa = sin(a); vec3 p = position - vec3(aL.x, aL.z, 0.0);
  p = vec3(p.x, p.y * ca - p.z * sa, p.y * sa + p.z * ca); p *= step(0.001, t) * step(o, 0.985); p += vec3(aL.x, aL.z, 0.0); vec4 q = modelViewMatrix * vec4(p, 1.0); vW = q.xyz;
  vN = normalMatrix * vec3(aN.x, aN.y * ca - aN.z * sa, aN.y * sa + aN.z * ca); vI = vec4(aN.w, position.y - aL.z + ${UP}.0, aL.y, 0.0); vG = position.xy; gl_Position = projectionMatrix * q;
}`;
const F = /* glsl */`
uniform vec3 uA, uB, uC, uP; uniform float uLit, uFill, uTime, uHot; varying vec3 vN, vW; varying vec4 vI; varying vec2 vG;
float h2(vec2 p) { return fract(sin(dot(p, vec2(41.7, 289.3))) * 43758.5); }
void main() {
  vec3 N = normalize(vN); float w = vI.x * 0.5, y = clamp((vI.y - 1.0) / 10.0, 0.0, 1.0), k = max(0.0, dot(N, normalize(vec3(-0.45, 0.7, 0.62)))), near = exp(-dot(vW.xy - uP.xy, vW.xy - uP.xy) / (uP.z * uP.z)); vec3 c;
  if (w > 2.5) c = vec3(0.012, 0.010, 0.007) + vec3(0.05, 0.035, 0.015) * near;
  else {
    vec3 base = y > 0.5 ? mix(uB, uA, (y - 0.5) * 2.0) : mix(uC, uB, y * 2.0); float n = h2(floor(vG + 0.001)), wear = step(0.93, h2(floor(vG * 0.5) + 7.0));
    if (w > 1.5) c = uC * uC * (0.16 + 0.75 * k); else { float e = w > 0.75 ? 1.32 : w < -0.75 ? 0.62 : w > 0.25 ? 1.1 : w < -0.25 ? 0.84 : 1.0; c = base * e * (0.93 + 0.12 * n) * (1.0 - 0.18 * wear) * (0.5 + 0.62 * k); float g = vG.x * 0.5 + vG.y - mod(uTime * 46.0, 420.0) + 30.0; c += base * 0.7 * smoothstep(5.0, 0.0, abs(g)); }
    c *= uLit; c += base * near * (w > 1.5 ? 0.22 : 0.42);
    float line = uFill * 13.5 + sin(vG.x * 0.9 + uTime * 9.0) * 0.6 * step(0.01, uFill), hot = step(vI.y, line) * step(0.001, uFill); c = mix(c, mix(vec3(1.0, 0.34, 0.05), vec3(1.0, 0.86, 0.42), clamp(1.0 - (line - vI.y) / 7.0, 0.0, 1.0)) * (w > 1.5 ? 0.5 : 1.0 + 0.25 * n), hot); c = mix(c, vec3(1.0, 0.95, 0.75), uHot * (w > 1.5 ? 0.35 : 0.8));
  }
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;
/** where the pointer's light falls, in the board camera's own space, and how wide */
export const POINTER = { value: new THREE.Vector3(0, 0, 90) }; export const CLOCK = { value: 0 };
const base = new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: F, side: THREE.DoubleSide });
export interface TypeOpts { px: number; ramp: Ramp; max?: number; lead?: number; deep?: number; plate?: boolean; align?: 'l' | 'c' | 'r' }
export class Type extends THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  w = 0; h = 0; text = ''; readonly u; px: number;
  constructor(readonly o: TypeOpts) {
    const m = base.clone(); m.uniforms = { uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uC: { value: new THREE.Color() }, uP: POINTER, uTime: CLOCK, uIn: { value: 9 }, uOut: { value: 0 }, uShake: { value: 0 }, uTurn: { value: 0 }, uLit: { value: 1 }, uFill: { value: 0 }, uHot: { value: 0 } }; super(new THREE.BufferGeometry(), m); this.u = m.uniforms; this.px = o.px; this.frustumCulled = false; this.layers.set(1); this.ramp(o.ramp); this.scale.setScalar(o.px);
  }
  ramp(r: Ramp) { (this.u.uA.value as THREE.Color).setHex(r[0]); (this.u.uB.value as THREE.Color).setHex(r[1]); (this.u.uC.value as THREE.Color).setHex(r[2]); return this; }
  /** laid out from its own top left (or centre, or right): x right, y down is negative */
  say(s: string) {
    if (s === this.text) return this; this.text = s; const o = this.o, deep = o.deep ?? 2.2, plate = o.plate ?? true, G = (ch: string) => glyph(ch, deep, plate), max = (o.max ?? 1e9) / this.px, wide = (q: string) => { let n = 0; for (const ch of q) n += G(ch).adv; return n; }; const lines: string[] = []; let l = '';
    for (const q of s.split(' ')) { const n = l ? l + ' ' + q : q; if (l && wide(n) > max) { lines.push(l); l = q; } else l = n; } lines.push(l); const lead = o.lead ?? 15, W = lines.map(wide), full = Math.max(...W); let n = 0; for (const q of lines) for (const ch of q) n += G(ch).nor.length / 4;
    const P = new Float32Array(n * 12), N = new Int8Array(n * 16), L = new Float32Array(n * 12), I = n * 4 > 65535 ? new Uint32Array(n * 6) : new Uint16Array(n * 6); let q = 0, idx = 0;
    lines.forEach((ln, j) => { let x = o.align === 'c' ? -W[j] / 2 : o.align === 'r' ? -W[j] : 0; const y = -UP - j * lead; for (const ch of ln) { const g = G(ch), cx = x + g.adv / 2, top = y + UP; for (let k = 0; k < g.nor.length / 4; k++) { for (let v = 0; v < 4; v++) { const a = q * 12 + v * 3, b = q * 16 + v * 4; P[a] = g.pos[k * 12 + v * 3] + x; P[a + 1] = g.pos[k * 12 + v * 3 + 1] + y; P[a + 2] = g.pos[k * 12 + v * 3 + 2]; N[b] = g.nor[k * 4]; N[b + 1] = g.nor[k * 4 + 1]; N[b + 2] = g.nor[k * 4 + 2]; N[b + 3] = Math.round(g.nor[k * 4 + 3] * 2); L[a] = cx; L[a + 1] = idx; L[a + 2] = top; } const e = q * 6, f = q * 4; I[e] = f; I[e + 1] = f + 1; I[e + 2] = f + 2; I[e + 3] = f; I[e + 4] = f + 2; I[e + 5] = f + 3; q++; } x += g.adv; if (ch !== ' ') idx++; } });
    const g = this.geometry; g.dispose(); this.geometry = new THREE.BufferGeometry(); this.geometry.setAttribute('position', new THREE.BufferAttribute(P, 3)); this.geometry.setAttribute('aN', new THREE.BufferAttribute(N, 4)); this.geometry.setAttribute('aL', new THREE.BufferAttribute(L, 3)); this.geometry.setIndex(new THREE.BufferAttribute(I, 1)); this.w = full * this.px; this.h = ((lines.length - 1) * lead + H - 1) * this.px; return this;
  }
  dispose() { this.geometry.dispose(); this.material.dispose(); this.removeFromParent(); }
}
