// WHAT IS FLOWN THROUGH (round 43): the building between two rooms. A corridor of doors, a duct, or, for a distant wing,
// the great building itself: hundreds of lit rooms round a void. Each is built once, straight; the vertex shader bends
// it along the flight's curve, and its first half wears the wing that is left, its second half the one ahead. The light
// is baked into its vertices, so flying it costs nothing.
import * as THREE from 'three';
import { Mason } from './mason';
import { SREP, type Skin, type SMats } from './skins';
import type { WingLook } from './wings';

type V3 = [number, number, number];
export type Kind = 'hall' | 'duct' | 'void';
export const LEN: Record<Kind, number> = { hall: 24, duct: 20, void: 64 };
// placeholders: the skins the straight ones are laid in; the wings' own take their place at the start
const PART: Partial<Record<Skin, [0 | 1, 'wall' | 'floor' | 'ceil' | 'trim']>> = { wallpaper: [0, 'wall'], wallpaper2: [1, 'wall'], carpet: [0, 'floor'], checker: [1, 'floor'], ceiling: [0, 'ceil'], planks: [1, 'ceil'] };
interface L { p: V3; c: V3; r: number }
class Part { m = new Mason(); l: L[] = []; r = 11; rnd() { this.r = (Math.imul(this.r, 1664525) + 1013904223) >>> 0; return this.r / 4294967296; } lamp(p: V3, c: V3, r = 7) { this.l.push({ p, c, r }); } }
const WARM: V3 = [1.0, 0.72, 0.42], COLD: V3 = [0.72, 0.9, 1.0], WHITE: V3 = [1, 0.94, 0.8];
/** a run of corridor from z0 back to z1, in one-metre lengths so that it can bend */
function hall(q: Part, z0: number, z1: number, w: number, h: number, half: (z: number) => boolean) {
  const { m } = q, x = w / 2; m.tone = 0.05;
  for (let z = z0; z > z1; z -= 1) {
    const e = Math.max(z1, z - 1), b = half(z), W: Skin = b ? 'wallpaper2' : 'wallpaper', F: Skin = b ? 'checker' : 'carpet', C: Skin = b ? 'planks' : 'ceiling';
    m.quad([-x, 0, z], [x, 0, z], [x, 0, e], [-x, 0, e], F, 0xffffff, undefined, 1); m.quad([-x, h, e], [x, h, e], [x, h, z], [-x, h, z], C, 0xffffff, undefined, 1); for (let j = 0; j < 3; j++) { const a = (j * h) / 3, c = a + h / 3; m.quad([-x, a, z], [-x, a, e], [-x, c, e], [-x, c, z], W, 0xffffff, undefined, 1); m.quad([x, a, e], [x, a, z], [x, c, z], [x, c, e], W, 0xffffff, undefined, 1); }
    m.box(-x, -x + 0.03, 0, 0.14, e, z, 'metal', 0x6a6458, 'lbf'); m.box(x - 0.03, x, 0, 0.14, e, z, 'metal', 0x6a6458, 'rbf'); for (const [px, py, r, k] of [[-x + 0.13, h - 0.2, 0.07, 0xb0563c], [-x + 0.3, h - 0.12, 0.045, 0x9aa494], [x - 0.14, h - 0.24, 0.05, 0x8a9aa0]] as const) m.rod([px, py, z], [px, py, e], r, 'metal', k, 6);
  }
  for (let z = z0 - 0.8, i = 0; z > z1 + 1; z -= 3.1, i++) {
    m.box(-x, -x + 0.1, 0, h, z - 0.12, z + 0.12, 'metal', 0x8a8474, 'ld'); m.box(x - 0.1, x, 0, h, z - 0.12, z + 0.12, 'metal', 0x8a8474, 'rd'); m.box(-x, x, h - 0.12, h, z - 0.12, z + 0.12, 'metal', 0x8a8474, 'u');
    const c = i % 3 === 1 ? WARM : WHITE; m.box(-0.09, 0.09, h - 0.1, h - 0.05, z - 2.1, z - 0.9, 'lamp', 0xfff0d0); q.lamp([0, h - 0.25, z - 1.5], c, 6);
    // a door on one side or the other, standing open on a lit room
    const s = i % 2 ? 1 : -1, d0 = z - 1.0, d1 = z - 2.0, X = s * x, col = [0xffb050, 0x9ad0ff, 0xc0ffb0, 0xffe0a0][i % 4]; m.box(Math.min(X, X - s * 0.02), Math.max(X, X - s * 0.02), 0, 2.05, d1, d0, 'lamp', col); m.box(X - s * 0.06 - 0.04, X - s * 0.06 + 0.04, 0, 2.12, d0, d0 + 0.09, 'metal', 0xb8a888); m.box(X - s * 0.06 - 0.04, X - s * 0.06 + 0.04, 0, 2.12, d1 - 0.09, d1, 'metal', 0xb8a888); q.lamp([X - s * 0.5, 1.1, z - 1.5], col === 0x9ad0ff ? COLD : WARM, 3.4); if (q.rnd() < 0.7) m.box(X - s * 0.1 - 0.08, X - s * 0.1 + 0.08, 0, 1.3, d1 + 0.25, d1 + 0.6, 'metal', 0x181614);
    m.box(-X + (s > 0 ? 0 : -0.34), -X + (s > 0 ? 0.34 : 0), 0, 0.9 + q.rnd() * 0.7, z - 2.3, z - 1.7, 'metal', 0x6a8078); m.cord([-x * 0.5, h - 0.05, z], [x * 0.4, h - 0.05, z - 2.6], 0.35, 0.014, 0x1c1a18, 7);
  }
}
function duct(q: Part, z0: number, z1: number, half: (z: number) => boolean) {
  const { m } = q, x = 0.95, y0 = 0.45, y1 = 2.25; m.tone = 0.08;
  for (let z = z0, i = 0; z > z1; z -= 1, i++) { const e = Math.max(z1, z - 1), k = half(z) ? 0xb8c4c8 : 0xd8d0c0, S: Skin = 'duct'; m.quad([-x, y0, z], [x, y0, z], [x, y0, e], [-x, y0, e], S, k); m.quad([-x, y1, e], [x, y1, e], [x, y1, z], [-x, y1, z], S, k); m.quad([-x, y0, z], [-x, y0, e], [-x, y1, e], [-x, y1, z], S, k); m.quad([x, y0, e], [x, y0, z], [x, y1, z], [x, y1, e], S, k); for (const [a, b, c, d] of [[-x, -x + 0.06, y0, y1], [x - 0.06, x, y0, y1], [-x, x, y0, y0 + 0.05], [-x, x, y1 - 0.06, y1]]) m.box(a, b, c, d, z - 0.06, z, 'metal', 0x9aa098);
    if (i % 4 === 2) { const s = i % 8 === 2 ? -1 : 1; for (let j = 0; j < 6; j++) m.box(s * x - 0.02, s * x + 0.02, 0.8 + j * 0.2, 0.92 + j * 0.2, z - 0.9, z - 0.15, 'lamp', 0xffc070); q.lamp([s * 0.6, 1.4, z - 0.5], WARM, 4); } if (i % 4 === 0) { m.box(-0.35, 0.35, y1 - 0.05, y1 - 0.02, z - 0.8, z - 0.2, 'lamp', 0xd8f0ff); q.lamp([0, y1 - 0.3, z - 0.5], COLD, 4.5); } if (i % 7 === 4) m.pipe([[-x, y0 + 0.3, z - 0.5], [x, y0 + 0.2, z - 0.5]], 0.06, 'metal', 0xb0563c, 6); }
}
/** the great building: out of the corridor into a shaft of lit rooms, girders and cables, and in at the other side */
function great(q: Part, z0: number, z1: number, half: (z: number) => boolean) {
  const { m } = q, a = z0 - 9, b = z1 + 9; hall(q, z0, a, 2.4, 2.9, half); hall(q, b, z1, 2.4, 2.9, half); m.tone = 0.1; const R = 11, cy = 1.4, cols = [0xffc060, 0xffe0a0, 0x9ad0ff, 0xff9040, 0xc8ffc0, 0xfff0d0];
  for (const e of [a, b]) { const f = e === a ? 1 : -1; for (const [x0, x1, y0, y1] of [[-R, -1.2, cy - R, cy + R], [1.2, R, cy - R, cy + R], [-1.2, 1.2, cy - R, 0], [-1.2, 1.2, 2.9, cy + R]] as const) { if (f > 0) m.quad([x1, y0, e], [x0, y0, e], [x0, y1, e], [x1, y1, e], 'core', 0x8a8478); else m.quad([x0, y0, e], [x1, y0, e], [x1, y1, e], [x0, y1, e], 'core', 0x8a8478); } }
  // the four sides: slabs, piers, and a room in every bay
  for (let z = a; z > b; z -= 3.2) for (let s = 0; s < 4; s++) {
    const P = (u: number, v: number, w: number): V3 => (s === 0 ? [-R - w, cy + u, v] : s === 1 ? [R + w, cy - u, v] : s === 2 ? [-u, cy + R + w, v] : [u, cy - R - w, v]), Q = (u0: number, u1: number, v0: number, v1: number, w0: number, w1: number, sk: Skin | 'lamp', c: number) => { const A = P(u0, v0, w0), B = P(u1, v1, w1); m.box(Math.min(A[0], B[0]), Math.max(A[0], B[0]), Math.min(A[1], B[1]), Math.max(A[1], B[1]), Math.min(A[2], B[2]), Math.max(A[2], B[2]), sk, c); };
    const e = Math.max(b, z - 3.2), hb = half(z), W: Skin = hb ? 'wallpaper2' : 'wallpaper'; Q(-R, R, z - 0.16, z + 0.16, -0.7, 0.2, 'core', 0xb0a898);
    for (let u = -R; u < R - 0.1; u += 3.14) { Q(u - 0.14, u + 0.14, e, z, -0.5, 0.2, 'core', 0xa09888); const r = q.rnd(), c = cols[Math.floor(q.rnd() * 6)]; const o = u + 0.14, p = Math.min(R, u + 3.0), g = z - 0.16, h = e + 0.16;
      if (r < 0.62) { Q(o, p, h, g, 1.9, 2.0, W, 0xffffff); Q(o, p, h, g, 0.0, 0.02, 'lamp', new THREE.Color(c).multiplyScalar(0.1 + q.rnd() * 0.3).getHex()); const l = o + 0.4 + q.rnd() * 1.6; Q(l, l + 0.5, h + 0.5, g - 0.5, -0.02, 0.0, 'lamp', c); if (q.rnd() < 0.5) Q(o + 0.2, o + 0.6, h + 0.3, h + 0.7, -0.06, 0, 'metal', 0x14120f); q.lamp(P((o + p) / 2, (g + h) / 2, -1.2), [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255], 6); }
      else Q(o, p, h, g, 0.3, 0.5, r < 0.8 ? 'brick' : 'corrugated', 0x7a7268); }
  }
  // the wall ahead is more of it: rooms on every storey round the way in, and the lamp over that
  for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) {
    const x0 = -R + i * 3.14, x1 = x0 + 3.14, y0 = cy - R + j * 3.14, y1 = y0 + 3.14, c = cols[Math.floor(q.rnd() * 6)], r = q.rnd(), way = x1 > -1.3 && x0 < 1.3 && y1 > -0.1 && y0 < 3; m.box(x0, x1, y0 - 0.16, y0 + 0.16, b, b + 0.6, 'core', 0xb0a898); if (way) continue; m.box(x0 - 0.14, x0 + 0.14, y0, y1, b, b + 0.5, 'core', 0xa09888);
    if (r < 0.8) { m.box(x0 + 0.14, x1 - 0.14, y0 + 0.16, y1 - 0.16, b + 0.02, b + 0.05, 'lamp', new THREE.Color(c).multiplyScalar(0.08 + q.rnd() * 0.22).getHex()); const l = x0 + 0.5 + q.rnd() * 1.4; m.box(l, l + 0.7, y1 - 0.7, y1 - 0.5, b + 0.05, b + 0.1, 'lamp', c); for (let n = 0; n < 2; n++) { const f = x0 + 0.3 + q.rnd() * 2.2; m.box(f, f + 0.25 + q.rnd() * 0.4, y0 + 0.16, y0 + 0.7 + q.rnd() * 1.2, b + 0.05, b + 0.14, 'metal', 0x14120f); } } else m.box(x0 + 0.14, x1 - 0.14, y0 + 0.16, y1 - 0.16, b + 0.1, b + 0.2, 'corrugated', 0x8a8278);
    if ((i + j) % 2) q.lamp([(x0 + x1) / 2, (y0 + y1) / 2, b + 1.6], [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255], 5);
  }
  m.box(-1.5, -1.2, 0, 3.1, b, b + 0.7, 'metal', 0xd8a030); m.box(1.2, 1.5, 0, 3.1, b, b + 0.7, 'metal', 0xd8a030); m.box(-1.5, 1.5, 2.9, 3.2, b, b + 0.7, 'metal', 0xd8a030); m.box(-0.8, 0.8, 3.0, 3.1, b + 0.7, b + 0.76, 'lamp', 0xfff0d0); q.lamp([0, 2.6, b + 1.6], WHITE, 8);
  // the bridge over the drop: a grating, its rails, a lamp on every post
  for (let z = a, i = 0; z > b; z -= 1.6, i++) { const e = Math.max(b, z - 1.6), k = half(z) ? 0x9aa8ac : 0xb0a48c; for (let w = 0; w < 4; w++) m.box(-1.15 + w * 0.6, -0.62 + w * 0.6, -0.08, 0, e + 0.05, z, 'metal', k); for (const x of [-1.2, 1.2]) { m.box(x - 0.03, x + 0.03, -0.1, 1.05, z - 0.03, z + 0.03, 'metal', 0xd8a030); m.box(x - 0.025, x + 0.025, 1.0, 1.05, e, z, 'metal', 0xd8a030); m.box(x - 0.02, x + 0.02, 0.5, 0.54, e, z, 'metal', 0xa88848); m.box(x - 0.08, x + 0.08, -0.3, -0.08, e, z, 'metal', 0x8a5a3c); if (i % 3 === 1) { m.box(x - 0.06, x + 0.06, 1.05, 1.22, z - 0.06, z + 0.06, 'lamp', half(z) ? 0xc8ecff : 0xffd890); q.lamp([x * 0.8, 1.3, z], half(z) ? COLD : WARM, 5); } } }
  for (let z = a - 4, i = 0; z > b + 2; z -= 5.3, i++) { const s = i % 2 ? 1 : -1; m.box(-R, R, cy + s * (2.6 + (i % 3)), cy + s * (2.6 + (i % 3)) + 0.4, z - 0.2, z + 0.2, 'metal', 0x9a5a3c); m.box(s * (3 + (i % 4)), s * (3 + (i % 4)) + 0.4, cy - R, cy + R, z - 2.2, z - 1.8, 'metal', 0x7a7468); m.cord([-R, cy + 5, z], [R, cy + 2 - i % 4, z - 3], 2.4, 0.05, 0x1a1816, 14); q.lamp([s * 3, cy, z], WARM, 6); }
}
const BEND = /* glsl */`uniform vec3 uB[4]; uniform float uL, uRoll;
vec3 bz(float s) { float r = 1.0 - s; return uB[0] * r * r * r + uB[1] * 3.0 * r * r * s + uB[2] * 3.0 * r * s * s + uB[3] * s * s * s; }
vec3 bd(float s) { float r = 1.0 - s; return (uB[1] - uB[0]) * r * r + (uB[2] - uB[1]) * 2.0 * r * s + (uB[3] - uB[2]) * s * s; }
vec3 bend(vec3 p) { float s = clamp(-p.z / uL, 0.0, 1.0); vec3 d = normalize(bd(s)), r = normalize(cross(d, vec3(0.0, 1.0, 0.0))), u = cross(r, d); float a = sin(s * 3.14159) * uRoll, c = cos(a), n = sin(a); vec2 q = p.xy - vec2(0.0, 1.45); q = vec2(q.x * c - q.y * n, q.x * n + q.y * c) + vec2(0.0, 1.45); return bz(s) + r * q.x + u * q.y; }`;
export class Tunnel {
  readonly g = new THREE.Group(); private mats = new Map<string, THREE.ShaderMaterial>(); readonly len: number; private u = { uB: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] }, uL: { value: 1 }, uRoll: { value: 0 }, uK: { value: 1 } };
  constructor(readonly kind: Kind, private S: SMats) {
    const L = (this.len = LEN[kind]), q = new Part(), half = (z: number) => z < -L / 2; if (kind === 'hall') hall(q, 0, -L, 2.4, 2.9, half); else if (kind === 'duct') { hall(q, 0, -3, 2.4, 2.9, half); duct(q, -3, -L + 3, half); hall(q, -L + 3, -L, 2.4, 2.9, half); } else great(q, 0, -L, half);
    this.u.uL.value = L; const grp = q.m.build(S, false); for (const me of [...grp.children] as THREE.Mesh[]) this.dress(me, q.l); this.g.add(grp); this.g.visible = false;
  }
  private dress(me: THREE.Mesh, ls: L[]) {
    const src = me.material as THREE.MeshLambertMaterial, lamp = src === this.S.lamp, key = lamp ? 'lamp' : Object.keys(this.S).find((k) => k.startsWith('s_') && this.S[k] === src)!.slice(2), P = me.geometry.attributes.position, N = me.geometry.attributes.normal, C = me.geometry.attributes.color as THREE.BufferAttribute;
    if (!lamp) for (let i = 0; i < P.count; i++) { let r = 0.035, g = 0.032, b = 0.03; const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i); for (const l of ls) { const dz = l.p[2] - z; if (Math.abs(dz) > l.r) continue; const dx = l.p[0] - x, dy = l.p[1] - y, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > l.r) continue; const w = (1 - d / l.r) ** 2, k = (Math.max(0, (dx * nx + dy * ny + dz * nz) / (d + 0.01)) * 0.8 + 0.2) * w * (2.2 / (0.5 + d * 0.35)); r += l.c[0] * k; g += l.c[1] * k; b += l.c[2] * k; } C.setXYZ(i, C.getX(i) * r, C.getY(i) * g, C.getZ(i) * b); }
    else for (let i = 0; i < C.count; i++) C.setXYZ(i, C.getX(i) * 3.4, C.getY(i) * 3.4, C.getZ(i) * 3.4);
    const mt = new THREE.ShaderMaterial({ uniforms: { ...this.u, map: { value: lamp ? null : src.map }, tint: { value: new THREE.Color(1, 1, 1) }, rep: { value: 1 }, uM: { value: lamp ? 0 : 1 } }, vertexShader: `attribute vec3 color; varying vec3 vC; varying vec2 vU; varying float vZ; uniform float rep; ${BEND} void main() { vC = color; vU = uv * rep; vec4 q = viewMatrix * vec4(bend(position), 1.0); vZ = -q.z; gl_Position = projectionMatrix * q; }`, fragmentShader: `varying vec3 vC; varying vec2 vU; varying float vZ; uniform sampler2D map; uniform vec3 tint; uniform float uM, uK; void main() { vec3 c = vC * tint * uK; if (uM > 0.5) c *= texture2D(map, vU).rgb; ${this.kind === 'void' ? 'c = mix(c, vec3(0.105, 0.082, 0.06), 1.0 - exp(-vZ * 0.022));' : ''} gl_FragColor = vec4(c, 1.0); }`, side: THREE.DoubleSide });
    this.mats.set(key, mt); me.material = mt; me.frustumCulled = false; me.castShadow = me.receiveShadow = false;
  }
  /** wear the two wings, bend along the curve */
  set(from: WingLook, to: WingLook, B: THREE.Vector3[], roll: number) {
    for (const [k, mt] of this.mats) { const p = PART[k as Skin]; if (!p) { mt.uniforms.rep.value = 1; continue; } const l = p[0] ? to : from, [skin, col] = p[1] === 'wall' ? [l.wall[l.wall.length - 1][1], l.wall[l.wall.length - 1][2]] : p[1] === 'floor' ? l.floor : l.ceil; mt.uniforms.map.value = (this.S['s_' + skin] as THREE.MeshLambertMaterial).map; mt.uniforms.rep.value = this.kind === 'void' && p[1] === 'wall' ? 1 : 1 / (SREP[skin] ?? 1); (mt.uniforms.tint.value as THREE.Color).setHex(col); }
    B.forEach((b, i) => this.u.uB.value[i].copy(b)); this.u.uRoll.value = roll;
  }
  /** a point on its curve at camera height, and the way on */
  at(s: number, h: number, p: THREE.Vector3, d: THREE.Vector3) { const B = this.u.uB.value, r = 1 - s; p.set(0, 0, 0).addScaledVector(B[0], r * r * r).addScaledVector(B[1], 3 * r * r * s).addScaledVector(B[2], 3 * r * s * s).addScaledVector(B[3], s * s * s); d.set(0, 0, 0).addScaledVector(B[0], -r * r).addScaledVector(B[1], r * r - 2 * r * s).addScaledVector(B[2], 2 * r * s - s * s).addScaledVector(B[3], s * s).normalize(); p.y += h; }
  dispose() { this.g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); for (const m of this.mats.values()) m.dispose(); this.g.removeFromParent(); }
}
