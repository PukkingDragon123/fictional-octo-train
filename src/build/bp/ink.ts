// THE LIVING BLUEPRINT (round 43): build mode redraws the world itself. The picture's own depth and normals become a
// drafting sheet: the floor is deep blue paper with a white grid snapped to the build tiles, walls and furniture are
// white ink over a faint wash, claimed ground glows, and everything alive (units, inhabitants, whatever is being bolted
// together) keeps its full colour. The sheet unrolls tile by tile from the unit's feet and folds back the same way.
// Runs as PixelRenderer.redraw (src/gfx/renderer.ts), between the composite and the screen: one pass, plus a mask of
// what stays in colour (layers LIVE / HELD / BAD drawn flat against the scene's depth).
import * as THREE from 'three';
import { G } from '../../game/G';
import { U } from '../../gfx/materials';
import { CAMU, FS_VERT, FX_COMMON, FX_LIGHT } from '../../gfx/postfx';
import type { RedrawCtx } from '../../gfx/renderer';

/** render layers the mask pass draws: full colour, the held piece, the held piece where it cannot stand */
export const LAYER = { LIVE: 9, HELD: 10, BAD: 11 } as const;
const CLAIMS = 4;

const INK_FRAG = FX_COMMON + FX_LIGHT + /* glsl */`
uniform sampler2D tPost;
uniform sampler2D tNormal;
uniform sampler2D tDepth;
uniform sampler2D tAO;
uniform sampler2D tMask;
uniform sampler2D tMaskD;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uFrom;
uniform float uWave;
uniform vec4 uClaim[${CLAIMS}];
uniform int uClaimN;
uniform vec4 uFoot;      // the held piece's footprint: x0 z0 x1 z1
uniform float uFootOk;   // 1 stands here, -1 cannot, 0 none
uniform vec4 uStop;      // what is in the way: x0 z0 x1 z1
uniform float uStopK;
uniform float uReach;    // the arm's reach drawn round the unit when the spot is too far (0..1)
uniform float uReachR;
uniform vec4 uMark[14];  // what holds a missing material, drawn over in gold
uniform int uMarkN;

float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h12(i), h12(i + vec2(1.0, 0.0)), f.x), mix(h12(i + vec2(0.0, 1.0)), h12(i + 1.0), f.x), f.y); }
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
/** a line of w px where v crosses a multiple of s; g = how fast v runs per pixel */
float rule(float v, float s, float g, float w) { float d = abs(fract(v / s + 0.5) - 0.5) * s / g; return 1.0 - smoothstep(w * 0.5, w * 0.5 + 0.75, d); }
float seg(float v, float g, float w) { return 1.0 - smoothstep(w * 0.5, w * 0.5 + 0.75, abs(v) / g); }
float inBox(vec2 p, vec4 b, float e) { return step(b.x - e, p.x) * step(p.x, b.z + e) * step(b.y - e, p.y) * step(p.y, b.w + e); }

const vec3 INK = vec3(0.90, 0.96, 1.0);
const vec3 RED = vec3(1.0, 0.30, 0.24);

void main() {
  vec2 px = 1.0 / uRes, uv = vUv;
  vec3 was = texture2D(tPost, uv).rgb;
  float dRaw = texture2D(tDepth, uv).r, d = lin(dRaw);
  bool isVoid = dRaw >= 0.99999;
  vec4 nA = texture2D(tNormal, uv);
  vec3 n = nA.xyz * 2.0 - 1.0;
  vec3 fl = unpackFlags(nA.a);
  vec3 P = isVoid ? onPlane(uv, uFloorY) : wpos(uv, d);
  vec3 Q = onPlane(uv, uFrom.y);                 // the sheet under everything
  bool isFloor = !isVoid && fl.x < 0.25 && n.y > 0.7;

  // ---- how far the sheet has unrolled over this tile
  vec2 cell = floor(P.xz);
  float jit = h12(cell);
  float reachT = length(cell + 0.5 - uFrom.xz) + jit * 1.3 + max(0.0, P.y - uFrom.y) * 0.55;
  float t = clamp((uWave - reachT) / 1.9, 0.0, 1.0);
  if (t <= 0.0) {
    // the light of the front falls on the room just before it turns
    float near = exp(-max(0.0, reachT - uWave) * 1.6) * step(0.01, uWave);
    gl_FragColor = vec4(was + vec3(0.10, 0.22, 0.42) * near, 1.0);
    return;
  }
  // the tile flips up out of the floor: a square of paper growing past its edges and settling
  float grow = t < 1.0 ? 1.0 - pow(1.0 - t, 3.0) * (1.0 + 2.2 * t) : 1.0;
  vec2 fc = abs(P.xz - cell - 0.5) * 2.0;
  if (max(fc.x, fc.y) > grow && t < 1.0) { gl_FragColor = vec4(was * 0.72 + vec3(0.05, 0.12, 0.25), 1.0); return; }
  float fresh = 1.0 - smoothstep(0.0, 5.0, uWave - reachT);   // just drawn: wet ink, brighter

  // ---- what stays as it is
  float md = texture2D(tMaskD, uv).r;
  vec4 mk = texture2D(tMask, uv);
  // (the held piece only where it really covers the pixel: a leaf's card has holes)
  bool hit = md < 0.99999 && md <= dRaw + 3e-4 && (mk.r > 0.5 || md > dRaw - 4e-4);
  // (in a dark room they are lifted: the sheet is bright, and who is on it has to read)
  if (hit && mk.r > 0.5) { vec3 lv = was * mix(2.9, 1.0, smoothstep(0.02, 0.6, luma(was))) + 0.02; gl_FragColor = vec4(clamp(mix(vec3(luma(lv)), lv, 1.12), 0.0, 1.0), 1.0); return; }
  bool held = hit && mk.g > 0.5, bad = hit && mk.b > 0.5;

  vec2 vis = uVisOn > 0.5 ? texture2D(uVisTex, ((isFloor || isVoid ? P.xz : P.xz + n.xz * 0.42) - uVisInfo.xy) * uVisInfo.zw).rg : vec2(1.0);
  float seen = clamp(mix(0.42 + 0.3 * vis.g, 1.0, smoothstep(0.1, 0.9, vis.r)), 0.0, 1.0);

  // ---- the paper: blue, fibrous, folded once every six metres, warmer where a lamp stands over it
  float pm = pxm(d);
  vec2 fh = normalize(uCamF.xz);
  vec2 g = vec2(length(vec2(uCamR.x, fh.x / uSinPitch)), length(vec2(uCamR.z, fh.y / uSinPitch))) * pm;
  vec2 q = Q.xz;
  float fib = h12(floor(q * 28.0)) - 0.5, mott = vn(q * 0.55) * 0.6 + vn(q * 2.3) * 0.4 - 0.5;
  vec3 paper = vec3(0.085, 0.265, 0.585) * (1.0 + fib * 0.07 + mott * 0.17);
  vec2 fo = fract(q / 6.0 + 0.13) * 6.0;
  float crease = (smoothstep(0.34, 0.0, fo.x) - smoothstep(5.66, 6.0, fo.x)) + (smoothstep(0.34, 0.0, fo.y) - smoothstep(5.66, 6.0, fo.y));
  paper *= 1.0 + crease * 0.13;
  // a mug stood here once
  vec2 mc = floor(q / 7.0); vec2 mo = (mc + 0.25 + 0.5 * vec2(h12(mc), h12(mc + 9.0))) * 7.0;
  float ring = abs(length(q - mo) - 0.32); if (h12(mc + 3.0) > 0.62) paper = mix(paper, paper * vec3(0.72, 0.78, 0.86), (1.0 - smoothstep(0.02, 0.06, ring)) * 0.7 * step(0.25, vn(q * 5.0)));
  float lamp = clamp(luma(gridAt(P.xz)) * 0.55, 0.0, 1.0);
  paper *= 0.9 + 0.3 * lamp;

  // ---- claimed ground: lighter, with a dashed line walking round it
  float claim = 0.0, rim = 0.0, dash = 0.0;
  for (int i = 0; i < ${CLAIMS}; i++) {
    if (i >= uClaimN) break;
    vec2 v = P.xz - uClaim[i].xy; float r = length(v), R = uClaim[i].z;
    claim = max(claim, step(r, R));
    rim = max(rim, step(r, R) * exp(-(R - r) * 0.9));
    float a = atan(v.y, v.x) * R;
    dash = max(dash, (1.0 - smoothstep(1.1, 2.0, abs(r - R) / (0.5 * (g.x + g.y)))) * step(0.34, fract(a * 0.8 - uTime * 0.35)));
  }
  paper = mix(paper, paper * vec3(0.95, 1.28, 1.2) + vec3(0.0, 0.045, 0.045), claim * 0.8) + vec3(0.05, 0.16, 0.17) * rim * (0.8 + 0.2 * sin(uTime * 2.0));

  // ---- the grid, snapped to the tiles
  float minor = max(rule(P.x, 1.0, g.x, 1.0), rule(P.z, 1.0, g.y, 1.0));
  float fine = max(rule(P.x, 0.25, g.x, 1.0), rule(P.z, 0.25, g.y, 1.0));
  float major = max(rule(P.x, 5.0, g.x, 2.0), rule(P.z, 5.0, g.y, 2.0));
  // a light runs along the lines now and then, as if the pen were still going over them
  float run = smoothstep(0.93, 1.0, sin((P.x + P.z) * 0.22 - uTime * 0.7)) * 0.3;
  float grid = max(max(minor * (0.52 + run), fine * 0.09), major * (0.82 + run * 0.5));

  vec3 c;
  float ink = 0.0;
  float ao = texture2D(tAO, uv).r;
  if (isFloor || isVoid) {
    c = paper;
    float step2 = clamp(P.y - uFrom.y, -1.0, 1.0);
    c *= 1.0 + step2 * 0.12;
    ink = grid * (isVoid ? 0.35 : 1.0);
    if (isVoid) c *= 0.55;
    c *= mix(0.62, 1.0, ao);
  } else {
    // a wash: tops catch the light, the two sides fall away; what the thing is made of is left as pencil
    float top = clamp(n.y, 0.0, 1.0), side = abs(n.x) > abs(n.z) ? 1.0 : 0.0;
    float h = clamp((P.y - uFrom.y) / 2.7, 0.0, 1.0);
    c = mix(mix(vec3(0.105, 0.325, 0.66), vec3(0.075, 0.235, 0.53), side), vec3(0.25, 0.51, 0.84), top);
    c *= 0.88 + 0.22 * h + fib * 0.05;
    float hatch = rule(P.y + (side > 0.5 ? P.z : P.x), 0.16, pm * 1.25, 1.0) * (1.0 - top);
    c += vec3(0.10, 0.16, 0.18) * hatch * (side > 0.5 ? 0.42 : 0.16);
    float l0 = luma(was);
    float pen = max(abs(l0 - luma(texture2D(tPost, uv + vec2(px.x, 0.0)).rgb)), abs(l0 - luma(texture2D(tPost, uv + vec2(0.0, px.y)).rgb)));
    ink = smoothstep(0.045, 0.2, pen) * 0.34;
    c *= mix(0.8, 1.0, ao);
    if (emitterOf(nA.a) > 0.5) c = mix(c, was * 1.15, 0.85);
  }
  c *= mix(0.72, 1.0, seen);

  // ---- the outline: whatever stands in front of something else is drawn round, folds get a lighter line
  vec2 offs[4] = vec2[4](vec2(0.0, px.y), vec2(0.0, -px.y), vec2(px.x, 0.0), vec2(-px.x, 0.0));
  float thr = 0.05 + pm * 2.6, edge = 0.0, fold = 0.0, liveRim = 0.0, heldRim = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 o = uv + offs[i];
    float r2 = texture2D(tDepth, o).r, d2 = lin(r2);
    vec4 m2 = texture2D(tMask, o); float md2 = texture2D(tMaskD, o).r;
    bool h2 = md2 < 0.99999 && md2 <= r2 + 3e-4 && (m2.r > 0.5 || md2 > r2 - 4e-4);
    if (h2 && m2.r > 0.5) liveRim = 1.0;
    if (h2 != hit && (held || bad)) heldRim = 1.0;
    if (isVoid) continue;
    vec4 b = texture2D(tNormal, o);
    if (!isFloor && d2 - d > thr) edge = 1.0;
    else if (!isFloor && abs(d2 - d) < thr) fold = max(fold, smoothstep(0.2, 0.55, 1.0 - dot(n, b.xyz * 2.0 - 1.0)));
  }
  ink = max(ink, max(edge * 0.98, fold * 0.8));
  ink *= mix(0.5, 1.0, seen);
  vec3 pen3 = INK;

  // ---- the arm's reach, when the spot is past it
  if (uReach > 0.01) {
    vec2 v = P.xz - uFrom.xz; float r = length(v);
    float rl = (1.0 - smoothstep(1.0, 2.0, abs(r - uReachR) / (0.5 * (g.x + g.y)))) * step(0.42, fract(atan(v.y, v.x) * uReachR * 0.9));
    if (isFloor) { c = mix(c, c * vec3(1.35, 0.75, 0.8), step(uReachR, r) * 0.35 * uReach); if (rl > 0.0) { ink = max(ink, rl * uReach); pen3 = mix(pen3, RED, rl * uReach); } }
  }
  // ---- where the held piece would stand: a lit plot, corner brackets, dimension lines with their ticks
  if (abs(uFootOk) > 0.01 && (isFloor || held || bad)) {
    vec3 tone = uFootOk > 0.0 ? vec3(0.62, 0.90, 1.0) : RED;
    if (isFloor) {
      float in1 = inBox(P.xz, uFoot, 0.0);
      float hat = uFootOk > 0.0 ? 0.0 : rule(P.x + P.z, 0.25, (g.x + g.y) * 0.75, 2.0);
      c = mix(c, c * 0.8 + tone * 0.30, in1 * 0.75);
      ink = max(ink, in1 * hat * 0.55); pen3 = mix(pen3, tone, in1 * hat);
      float ex = min(abs(P.x - uFoot.x) / g.x, abs(P.x - uFoot.z) / g.x), ez = min(abs(P.z - uFoot.y) / g.y, abs(P.z - uFoot.w) / g.y);
      float on = inBox(P.xz, uFoot, 0.03);
      float cx = min(abs(P.x - uFoot.x), abs(P.x - uFoot.z)), cz = min(abs(P.z - uFoot.y), abs(P.z - uFoot.w));
      float br = on * max(step(ex, 1.6) * step(cz, 0.24), step(ez, 1.6) * step(cx, 0.24));
      // dimension lines, a quarter metre out, toward the eye
      vec2 dl = vec2(uCamF.x > 0.0 ? uFoot.x - 0.26 : uFoot.z + 0.26, uCamF.z > 0.0 ? uFoot.y - 0.26 : uFoot.w + 0.26);
      float inX = step(uFoot.x, P.x) * step(P.x, uFoot.z), inZ = step(uFoot.y, P.z) * step(P.z, uFoot.w);
      float dm = max(seg(P.z - dl.y, g.y, 1.0) * inX, seg(P.x - dl.x, g.x, 1.0) * inZ);
      float tk = max(step(ex, 0.8) * step(abs(P.z - dl.y), 0.11), step(ez, 0.8) * step(abs(P.x - dl.x), 0.11));
      float all = max(br, max(dm * 0.9, tk));
      ink = max(ink, all); pen3 = mix(pen3, uFootOk > 0.0 ? vec3(1.0) : RED, all);
    }
  }
  if (held || bad) {
    // translucent: the sheet's grid shows through the wash
    float thru = max(rule(Q.x, 1.0, g.x, 1.0), rule(Q.z, 1.0, g.y, 1.0));
    float hs = rule(P.y - uTime * 0.12, 0.13, pm, 1.0);
    float li = luma(c);
    c = bad ? mix(paper * 0.55, vec3(0.86, 0.17, 0.15) * (0.55 + li * 1.3), 0.80) + vec3(0.12, 0.02, 0.02) * hs : mix(paper * 0.75, c * 1.05 + vec3(0.09, 0.22, 0.40), 0.72) + vec3(0.05, 0.12, 0.17) * hs;
    c = mix(c, INK, thru * 0.14);
    ink = max(max(edge, fold), max(heldRim, ink * 0.8)); pen3 = bad ? vec3(1.0, 0.72, 0.66) : vec3(1.0);
  }
  // ---- the thing in the way: its own lines go red and knock
  if (uStopK > 0.01 && !held && !bad) {
    float k = inBox(P.xz, uStop, 0.07) * uStopK * step(uFrom.y - 0.2, P.y);
    float beat = 0.72 + 0.28 * sin(uTime * 14.0);
    c = mix(c, mix(c, vec3(0.70, 0.10, 0.12), 0.62), k * beat * (isFloor ? 0.5 : 1.0));
    pen3 = mix(pen3, RED * 1.1, k); ink = mix(ink, max(ink, edge), k);
  }
  // ---- what holds something a site is waiting for: gone over in gold
  if (uMarkN > 0 && !held && !bad) {
    float gk = 0.0; for (int i = 0; i < 14; i++) { if (i >= uMarkN) break; gk = max(gk, inBox(P.xz, uMark[i], 0.05)); }
    if (gk > 0.0 && P.y < uFrom.y + 2.4) { vec3 au = vec3(1.0, 0.80, 0.34); float g2 = 0.8 + 0.2 * sin(uTime * 3.5 - (P.x + P.z) * 2.0); c = isFloor ? c + au * 0.13 * g2 : mix(c, au * (0.40 + luma(c) * 1.35), 0.86 * g2); pen3 = mix(pen3, vec3(1.0, 0.93, 0.66), 0.9); if (!isFloor) ink = max(ink, edge); }
  }
  c = mix(c, pen3, clamp(ink * mix(0.7, 1.0, seen) + 0.0, 0.0, 1.0));
  if (isFloor && dash > 0.0) c = mix(c, vec3(0.78, 1.0, 0.98), dash);
  // a dark line keeps anyone alive clear of the drawing
  if (liveRim > 0.5) c = vec3(0.015, 0.05, 0.13);
  // ---- fresh from the wave: wet, bright, a white seam round each tile as it lands
  c += vec3(0.16, 0.30, 0.42) * fresh * fresh;
  if (t < 1.0) c = mix(c, vec3(1.0), smoothstep(grow - 0.14, grow, max(fc.x, fc.y)) * 0.9 * (1.0 - t * t));
  vec2 vq = vUv - 0.5; c *= 1.0 - dot(vq, vq) * 0.42;
  gl_FragColor = vec4(floor(clamp(c, 0.0, 1.0) * 63.0 + 0.5) / 63.0, 1.0);
}
`;

export class Ink {
  /** 0 folded away .. 1 the whole sheet out */
  on = false; r = 0;
  private rt: THREE.WebGLRenderTarget | null = null; private mask: THREE.WebGLRenderTarget | null = null;
  private mat: THREE.ShaderMaterial | null = null;
  private flat: Record<number, THREE.MeshBasicMaterial> = {};
  /** extra roots that keep their colour (the piece being bolted together, flying parts) */
  readonly live = new Set<THREE.Object3D>();
  private marked = new WeakSet<THREE.Object3D>(); private markT = 0;
  readonly u = {
    ...CAMU, uLightTex: U.uLightTex, uLightInfo: U.uLightInfo, uGridScale: U.uGridScale, uVisTex: U.uVisTex, uVisInfo: U.uVisInfo, uVisOn: U.uVisOn,
    uPlayerPos: U.uPlayerPos, uFogNear: U.uFogNear, uFogFar: U.uFogFar, uTime: U.uTime,
    uSpotOn: { value: 0 }, uSpotPos: { value: new THREE.Vector3() }, uSpotDir: { value: new THREE.Vector3() }, uSpotCos: { value: new THREE.Vector2() }, uSpotRange: { value: 1 }, uSpotCol: { value: new THREE.Vector3() },
    tPost: { value: null as THREE.Texture | null }, tNormal: { value: null as THREE.Texture | null }, tDepth: { value: null as THREE.Texture | null }, tAO: { value: null as THREE.Texture | null },
    tMask: { value: null as THREE.Texture | null }, tMaskD: { value: null as THREE.Texture | null },
    uRes: { value: new THREE.Vector2() }, uFrom: { value: new THREE.Vector3() }, uWave: { value: 0 },
    uClaim: { value: Array.from({ length: CLAIMS }, () => new THREE.Vector4()) }, uClaimN: { value: 0 },
    uFoot: { value: new THREE.Vector4() }, uFootOk: { value: 0 }, uStop: { value: new THREE.Vector4() }, uStopK: { value: 0 }, uReach: { value: 0 }, uReachR: { value: 7 }, uMark: { value: Array.from({ length: 14 }, () => new THREE.Vector4()) }, uMarkN: { value: 0 },
  };
  /** how far the sheet reaches when it is all out (past the corners of the widest view) */
  readonly R = 44;

  /** once a frame while there is anything of the sheet to see */
  update(dt: number) {
    const p = G.local;
    // out like a rolled sheet let go; back a little quicker
    if (this.on) this.r = Math.min(this.R, this.r + dt * (9 + this.r * 2.1)); else this.r = Math.max(0, this.r - dt * (16 + this.r * 2.8));
    this.u.uWave.value = this.r;
    const shown = this.r > 0.001;
    if (p && shown) { const z = G.zones.get(p.zoneKey); if (this.on || this.r > 1) this.u.uFrom.value.set(p.x, z?.heightAt(Math.floor(p.x), Math.floor(p.z)) ?? 0, p.z); }
    if (shown && !G.pr.redraw) G.pr.redraw = (c) => this.draw(c);
    if (!shown && G.pr.redraw) G.pr.redraw = null;
    if (shown && (this.markT -= dt) <= 0) { this.markT = 0.4; this.mark(); }
  }
  /** everybody alive, and what is being built, is drawn into the mask */
  private mark() {
    const roots: THREE.Object3D[] = [...this.live];
    for (const p of G.players.values()) if (p.rig?.root) roots.push(p.rig.root);
    const cr = (G.creatures as unknown as { root?: THREE.Object3D } | undefined)?.root; if (cr) roots.push(cr);
    for (const r of roots) this.markRoot(r);
  }
  markRoot(r: THREE.Object3D, layer: number = LAYER.LIVE) {
    r.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh || (layer === LAYER.LIVE && this.marked.has(o))) return;
      const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material | undefined;
      if (!mat || (mat.transparent && !mat.depthWrite) || (mat as THREE.Material & { colorWrite: boolean }).colorWrite === false || mat.side === THREE.BackSide) return;
      o.layers.enable(layer); if (layer === LAYER.LIVE) this.marked.add(o);
    });
  }
  private flatMat(l: number) {
    return this.flat[l] ??= new THREE.MeshBasicMaterial({ color: new THREE.Color(l === LAYER.LIVE ? 1 : 0, l === LAYER.HELD ? 1 : 0, l === LAYER.BAD ? 1 : 0), side: THREE.DoubleSide, fog: false, toneMapped: false });
  }

  private draw(c: RedrawCtx): THREE.Texture | null {
    const r = G.pr.renderer, pr = G.pr;
    if (!this.rt || this.rt.width !== c.w || this.rt.height !== c.h) {
      this.rt?.dispose(); this.mask?.depthTexture?.dispose(); this.mask?.dispose();
      const f = pr.smooth ? THREE.LinearFilter : THREE.NearestFilter;
      this.rt = new THREE.WebGLRenderTarget(c.w, c.h, { minFilter: f, magFilter: f, depthBuffer: false });
      this.mask = new THREE.WebGLRenderTarget(c.w, c.h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, depthTexture: new THREE.DepthTexture(c.w, c.h) });
    }
    this.mat ??= new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: INK_FRAG, depthTest: false, depthWrite: false, uniforms: this.u });
    // the mask: the living, then the held piece, flat, against their own depth
    const s = pr.scene, cam = c.cam, bg = s.background, om = s.overrideMaterial, lm = cam.layers.mask, sh = r.shadowMap.autoUpdate, au = s.matrixWorldAutoUpdate;
    s.background = null; r.shadowMap.autoUpdate = false; s.matrixWorldAutoUpdate = false;
    r.setRenderTarget(this.mask); r.setClearColor(0x000000, 0); r.clear(true, true, true);
    for (const l of [LAYER.LIVE, LAYER.HELD, LAYER.BAD]) { cam.layers.set(l); s.overrideMaterial = this.flatMat(l); r.render(s, cam); }
    s.background = bg; s.overrideMaterial = om; cam.layers.mask = lm; r.shadowMap.autoUpdate = sh; s.matrixWorldAutoUpdate = au;
    const u = this.u;
    u.tPost.value = c.post; u.tNormal.value = c.normal; u.tDepth.value = c.depth; u.tAO.value = c.ao; u.tMask.value = this.mask!.texture; u.tMaskD.value = this.mask!.depthTexture; u.uRes.value.set(c.w, c.h);
    c.pass(this.mat, this.rt);
    return this.rt.texture;
  }
}
