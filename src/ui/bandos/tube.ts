// THE WRIST UNIT'S TUBE (round 44): a deep, slightly bulged CRT behind scratched glass. The page (a small pixel canvas,
// src/ui/kit/px.ts) is drawn by the shader as crisp square texels with a shadow-mask, scan lines, a slow roll, phosphor
// bloom and a picture that sits a little behind the glass, so it slides under it as the wrist moves. On the glass: the
// lamps' reflections, scratches, a crack that grows as the unit is hurt, drops when it is wet, static when something is near.
import * as THREE from 'three';

const VS = `varying vec2 vUv; varying vec3 vV; void main(){ vUv = uv; vec4 p = modelViewMatrix * vec4(position,1.0); vV = normalize((inverse(modelViewMatrix) * vec4(0.0,0.0,0.0,1.0)).xyz - position); gl_Position = projectionMatrix * p; }`;
const FS = `precision highp float;
varying vec2 vUv; varying vec3 vV;
uniform sampler2D tPage, tGlass; uniform vec2 uRes; uniform float uT, uOn, uWarm, uStatic, uRoll, uCrack, uWet, uBright, uHue, uGlare, uFlick;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
// square texels with one screen pixel of blend at their edges
vec3 px(vec2 uv){ vec2 p = uv*uRes - 0.5, w = max(fwidth(p), 1e-4), b = clamp((fract(p) - 0.5)/w + 0.5, 0.0, 1.0); return texture2D(tPage, (floor(p) + 0.5 + b) / uRes).rgb; }
void main(){
  vec2 c = vUv - 0.5; float r2 = dot(c, c);
  // the picture lies behind the glass
  vec2 uv = 0.5 + c * (1.0 + r2 * 0.10) - vV.xy / max(vV.z, 0.2) * 0.035;
  // power: a line that opens
  float op = smoothstep(0.0, 1.0, uOn); float hh = mix(0.004, 0.5, op * op); float ww = mix(0.02, 0.5, smoothstep(0.0, 0.35, uOn));
  float gate = step(abs(uv.y - 0.5), hh) * step(abs(uv.x - 0.5), ww);
  uv.y = 0.5 + (uv.y - 0.5) * 0.5 / max(hh, 0.004);
  // tears when the signal goes
  float band = step(0.82 - uStatic * 0.3, n2(vec2(uT * 7.0, floor(uv.y * 22.0)))) * uStatic; uv.x += band * (h(vec2(floor(uv.y * 40.0), floor(uT * 24.0))) - 0.5) * 0.16;
  uv.y = mix(uv.y, fract(uv.y + uRoll), step(0.001, uRoll));
  vec2 e = smoothstep(vec2(0.0), vec2(0.012), uv) * smoothstep(vec2(0.0), vec2(0.012), 1.0 - uv); float inb = e.x * e.y;
  vec2 cu = clamp(uv, 0.0, 1.0);
  vec3 col = px(cu);
  // bloom: the bright parts spill
  vec3 b = vec3(0.0); for (int i = 0; i < 8; i++) { float a = float(i) * 0.785; vec2 o = vec2(cos(a), sin(a)); b += texture2D(tPage, cu + o * vec2(0.011, 0.015)).rgb + texture2D(tPage, cu + o * vec2(0.028, 0.038)).rgb * 0.6; } b /= 9.0;
  // more contrast than the page has: blacks stay black, what is drawn burns, and only that spills
  float lm = max(col.r, max(col.g, col.b)); col *= mix(1.16, 1.12, smoothstep(0.02, 0.42, lm)); col += b * b * 0.16;
  float ly = cu.y * uRes.y, fw = fwidth(ly); float scan = 1.0 - 0.13 * smoothstep(0.45, 1.0, abs(fract(ly) - 0.5) * 2.0) * smoothstep(0.75, 0.4, fw);
  col *= scan; col *= 0.96 + 0.04 * sin(uT * 60.0) * uFlick; col *= 1.0 + 0.10 * smoothstep(0.06, 0.0, abs(fract(cu.y * 0.8 - uT * 0.11) - 0.5) - 0.02);
  // phosphor base glow
  vec3 ph = mix(vec3(0.42, 0.95, 0.50), vec3(1.0, 0.62, 0.14), uHue); col += ph * 0.0035 * (1.0 - r2 * 1.6);
  float g = h(floor(cu * uRes) + floor(uT * 30.0)); col = mix(col, ph * g * g * 0.9, clamp(uStatic * 0.75, 0.0, 0.9)); col += ph * (g - 0.5) * 0.006;
  col *= 1.12 * inb * gate * uBright * (1.0 - r2 * 0.55) * mix(1.5, 1.0, op);
  col *= mix(0.25, 1.0, uWarm);
  // the glass in front: scratches, the crack (it splits the light), drops, the strip lights sliding over it
  vec4 gl = texture2D(tGlass, vUv); vec2 gv = c - vV.xy * 0.45;
  // the lamps overhead in the bulge of the glass: they slide as the wrist turns
  vec2 bl = gv + c * r2 * 0.9; float refl = smoothstep(0.07, 0.0, abs(bl.x * 0.55 + bl.y - 0.37) - 0.05) * smoothstep(0.62, 0.2, abs(bl.x + 0.12)) * 0.9 + smoothstep(0.03, 0.0, abs(bl.x * 0.55 + bl.y - 0.50) - 0.014) * 0.5;
  float ed = smoothstep(0.32, 0.5, max(abs(c.x), abs(c.y))); vec3 add = vec3(0.75, 0.82, 0.8) * (refl * 0.05 + gl.r * 0.035 + ed * 0.012) * uGlare;
  float ck = gl.g * step(1.0 - uCrack, gl.b + 0.02); col = mix(col, col * 0.25 + vec3(0.55, 0.62, 0.58) * 0.35, ck);
  if (uWet > 0.01) { vec2 dc = vUv * vec2(9.0, 7.0); vec2 id = floor(dc), f = fract(dc) - 0.5; float k = h(id); vec2 o = vec2(h(id + 3.0) - 0.5, h(id + 7.0) - 0.5) * 0.5; float run = fract(k + uT * 0.05 * k); f -= o; float d = length(f * vec2(1.0, 0.8)) - 0.16 * k; float on = step(1.0 - uWet * 0.7, h(id + 11.0)); float dr = smoothstep(0.03, 0.0, d) * on; col = mix(col, texture2D(tPage, clamp(cu - f * 0.10, 0.0, 1.0)).rgb * 0.9 + 0.03, dr * 0.8); add += dr * smoothstep(0.03, 0.0, length(f - vec2(-0.05, 0.06)) - 0.02) * 0.5; }
  vec3 dk = vec3(0.0025, 0.0042, 0.005) + vec3(0.003, 0.005, 0.006) * (1.0 - r2 * 2.0);
  gl_FragColor = vec4(dk + max(col, 0.0) + add, 1.0);
}`;

export interface Tube { mesh: THREE.Mesh; u: Record<string, THREE.IUniform>; page(cv: HTMLCanvasElement): void; dirty(): void; dispose(): void }
/** w x h metres, bulged toward the eye */
export function makeTube(w: number, h: number, cv: HTMLCanvasElement): Tube {
  const g = new THREE.PlaneGeometry(w, h, 20, 16), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w * 2, y = p.getY(i) / h * 2; p.setZ(i, (1 - x * x) * (1 - y * y) * w * 0.035); }
  g.computeVertexNormals();
  const tex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; };
  let t = tex(cv); const gt = new THREE.CanvasTexture(glassMarks()); gt.minFilter = gt.magFilter = THREE.LinearFilter; gt.generateMipmaps = false;
  const u: Record<string, THREE.IUniform> = { tPage: { value: t }, tGlass: { value: gt }, uRes: { value: new THREE.Vector2(cv.width, cv.height) }, uT: { value: 0 }, uOn: { value: 0 }, uWarm: { value: 1 }, uStatic: { value: 0 }, uRoll: { value: 0 }, uCrack: { value: 0 }, uWet: { value: 0 }, uBright: { value: 1 }, uHue: { value: 0 }, uGlare: { value: 1 }, uFlick: { value: 1 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: u })); m.name = 'tube';
  return { mesh: m, u, page(c) { if (t.image !== c) { t.dispose(); t = tex(c); u.tPage.value = t; (u.uRes.value as THREE.Vector2).set(c.width, c.height); } }, dirty() { t.needsUpdate = true; }, dispose() { g.dispose(); (m.material as THREE.Material).dispose(); t.dispose(); gt.dispose(); } };
}
/** r: scratches; g: the crack's lines; b: how soon each branch shows (1 first) */
function glassMarks(): HTMLCanvasElement {
  const W = 512, H = 372, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d')!; let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) { const x = R() * W, y = R() * H, a = -0.6 + R() * 0.5, l = 8 + R() * R() * 90; c.strokeStyle = `rgba(${90 + R() * 160 | 0},0,0,1)`; c.lineWidth = R() < 0.2 ? 1.6 : 0.8; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5 + 2, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  const ox = W * 0.86, oy = H * 0.16;
  const go = (x: number, y: number, a: number, n: number, k: number, w: number) => { for (let i = 0; i < n; i++) { const l = 10 + R() * 16, nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l; c.strokeStyle = `rgba(0,255,${Math.round(255 * Math.max(0.08, k - i * 0.05))},1)`; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke(); if (R() < 0.3 && n > 3) go(nx, ny, a + (R() < 0.5 ? 1 : -1) * (0.5 + R() * 0.5), Math.floor(n / 2), k - i * 0.05 - 0.1, w * 0.7); x = nx; y = ny; a += (R() - 0.5) * 0.7; } };
  for (const [a, n] of [[2.5, 16], [1.9, 9], [3.1, 12], [0.7, 5], [-1.2, 3], [3.9, 5], [1.3, 6]] as const) go(ox, oy, a, n, 0.98, 1.8);
  return cv;
}
