// THE PIXEL PASS OF THE SKILL TREE (round 49). Everything that hangs before the picture (sockets, pipes, chains, the things
// in them, the viewer, the beams) is drawn twice as fine as the picture's own pixels, then brought down to them the way the
// crafted items' icons are (docs/style/ui-style.png, src/ui/icons.ts): each pixel the mean of what is nearest in it, few
// tones with an ordered grain between them, a lit upper lip, dark folds, a black line round every shape, and a small
// dithered shadow on what lies behind. What glows (alpha under 1 in a material's output) blooms.
import * as THREE from 'three';

const VS = 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const PIX = /* glsl */`
precision highp float; uniform sampler2D tC, tD; uniform vec2 uLo; uniform float uN, uF, uPx; varying vec2 v;
float lin(float d) { return uN * uF / (uF - d * (uF - uN)); }
float zAt(ivec2 p) { ivec2 q = clamp(p, ivec2(0), ivec2(uLo) - 1) * 2; float a = min(texelFetch(tD, q, 0).r, texelFetch(tD, q + ivec2(1, 1), 0).r), b = min(texelFetch(tD, q + ivec2(1, 0), 0).r, texelFetch(tD, q + ivec2(0, 1), 0).r); return min(a, b); }
float bay(ivec2 p) { int x = p.x & 3, y = p.y & 3; int k = (x ^ y) & 1, a = ((k << 3) | ((y & 1) << 2) | (((x ^ y) >> 1) << 1) | (y >> 1)); return (float(a) + 0.5) / 16.0; }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), q = p * 2; float T = 6.0 * uPx, d[4]; vec4 c[4]; float dn = 1.0;
  for (int i = 0; i < 4; i++) { ivec2 o = q + ivec2(i & 1, i >> 1); d[i] = texelFetch(tD, o, 0).r; c[i] = texelFetch(tC, o, 0); dn = min(dn, d[i]); }
  float zn = lin(dn), n = 0.0; vec3 s = vec3(0.0); for (int i = 0; i < 4; i++) if (d[i] < 0.99999 && lin(d[i]) - zn < T) { s += c[i].rgb; n += 1.0; }
  float cov = 0.0; for (int i = 0; i < 4; i++) cov += step(d[i], 0.99999);
  float u = zAt(p + ivec2(0, 1)), b = zAt(p - ivec2(0, 1)), l = zAt(p - ivec2(1, 0)), r = zAt(p + ivec2(1, 0)); bool on = cov > 1.5; float me = on ? zn : 1e6; vec4 Z = vec4(lin(u), lin(b), lin(l), lin(r)); Z = mix(Z, vec4(1e6), step(vec4(0.99999), vec4(u, b, l, r)));
  if (me - min(min(Z.x, Z.y), min(Z.z, Z.w)) > T) { gl_FragColor = vec4(0.022, 0.018, 0.016, 1.0); return; }
  if (!on) { float a = 0.0; for (int i = 1; i < 6; i++) if (zAt(p + ivec2(-i, i)) < 0.99999) { a = max(a, i < 3 ? 0.62 : 0.36); } if (((p.x + p.y) & 1) == 0) a *= 0.25; gl_FragColor = vec4(0.0, 0.0, 0.0, a); return; }
  vec3 k = s / max(1.0, n); k = 1.0 - exp(-k * 1.16); k = pow(max(k, 0.0), vec3(1.0 / 2.2)); float L = dot(k, vec3(0.3, 0.59, 0.11)); k = L + (k - L) * 1.24; k = 0.45 + (k - 0.45) * 1.2; k = min(k, 0.72 + (k - 0.72) * 0.55);
  float far = 1.6 * T; if (Z.x - me > far || Z.z - me > far) k = k * 1.2 + 0.035; else if (Z.y - me > far || Z.w - me > far) k *= 0.76;
  float vy = Z.x + Z.y - 2.0 * me, vx = Z.z + Z.w - 2.0 * me; if (abs(Z.x - Z.y) < T * 2.0 && vy < -1.5 * uPx || abs(Z.z - Z.w) < T * 2.0 && vx < -1.5 * uPx) k *= 0.66; else if (abs(vy) < T && vy > 1.9 * uPx) k = k * 1.12 + 0.02;
  // a shadow from what stands well before it, up and to the left
  float sh = 0.0; for (int i = 2; i < 6; i++) { float h = zAt(p + ivec2(-i, i)); if (me - lin(h) > T * 1.15 && me - lin(h) < T * 9.0) { sh = i < 4 ? 0.42 : 0.24; break; } } if (((p.x + p.y) & 1) == 0) sh *= 0.35; k *= 1.0 - sh;
  L = max(1e-3, dot(k, vec3(0.3, 0.59, 0.11))); float N = 13.0, q2 = (floor(L * N + 0.5 + (bay(p) - 0.5) * 0.62)) / N; k *= clamp(q2, 0.02, 1.2) / L; gl_FragColor = vec4(clamp(k, 0.0, 1.0), 1.0);
}`;
const DOWN = 'precision highp float; uniform sampler2D tC, tD; uniform vec2 uD; varying vec2 v; void main() { vec3 s = vec3(0.0); for (int y = -1; y < 3; y++) for (int x = -1; x < 3; x++) { vec2 o = v + (vec2(float(x), float(y)) - 0.5) * uD; vec4 c = texture2D(tC, o); s += texture2D(tD, o).r < 0.99999 ? c.rgb * (1.0 - c.a) : vec3(0.0); } gl_FragColor = vec4(min(s / 16.0, vec3(4.0)), 1.0); }';
const BLUR = 'precision highp float; uniform sampler2D t; uniform vec2 uD; varying vec2 v; void main() { vec3 s = texture2D(t, v).rgb * 0.2; for (int i = 1; i < 6; i++) { float f = float(i), w = exp(-f * f / 9.0) * 0.17; s += (texture2D(t, v + uD * f).rgb + texture2D(t, v - uD * f).rgb) * w; } gl_FragColor = vec4(s, 1.0); }';
const OUT = /* glsl */`
precision highp float; uniform sampler2D tLo, tG, tW, tBg, tM; uniform vec2 uLo; uniform float uShade, uFlash, uMach; varying vec2 v;
void main() {
  vec4 k = texelFetch(tLo, ivec2(clamp(v, 0.0, 0.99999) * uLo), 0); vec3 b = texture2D(tBg, v).rgb;
  // the picture steps back behind the tree: a little darker, darkest at the edges
  vec2 e = (v - vec2(0.5, 0.5)) * vec2(1.0, 0.9); vec4 m = texture2D(tM, v); vec3 mc = pow(clamp(m.rgb / max(m.a, 0.01), 0.0, 1.0), vec3(1.0 / 2.2)); b *= mix(1.0, 0.98 - 0.66 * dot(e, e), uShade); b = mix(b, b * 0.56 + mc * 0.19, m.a * uMach); vec3 c = mix(b, k.rgb, k.a), g = texture2D(tG, v).rgb * 0.85 + texture2D(tW, v).rgb * 0.6; c = c + g * (1.0 - c * 0.7) + uFlash * vec3(1.0, 0.8, 0.5) * 0.25; gl_FragColor = vec4(c, 1.0);
}`;
const mat = (f: string, u: Record<string, { value: unknown }>) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
export class Pix {
  readonly hi: THREE.WebGLRenderTarget; readonly lo: THREE.WebGLRenderTarget; private m: THREE.WebGLRenderTarget; mach = 0.8; private g: THREE.WebGLRenderTarget[]; private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private s = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); W = 0; H = 0; shade = 1; flash = 0;
  private mPix; private mDown; private mBlur; private mOut;
  constructor() {
    const o = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter } as const, l = { type: THREE.HalfFloatType, depthBuffer: false } as const; this.hi = new THREE.WebGLRenderTarget(4, 4, { ...o, type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }); this.lo = new THREE.WebGLRenderTarget(4, 4, { ...o, depthBuffer: false }); this.m = new THREE.WebGLRenderTarget(4, 4); this.g = [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(4, 4, l));
    this.mPix = mat(PIX, { tC: { value: this.hi.texture }, tD: { value: this.hi.depthTexture }, uLo: { value: new THREE.Vector2() }, uN: { value: 1 }, uF: { value: 2 }, uPx: { value: 1 } }); this.mDown = mat(DOWN, { tC: this.mPix.uniforms.tC, tD: this.mPix.uniforms.tD, uD: { value: new THREE.Vector2() } }); this.mBlur = mat(BLUR, { t: { value: null }, uD: { value: new THREE.Vector2() } });
    this.mOut = mat(OUT, { tLo: { value: this.lo.texture }, tG: { value: this.g[0].texture }, tW: { value: this.g[2].texture }, tBg: { value: null }, uLo: this.mPix.uniforms.uLo, uShade: { value: 1 }, uFlash: { value: 0 }, tM: { value: null }, uMach: { value: 0.5 } }); this.quad.frustumCulled = false; this.s.add(this.quad);
  }
  /** W x H: the picture's own pixels */
  size(W: number, H: number) { if (W === this.W && H === this.H) return; this.W = W; this.H = H; this.hi.setSize(W * 2, H * 2); this.lo.setSize(W, H); this.m.setSize(Math.ceil(W / 2), Math.ceil(H / 2)); const q = [4, 4, 12, 12]; this.g.forEach((t, i) => t.setSize(Math.ceil(W / q[i]), Math.ceil(H / q[i]))); this.mPix.uniforms.uLo.value.set(W, H); this.mDown.uniforms.uD.value.set(1 / W, 1 / H); }
  private pass(r: THREE.WebGLRenderer, m: THREE.Material, t: THREE.WebGLRenderTarget | null) { this.quad.material = m; r.setRenderTarget(t); r.render(this.s, this.cam); }
  /** scene (layer 0) through the pass, over `back` drawn faint, over `bg`, onto the canvas */
  render(r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera, back: THREE.Scene, bg: THREE.Texture | null) {
    r.autoClear = false; cam.layers.set(0); r.setRenderTarget(this.hi); r.setClearColor(0, 1); r.clear(true, true, false); r.render(scene, cam); const u = this.mPix.uniforms; u.uN.value = cam.near; u.uF.value = cam.far; u.uPx.value = 1; r.setRenderTarget(this.m); r.setClearColor(0, 0); r.clear(true, true, false); r.render(back, cam); this.pass(r, this.mPix, this.lo); this.pass(r, this.mDown, this.g[0]);
    const b = (a: number, c: number, k: number) => { const A = this.g[a], C = this.g[c], U = this.mBlur.uniforms; U.t.value = A.texture; U.uD.value.set(k / A.width, 0); this.pass(r, this.mBlur, C); U.t.value = C.texture; U.uD.value.set(0, k / A.height); this.pass(r, this.mBlur, A); };
    b(0, 1, 1); { const U = this.mBlur.uniforms; U.t.value = this.g[0].texture; U.uD.value.set(1 / this.g[0].width, 0); this.pass(r, this.mBlur, this.g[2]); } b(2, 3, 1.2); const o = this.mOut.uniforms; o.tBg.value = bg; o.tM.value = this.m.texture; o.uMach.value = this.mach; o.uShade.value = this.shade; o.uFlash.value = this.flash; this.pass(r, this.mOut, null);
  }
  dispose() { this.hi.depthTexture?.dispose(); this.hi.dispose(); this.lo.dispose(); this.m.dispose(); for (const t of this.g) t.dispose(); this.quad.geometry.dispose(); for (const m of [this.mPix, this.mDown, this.mBlur, this.mOut]) m.dispose(); }
}
