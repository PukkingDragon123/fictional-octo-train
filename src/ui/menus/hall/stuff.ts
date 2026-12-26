// THE HALL'S SURFACES: what the light of pack.ts falls on. Nothing here is lit by the renderer: the light was worked out once
// (Cycles) and is only mixed, tinted and dimmed; on top come the polish (the great screen and the ceiling's tubes mirrored
// in tiles, enamel and glass), the wear on the floor, the paper that comes through the concrete further down, and Dr. Calder's shade.
import * as THREE from 'three';

/** the great screen's glass, and the hall's measures (tools/blender/hall/room.py) */
export const GLASS = { x: 0, y: 4.45, z: -8.55, w: 8.4, h: 4.9 }, HALL = { zWall: -9, zCut: 1.5, halfX: 9.4, high: 7.6, slab: 1.5, pitch: 9.1 };
/** one set for the whole hall (the screen's picture, the time) and one to each floor (its light, its paper, who stands there) */
export const all = { tScreen: { value: null as THREE.Texture | null }, uT: { value: 0 }, tTiles: { value: null as THREE.Texture | null }, uSpill: { value: 1 } };
export interface FloorU { uY: { value: number }; uR: { value: THREE.Color }; uG: { value: THREE.Color }; uB: { value: THREE.Color }; uWho: { value: THREE.Vector4 }; uCreep: { value: THREE.Vector4[] }; uFlick: { value: number } }
export const floorU = (): FloorU => ({ uY: { value: 0 }, uR: { value: new THREE.Color(1, 1, 1) }, uG: { value: new THREE.Color(1, .7, .4) }, uB: { value: new THREE.Color(1, 1, 1) }, uWho: { value: new THREE.Vector4(0, 0, 0, 0) }, uCreep: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uFlick: { value: 1 } });

const COMMON = /* glsl */`
precision highp float; precision highp sampler2DArray;
uniform sampler2D tScreen; uniform float uT, uY, uSpill, uFlick; uniform vec3 uR, uG, uB; uniform vec4 uWho;
float h11(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float h21(vec2 p) { vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n21(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
vec3 mixLight(vec3 l) { return uR * l.r * uFlick + uG * l.g + uB * uSpill * textureLod(tScreen, vec2(.5), 12.).rgb * l.b; }
// a bar of light seen in a surface: half as wide as w, blurred by b, dimmer the wider it is spread
float bar(float d, float w, float b) { return (1. - smoothstep(max(0., w - b), w + b, abs(d))) * w / (w + b * .75); }
vec3 mirrors(vec3 p, vec3 r, float rough) {
  vec3 c = vec3(0);
  if (r.z < -.02) { float t = (${GLASS.z.toFixed(2)} - p.z) / r.z; if (t > 0.) { vec2 q = (p.xy + r.xy * t - vec2(${GLASS.x.toFixed(1)}, ${GLASS.y.toFixed(2)})) / vec2(${(GLASS.w / 2).toFixed(2)}, ${(GLASS.h / 2).toFixed(2)}); float w = .03 + rough * t * .16; vec2 e = 1. - smoothstep(vec2(1. - w), vec2(1. + w), abs(q)); c += textureLod(tScreen, clamp(q * .5 + .5, 0., 1.), log2(1. + rough * t * 46.)).rgb * uB * e.x * e.y * 1.5 * uSpill; } }
  if (r.y > .03) { float t = (5.9 - p.y) / r.y; if (t > .1) { vec3 h = p + r * t; float b = .03 + rough * t * .3, z = mod(h.z + 6.4, 2.7) - 1.35; c += uR * uFlick * 5. * (bar(abs(h.x) - 2.55, .16, b) + bar(abs(h.x) - 7.9, .16, b)) * bar(z, 1.12, b) * (1. - smoothstep(1.4, 4., h.z)) * smoothstep(-9., -8., h.z); } }
  return c;
}
// the shade a standing or sitting body throws: a capsule between the feet and the head
float shade(vec3 p, vec3 n) { if (uWho.w < .01) return 1.; vec3 a = vec3(uWho.x, .15, uWho.y), d = vec3(0, uWho.z, 0), ap = p - a; float h = clamp(dot(ap, d) / dot(d, d), 0., 1.); vec3 v = d * h - ap; float l = length(v), R = .30; float o = clamp(dot(n, v / l) * .6 + .5, 0., 1.) * R * R / (l * l + .02) * 1.15; float drop = p.y < .05 ? exp(-dot(ap.xz, ap.xz) * 5.) * .55 : 0.; return 1. - clamp(max(o, drop), 0., .82) * uWho.w; }
`;
const THING_V = /* glsl */`
${COMMON}
uniform float uK; uniform highp sampler2D tLight; in float aBase; out vec3 vP, vN, vL; out vec2 vUv; flat out float vSeed;
void main() {
  int id = gl_VertexID + int(aBase + .5); vec3 c = texelFetch(tLight, ivec2(id & 1023, id >> 10), 0).rgb; vL = c * c * 4.;
  vec4 p = instanceMatrix * vec4(position.xyz * uK, 1.); vP = p.xyz; vN = normalize(mat3(instanceMatrix) * normal.xyz); vUv = uv; vSeed = float(gl_InstanceID);
  gl_Position = projectionMatrix * modelViewMatrix * p;
}`;
const THING_F = /* glsl */`
${COMMON}
uniform sampler2D tMap, tMr; uniform float uEmit, uBlink; in vec3 vP, vN, vL; in vec2 vUv; flat in float vSeed; out vec4 o;
void main() {
  vec3 a = texture(tMap, vUv).rgb, m = textureLod(tMr, vUv, 0.).rgb; vec3 n = normalize(vN), v = normalize(cameraPosition - vec3(vP.x, vP.y + uY, vP.z)); if (dot(n, v) < 0.) n = -n;
  float s = shade(vP, n); vec3 li = mixLight(vL) * s; float ro = clamp(m.g, .08, 1.), k = m.b;
  float f = pow(1. - clamp(dot(n, v), 0., 1.), 5.); vec3 F = mix(vec3(.035), a, k); F += (max(vec3(1. - ro), F) - F) * f * .8;
  vec3 c = a * li * (1. - k * .45) + F * mirrors(vP, reflect(-v, n), ro) * clamp(dot(vL, vec3(1.3, 1., 1.2)) * 1.6, .06, 1.) * s;
  // what glows: lamps by their level (each level blinks to its own beat), tubes, faces
  float e = m.r; if (uBlink > .5 && e > .55) { float g = floor(e * 15. + .5), b = h11(g * 3.1 + vSeed * 7.7), w = floor(uT * (.6 + b * 5.) + b * 17.); e = b < .35 ? 1. : mix(.12, 1.15, step(.42, h11(w * 1.7 + g * 5.3 + vSeed))); }
  c += a * e * uEmit; o = vec4(c, 1.);
}`;
const WALL_V = /* glsl */`
in float layer; out vec3 vP, vN; out vec2 vUv; flat out int vLayer;
void main() { vP = position; vN = normal; vUv = uv; vLayer = int(layer + .5); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
/** metres to a square of each surface (tiles.py LAYERS) */
const SPAN = [4.4, 3.6, 3.0, 1.92, 3.2, 2.0, 2.13, 2.0, 2.4, 2.4, 1.2, 2.4, 2.4, 2.4, 3.0, 2.0];
const WALL_F = /* glsl */`
${COMMON}
uniform sampler2DArray tTiles; uniform sampler2D tLight; uniform vec4 uCreep[8]; uniform float uSlab; in vec3 vP, vN; in vec2 vUv; flat in int vLayer; out vec4 o;
const float SPAN[16] = float[16](${SPAN.map((q) => q.toFixed(2)).join(', ')});
vec4 tile(int l, vec2 q, vec2 dx, vec2 dy) { return textureGrad(tTiles, vec3(q, float(l)), dx, dy); }
void main() {
  vec3 n = normalize(vN), an = abs(n), v = normalize(cameraPosition - vec3(vP.x, vP.y + uY, vP.z)); bool flr = n.y > .7, top = n.y < -.7; int l = vLayer;
  vec2 w = flr || top ? vP.xz : an.x > an.z ? vec2(vP.z, -vP.y) : vec2(vP.x, -vP.y);
  // the paper: a stain with a torn edge, wider each floor down; carpet where it reaches the floor, tiles of felt on the ceiling
  float tear = 1e3; if (uSlab < .5) { vec2 pw = floor(w * 72.) / 72.; vec3 pp = floor(vP * 72.) / 72.; float ns = (n21(pw * 1.3) - .5) * 1.5 + (n21(pw * 5.) - .5) * .5 + (n21(pw * 17.) - .5) * .18; for (int i = 0; i < 8; i++) if (uCreep[i].w > 0.) tear = min(tear, length(pp - uCreep[i].xyz) - uCreep[i].w * (1. + ns * .42)); }
  bool gone = tear < 0. && l != 9 && l != 10 && l != 12 && l != 15; if (gone) l = flr ? 7 : top ? 8 : 6;
  float sp = SPAN[l]; vec2 q = w / sp, dx = dFdx(q), dy = dFdy(q);
  // the floor's square of tiles is turned about from place to place so it never repeats
  if (l == 3) { vec2 c = floor(q); float h = h21(c + 3.); if (h > .5) { q = q.yx; dx = dx.yx; dy = dy.yx; } if (fract(h * 7.) > .5) { q = -q; dx = -dx; dy = -dy; } }
  vec4 t = tile(l, q, dx, dy); vec3 a = t.rgb; float ro = 1. - t.a;
  if (flr && !gone && l == 3) {
    // years of feet: a dull pale track down the aisle and along the desks, black heel marks, a line of worn yellow at the airlock
    vec2 px = floor(vP.xz * 96.) / 96.; float ns = n21(px * 2.1), tr = max(exp(-px.x * px.x * 1.6), max(exp(-pow(px.y + 4.35, 2.) * 3.2), exp(-pow(px.y + 7.05, 2.) * 3.4)) * .9); tr *= .45 + ns * .7;
    a = mix(a, a * 1.16 + .012, tr * .55); ro = mix(ro, min(1., ro + .28), tr * .7); float sc = n21(px * vec2(38., 7.)) * n21(px * 3.3 + 9.); a *= 1. - smoothstep(.55, .66, sc) * .4; a *= .86 + .22 * n21(px * .7 + 4.);
    float ln = max(step(abs(px.y + 7.72), .035) * step(5.95, px.x), step(abs(px.x - 5.98), .035) * step(px.y, -7.72)); a = mix(a, vec3(.50, .33, .07), ln * step(.34, n21(px * 21.)) * .8);
  } else if (!gone && l < 3 && uSlab < .5) {
    // concrete: water has run down it from the joints; dust along its foot
    vec2 px = floor(w * 80.) / 80.; float st = n21(vec2(px.x * 9., px.y * .35)) * n21(vec2(px.x * 2.3 + 5., px.y * .12)); a *= 1. - smoothstep(.34, .7, st) * .34; a *= mix(.74, 1., smoothstep(.0, .7, vP.y + n21(px * 3.) * .2));
  }
  if (gone || (uSlab > .5 && l >= 6 && l <= 8)) a = mix(vec3(dot(a, vec3(.3, .55, .15))), a, .70);
  if (tear < .16 && uSlab < .5 && l != 9 && l != 10 && l != 12) { float e = gone ? smoothstep(-.10, 0., tear) : 1. - smoothstep(0., .16, tear); a = gone ? mix(a, a * vec3(.62, .52, .40), e) : a * (1. - e * .5); if (gone && tear > -.018) a = vec3(.62, .57, .44); }
  vec3 c = texture(tLight, vUv).rgb, L = c * c * 4.; float s = uSlab < .5 ? shade(vP, n) : 1.; vec3 li = mixLight(L) * s;
  float f = pow(1. - clamp(dot(n, v), 0., 1.), 5.); vec3 F = vec3(.035 + .8 * (1. - ro) * f);
  o = vec4(a * li + (uSlab < .5 ? F * mirrors(vP, reflect(-v, n), ro * ro + .03) * clamp(dot(L, vec3(1.3, 1., 1.2)) * 1.6, .06, 1.) * s : vec3(0)), 1.);
}`;

const base = (f: FloorU) => ({ tScreen: all.tScreen, uT: all.uT, uSpill: all.uSpill, uY: f.uY, uR: f.uR, uG: f.uG, uB: f.uB, uWho: f.uWho, uFlick: f.uFlick });
export function thingMat(f: FloorU, t: { map: THREE.Texture; mr: THREE.Texture; k: number }, light: THREE.Texture, emit: number, blink: boolean) {
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: THING_V, fragmentShader: THING_F, side: THREE.DoubleSide, uniforms: { ...base(f), tMap: { value: t.map }, tMr: { value: t.mr }, uK: { value: t.k }, tLight: { value: light }, uEmit: { value: emit }, uBlink: { value: blink ? 1 : 0 } } });
}
export function wallMat(f: FloorU, light: THREE.Texture, slab: boolean) {
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: WALL_V, fragmentShader: WALL_F, side: THREE.DoubleSide, uniforms: { ...base(f), tTiles: all.tTiles, tLight: { value: light }, uCreep: f.uCreep, uSlab: { value: slab ? 1 : 0 } } });
}
/** a small picture tube on a desk: figures, a trace, a sweep, a plan; amber and ice, line by line */
export function tubeMat() {
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uT: all.uT }, vertexShader: 'in float aKind; out vec2 vUv; flat out float vK; void main(){ vUv = uv; vK = aKind; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */`precision highp float; uniform float uT; in vec2 vUv; flat in float vK; out vec4 o;
    float h(vec2 p) { vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() {
      vec2 G = vec2(72., 54.), g = floor(vUv * G), u = (g + .5) / G; float k = mod(vK, 5.), s = floor(vK / 5.) + 1., on = 0.; vec3 ink = mod(vK, 3.) < 1.5 ? vec3(1., .62, .22) : vec3(.72, .90, 1.);
      if (k < 1.) { float r = floor(g.y / 4.) + floor(uT * .9 + s) , c = floor(g.x / 3.); on = step(mod(g.y, 4.), 1.5) * step(mod(g.x, 3.), 1.5) * step(h(vec2(c, r * 3.7 + s)), .62) * step(c, 6. + h(vec2(r, s)) * 17.) * step(1., g.x); }
      else if (k < 2.) { float x = u.x * 9. + uT * 1.1, y = .5 + sin(x * 1.7 + s) * .13 + sin(x * 4.3) * .06 + (h(vec2(g.x, floor(uT * 7.))) - .5) * .05; on = step(abs(u.y - y), .03) + .22 * step(mod(g.x, 12.), .5) + .22 * step(mod(g.y, 9.), .5); }
      else if (k < 3.) { vec2 d = u - .5; d.x *= 1.3; float a = atan(d.y, d.x), r = length(d), w = mod(a + uT * .9, 6.2832); on = step(r, .46) * (exp(-w * 1.6) * .75 + .3 * step(abs(mod(r, .15) - .01), .012)) + step(h(g + s), .006) * step(r, .45); }
      else if (k < 4.) { on = step(u.y, .12 + .74 * h(vec2(floor(g.x / 6.) + floor(uT * .7) * step(.6, h(vec2(floor(g.x / 6.), floor(uT * .7)))), s))) * step(mod(g.x, 6.), 3.5) * step(3., g.x) * (.45 + .55 * step(mod(g.y, 3.), 1.5)); }
      else { vec2 c = floor(g / 9.); float r = h(c + s); on = step(mod(g.x, 9.), .5) * step(.3, r) + step(mod(g.y, 9.), .5) * step(.35, fract(r * 7.)) + step(length(u - vec2(.3 + .3 * sin(uT * .13 + s), .5 + .2 * cos(uT * .17))), .025) * step(.5, fract(uT)); }
      vec2 e = abs(vUv - .5) * 2.; float v = 1. - .55 * dot(e * e, e * e) * .5; o = vec4((ink * (on * 1.55 + .045) + vec3(.012, .016, .02)) * v * (.86 + .14 * sin(vUv.y * 340.)), 1.); }` });
}
/** the unit room's glass: a thin sheet with the hall's lights lying in it */
export function paneMat(f: FloorU) {
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, uniforms: base(f), vertexShader: 'out vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `${COMMON}\nin vec3 vP; out vec4 o; void main() { vec3 p = vec3(vP.x, vP.y - uY, vP.z); float g = smoothstep(.0, .5, n21(vec2(p.x * 1.1 + p.y * .8, 3.))) * .5, d = n21(p.xy * vec2(6., 1.2)) * .5 + .5; float s = smoothstep(.02, .0, abs(fract((p.x + p.y * .7) * .42) - .5) - .16) * .09; o = vec4(vec3(.62, .74, .78) * uR * (s + .035 * d + g * .03), .10); }` });
}
