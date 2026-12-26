// THE FEED: what the great screen is watching. A corner of Level 0 kept for the cameras: the same paper, carpet and ceiling
// felt as the hall's own surfaces, tubes in the ceiling (some dead, one failing), what furniture there is. Four cameras,
// each creeping along its own rail; the picture cuts between them in a burst of snow. Drawn small, a few times a second.
import * as THREE from 'three';
import { all } from './stuff';
import type { HallPack } from './pack';

const CELL = 2.4, HIGH = 2.75;
const MAP = [
  '####################',
  '#....#......#......#',
  '#....#......#..##..#',
  '#..........##..##..#',
  '###.##.............#',
  '#......#....###....#',
  '#......#....#......#',
  '#..##.......#...#..#',
  '#..##....#..#...#..#',
  '#........#.........#',
  '####..####...###.###',
  '#..................#',
  '#...#....##....#...#',
  '#...#....##....#...#',
  '#..................#',
  '####################'];
const solid = (x: number, y: number) => (MAP[y]?.[x] ?? '#') === '#';
const LIT = /* glsl */`
uniform highp sampler2D tMap2; uniform float uT; uniform vec3 uFeet[12];
float h2(vec2 p) { vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float wallAt(vec2 c) { return texelFetch(tMap2, ivec2(clamp(c, vec2(0.), vec2(19., 15.))), 0).r; }
float lampAt(vec2 c) { float h = h2(c + 7.); return wallAt(c) > .5 || mod(c.x + c.y, 2.) > .5 ? 0. : h < .26 ? 0. : h < .34 ? .25 + .75 * step(.35, h2(vec2(floor(uT * 11.), h * 91.))) : 1.; }
vec3 lit(vec3 p, vec3 n) {
  vec2 c = floor(p.xz / ${CELL.toFixed(1)}); float s = 0.;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 k = c + vec2(i, j); float on = lampAt(k); if (on <= 0.) continue; vec3 d = vec3((k.x + .5) * ${CELL.toFixed(1)}, ${(HIGH - .04).toFixed(2)}, (k.y + .5) * ${CELL.toFixed(1)}) - p; float r = dot(d, d); d /= sqrt(r);
    float vis = 1.; for (float t = .2; t < .95; t += .15) { vec2 q = floor((p.xz + d.xz * sqrt(r) * t + n.xz * .05) / ${CELL.toFixed(1)}); vis *= 1. - wallAt(q) * .85; }
    s += on * vis * max(0., dot(n, d)) * max(.12, d.y) * 1.15 / (.35 + r * .42); }
  // the dirt and dark where walls, floor and ceiling meet
  vec2 me = p.xz + n.xz * .06, mc = floor(me / ${CELL.toFixed(1)}), f = me - mc * ${CELL.toFixed(1)}; float oc = 1.;
  for (int k = 0; k < 4; k++) { vec2 g = k == 0 ? vec2(-1., 0.) : k == 1 ? vec2(1., 0.) : k == 2 ? vec2(0., -1.) : vec2(0., 1.); if (dot(g, n.xz) < -.5 || wallAt(mc + g) < .5) continue; float d = k == 0 ? f.x : k == 1 ? ${CELL.toFixed(1)} - f.x : k == 2 ? f.y : ${CELL.toFixed(1)} - f.y; oc *= 1. - .46 * exp(-d / .16) - .18 * exp(-d / .6); }
  if (n.y > .5) for (int k = 0; k < 12; k++) oc *= 1. - .62 * (1. - smoothstep(uFeet[k].z * .35, uFeet[k].z * 1.25, length(p.xz - uFeet[k].xy)));
  s *= oc; float e = min(p.y, ${HIGH.toFixed(2)} - p.y); return vec3(1., .96, .84) * (.055 + s) * (abs(n.y) < .5 ? mix(.55, 1., smoothstep(0., .5, e)) : 1.);
}`;

export class Feed {
  readonly rt = new THREE.WebGLRenderTarget(700, 410, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true });
  readonly scene = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(62, 560 / 328, 0.05, 60);
  /** 1 while the picture is snow (a cut) */
  snow = 1; shot = 0; private at = 0; private acc = 1;
  /** the picture is finer while it is all there is to see */
  fine(on: boolean) { this.rt.setSize(on ? 1120 : 700, on ? 654 : 410); this.acc = 9; }
  /** a floor further down watches its own hall instead (hall.ts): drawn in place of Level 0 */
  own: ((r: THREE.WebGLRenderer, rt: THREE.WebGLRenderTarget) => void) | null = null;
  constructor(pack: HallPack) {
    const m = new Uint8Array(20 * 16 * 4); for (let y = 0; y < 16; y++) for (let x = 0; x < 20; x++) m[(y * 20 + x) * 4] = solid(x, y) ? 255 : 0;
    const t = new THREE.DataTexture(m, 20, 16); t.needsUpdate = true; const uni = { tMap2: { value: t }, uT: all.uT, tTiles: all.tTiles, uFeet: { value: Array.from({ length: 12 }, () => new THREE.Vector3(0, 0, .001)) } }; let foot = 0;
    const P: number[] = [], N: number[] = [], L: number[] = [], q = (a: number[], b: number[], c: number[], d: number[], n: number[], l: number) => { for (const v of [a, b, c, a, c, d]) { P.push(...v); N.push(...n); L.push(l); } };
    for (let y = 0; y < 16; y++) for (let x = 0; x < 20; x++) if (!solid(x, y)) {
      const x0 = x * CELL, x1 = x0 + CELL, z0 = y * CELL, z1 = z0 + CELL, H = HIGH; q([x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0], [0, 1, 0], 7); q([x0, H, z0], [x1, H, z0], [x1, H, z1], [x0, H, z1], [0, -1, 0], 8);
      if (solid(x, y - 1)) q([x0, 0, z0], [x1, 0, z0], [x1, H, z0], [x0, H, z0], [0, 0, 1], 6); if (solid(x, y + 1)) q([x1, 0, z1], [x0, 0, z1], [x0, H, z1], [x1, H, z1], [0, 0, -1], 6);
      if (solid(x - 1, y)) q([x0, 0, z1], [x0, 0, z0], [x0, H, z0], [x0, H, z1], [1, 0, 0], 6); if (solid(x + 1, y)) q([x1, 0, z0], [x1, 0, z1], [x1, H, z1], [x1, H, z0], [-1, 0, 0], 6);
    }
    // where a way narrows, a dropped beam across it
    for (let y = 1; y < 15; y++) for (let x = 1; x < 19; x++) if (!solid(x, y)) {
      const ns = solid(x - 1, y) && solid(x + 1, y), ew = solid(x, y - 1) && solid(x, y + 1); if (ns === ew) continue; const a = ns ? x * CELL : y * CELL, b = a + CELL, m = (ns ? y : x) * CELL + CELL / 2, w = .16, lo = 2.12, H = HIGH, v = (s: number, h: number, d: number) => (ns ? [s, h, d] : [d, h, s]), nn = (d: number) => (ns ? [0, 0, d] : [d, 0, 0]);
      q(v(a, lo, m + w), v(b, lo, m + w), v(b, H, m + w), v(a, H, m + w), nn(1), 6); q(v(b, lo, m - w), v(a, lo, m - w), v(a, H, m - w), v(b, H, m - w), nn(-1), 6); q(v(a, lo, m - w), v(b, lo, m - w), v(b, lo, m + w), v(a, lo, m + w), [0, -1, 0], 9);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('layer', new THREE.Float32BufferAttribute(L, 1));
    const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: uni, vertexShader: 'in float layer; out vec3 vP, vN; flat out int vL; void main(){ vP = position; vN = normal; vL = int(layer + .5); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `precision highp float; precision highp sampler2DArray; uniform sampler2DArray tTiles; in vec3 vP, vN; flat in int vL; out vec4 o; ${LIT}
      void main() { vec2 w = abs(vN.y) > .5 ? vP.xz : abs(vN.x) > .5 ? vec2(vP.z, -vP.y) : vec2(vP.x, -vP.y); vec3 a = texture(tTiles, vec3(w / (vL == 6 ? 2.13 : vL == 7 ? 2. : vL == 9 ? 2.13 : 2.4), float(vL == 9 ? 6 : vL)), -.7).rgb; float fit = 1.;
        if (abs(vN.y) < .5) { float u = w.x, cu = floor(u / 2.4), hu = h2(vec2(cu, floor(abs(vN.x) > .5 ? vP.x : vP.z)) + 3.); vec2 k = vec2(u - (cu + .3 + hu * .4) * 2.4, vP.y - .34);
          if (hu > .55 && abs(k.x) < .062 && abs(k.y) < .092) { a = vec3(.60, .55, .42); if (abs(k.x) > .054 || abs(k.y) > .083) a *= .55; k.y = abs(k.y) - .042; if ((abs(abs(k.x) - .014) < .005 && abs(k.y) < .013)) a *= .12; }
          else if (hu < .10 && abs(k.x) < .30 && abs(vP.y - 2.36) < .16) { vec2 v = vec2(abs(k.x), abs(vP.y - 2.36)); a = v.x > .275 || v.y > .135 ? vec3(.52, .49, .40) : vec3(.42, .39, .31) * (fract(vP.y * 26.) < .5 ? .16 : 1.); }
          else if (vP.y < .11) { a = vec3(.50, .43, .28) * (.85 + .15 * texture(tTiles, vec3(w * 1.7, 7.)).g); fit = vP.y > .10 ? 1.25 : vP.y > .092 ? .55 : 1.; } else if (vP.y < .125) fit = .6; }
        else if (vL == 8) { vec2 k = floor(vP.xz / .6); float t = h2(k + 11.); if (t < .012) { a = vec3(.012); } else a *= .90 + .14 * h2(k); vec2 e = abs(fract(vP.xz / .6) - .5); float m = max(e.x, e.y); if (m > .478) a = vec3(.62, .60, .52) * (m > .494 ? 1.05 : .72); }
        vec3 c = a * fit * lit(vP, normalize(vN));
        if (vL == 8) { vec2 k = floor(vP.xz / ${CELL.toFixed(1)}), f = abs(vP.xz / ${CELL.toFixed(1)} - k - .5); if (f.x < .25 && f.y < .125 && mod(k.x + k.y, 2.) < .5) c = mix(vec3(.05), vec3(1., .96, .82) * 3.2 * (.8 + .2 * step(.03, abs(f.y - .06))), lampAt(k)); }
        o = vec4(c, 1.); }` });
    const room = new THREE.Mesh(g, mat); room.frustumCulled = false; this.scene.add(room);
    // what somebody left there
    const put = (name: string, x: number, z: number, ry: number, y = 0, rx = 0) => {
      const d = pack.things.get(name); if (!d) return; if (y < .5) uni.uFeet.value[foot++ % 12].set(x * CELL, z * CELL, /sofa/.test(name) ? 1.1 : /arm|cab/.test(name) ? .62 : name === 'floorlamp' ? .24 : .42); const o = new THREE.Mesh(d.geo, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { ...uni, tMap: { value: d.map }, tMr: { value: d.mr }, uK: { value: d.k } }, vertexShader: 'uniform float uK; out vec3 vP, vN; out vec2 vUv; void main(){ vec4 p = modelMatrix * vec4(position.xyz * uK, 1.); vP = p.xyz; vN = mat3(modelMatrix) * normal.xyz; vUv = uv; gl_Position = projectionMatrix * viewMatrix * p; }',
        fragmentShader: `precision highp float; uniform sampler2D tMap, tMr; in vec3 vP, vN; in vec2 vUv; out vec4 o; ${LIT} void main() { vec3 a = texture(tMap, vUv).rgb; o = vec4(a * (lit(vP, normalize(vN)) + texture(tMr, vUv).r * 2.), 1.); }` }));
      o.position.set(x * CELL, y, z * CELL); o.rotation.set(rx, ry, 0); o.frustumCulled = false; this.scene.add(o);
    };
    put('armchair', 3.6, 8.3, 0.5); put('floorlamp', 4.3, 7.6, 0); put('chair_dining', 8.4, 5.5, 2.2); put('chair_dining', 9.5, 3.4, -0.4); put('sofa', 15.4, 4.5, -1.2); put('nightstand', 11.4, 9.4, 0.3); put('tv', 11.4, 9.4, 0.4, 0.7); put('chair_wood', 13.2, 11.5, 2.8); put('chair', 5.4, 11.7, 1.0); put('cabinet_wood', 18.4, 14.3, Math.PI);
  }
  /** the cameras: where each starts, which way it looks, how it creeps */
  private place(s: number, t: number) {
    const c = this.cam, S: [number, number, number, number, number, number][] = [[18.3, 11.5, 9, 11.7, .16, 0], [1.5, 13.6, 17, 11.9, .12, 0], [11.3, 1.6, 9.2, 6.0, .08, .05], [13.6, 9.5, 17, 4.2, .12, 0]], [x, z, lx, lz, v, h] = S[s % S.length], L = Math.hypot(lx - x, lz - z), k = Math.min(t * v / CELL, L * .5);
    c.position.set((x + (lx - x) / L * k) * CELL, 1.95 + h, (z + (lz - z) / L * k) * CELL); c.lookAt(lx * CELL + Math.sin(t * .11 + s) * 1.6, 1.05, lz * CELL + Math.cos(t * .09) * 1.2); c.rotateZ(Math.sin(t * .23) * .008);
  }
  /** snap to a still, for a picture */
  settle(s: number, t: number) { this.shot = s; this.at = t; this.snow = 0; this.acc = 9; }
  update(dt: number) { this.at += dt; this.acc += dt; this.snow = Math.max(0, this.snow - dt * 2.6); if (this.at > 17 + (this.shot % 3) * 4) { this.at = 0; this.shot++; this.snow = 1; } }
  draw(r: THREE.WebGLRenderer) {
    if (this.acc < 1 / 14) return; this.acc = 0;
    if (this.own) { this.own(r, this.rt); return; }
    this.place(this.shot, this.at); r.setRenderTarget(this.rt); r.setClearColor(0, 1); r.clear(); r.render(this.scene, this.cam); r.setRenderTarget(null);
  }
  dispose() { this.rt.dispose(); this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) (m.material as THREE.Material).dispose(); }); }
}
