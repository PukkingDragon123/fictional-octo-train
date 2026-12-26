// THE GREAT SCREEN: an old picture tube the size of a wall, and the menu written on it. One picture is made up (the feed,
// then the words over it as phosphor, snow, a roll of the picture, the camera's clock) and laid on a bulged sheet of glass with
// its scan lines; the hall's floor and steel mirror that same picture (stuff.ts tScreen), and its average is the light it throws.
import * as THREE from 'three';
import { all, GLASS } from './stuff';
import type { Feed } from './feed';

export interface Word { key: string; label: string; act: () => void }
const W = 1120, H = 654;
interface Live { w: Word; hot: number; y: number; in: number; x1: number }

export class Glass {
  readonly mesh: THREE.Mesh; readonly rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: true });
  private cv = document.createElement('canvas'); private tex: THREE.CanvasTexture; private live: Live[] = []; private sel = -1; private dirty = true;
  private scene = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private mat: THREE.ShaderMaterial; private clock = ''; private floor = '';
  /** 0 dark .. 1 warm: its power */
  power = 1; private shown = 1; words = 1; readonly gain = { value: 1.42 };
  constructor(private feed: Feed) {
    this.cv.width = W; this.cv.height = H; this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.NoColorSpace; this.tex.generateMipmaps = false; this.tex.minFilter = THREE.LinearFilter;
    this.mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, uniforms: { tFeed: { value: feed.rt.texture }, tWords: { value: this.tex }, uT: all.uT, uSnow: { value: 0 }, uPower: { value: 1 }, uWords: { value: 1 } }, vertexShader: 'out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: /* glsl */`
      precision highp float; uniform sampler2D tFeed, tWords; uniform float uT, uSnow, uPower, uWords; in vec2 vUv; out vec4 o;
      float h(vec2 p) { vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      void main() {
        vec2 u = vUv; float ln = floor(u.y * 327.), roll = fract(uT * .061), rb = smoothstep(.07, 0., abs(u.y - roll)); float j = (h(vec2(ln, floor(uT * 24.))) - .5) * (.0012 + uSnow * .05 + rb * .004); u.x += j;
        // the camera's picture: soft, a little bled in its colour, washed at the edges
        vec3 f = vec3(texture(tFeed, u + vec2(.0022, 0)).r, texture(tFeed, u).g, texture(tFeed, u - vec2(.0022, 0)).b); f = mix(vec3(dot(f, vec3(.3, .55, .15))), f, .76); f = f / (f * .55 + .62); float g = h(floor(vUv * vec2(700., 410.)) + fract(uT) * 91.); f *= .93 + .14 * g; f = mix(f, vec3(g * .75), clamp(uSnow * 1.2 - .1, 0., 1.)); f += rb * .035;
        // the words are the brightest thing on it; the picture falls away behind them
        vec4 w = texture(tWords, vUv + vec2(j * .5, 0)); float dim = 1. - .80 * uWords * smoothstep(.62, .16, vUv.x); f *= dim; f *= 1. - .85 * w.b * uWords;
        vec3 ink = mix(vec3(.96, .90, .76), vec3(1., .60, .17), w.g); f = f * (1. - .92 * smoothstep(.0, .45, w.r) * uWords) + ink * w.r * (.98 + w.g * .42) * uWords;
        vec2 e = abs(vUv - .5) * 2.; f *= 1. - .5 * pow(max(e.x, e.y), 7.) - .22 * dot(e * e, e * e) * .5;
        // warming up: a line, then a picture
        float p = uPower, op = smoothstep(.0, .7, p); f *= step(abs(vUv.y - .5), max(.002, op * .51)) * mix(6. * step(.01, p), 1., smoothstep(.3, 1., p)); o = vec4(max(f, 0.), 1.); }` });
    this.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat));
    all.tScreen.value = this.rt.texture;
    const g = new THREE.PlaneGeometry(GLASS.w + .06, GLASS.h + .06, 36, 24), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (GLASS.w / 2), y = p.getY(i) / (GLASS.h / 2); p.setZ(i, .16 * (1 - x * x * .55) * (1 - y * y * .55) - .10); }
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { tP: { value: this.rt.texture }, uT: all.uT, uGain: this.gain }, vertexShader: 'out vec2 vUv; out vec3 vV; void main(){ vUv = uv; vec4 m = modelMatrix * vec4(position, 1.); vV = cameraPosition - m.xyz; gl_Position = projectionMatrix * viewMatrix * m; }',
      fragmentShader: /* glsl */`precision highp float; uniform sampler2D tP; uniform float uT, uGain; in vec2 vUv; in vec3 vV; out vec4 o; void main() {
        vec3 c = texture(tP, vUv).rgb; float n = 327.; float w = fwidth(vUv.y * n), s = .5 + .5 * cos(vUv.y * n * 6.2832); c *= mix(1., .62 + .62 * s, 1. - smoothstep(.25, .6, w)); float a = fwidth(vUv.x * 560.); vec3 mk = vec3(.86) + .42 * vec3(step(fract(vUv.x * 560.), .34), step(abs(fract(vUv.x * 560.) - .5), .17), step(.66, fract(vUv.x * 560.))); c *= mix(vec3(1.), mk, 1. - smoothstep(.12, .3, a));
        vec2 q = vUv - vec2(.5); float sh = smoothstep(.10, .0, abs(q.x * .8 + q.y - .36)) * .02 + smoothstep(.05, .0, abs(q.x * .8 + q.y - .52)) * .014; vec2 e = min(vUv, 1. - vUv); c *= smoothstep(0., .006, min(e.x * 1.7, e.y)); o = vec4(c * uGain + vec3(.7, .8, .85) * sh, 1.); }` }));
    this.mesh.position.set(GLASS.x, GLASS.y, GLASS.z); void document.fonts?.load("64px 'Alagard'").then(() => { this.dirty = true; });
  }
  set(items: Word[], keep?: string) { const k = keep ?? this.live[this.sel]?.w.key; this.live = items.map((w, i) => ({ w, hot: 0, y: 0, in: -i * .09, x1: 0 })); this.sel = Math.max(0, items.findIndex((w) => w.key === k)); this.dirty = true; this.layout(); }
  private pitch = 80; private size = 68;
  private layout() { const n = this.live.length; this.pitch = Math.min(84, 532 / Math.max(1, n)); this.size = Math.round(this.pitch * .86); const y0 = H / 2 - ((n - 1) * this.pitch) / 2; this.live.forEach((l, i) => { l.y = y0 + i * this.pitch; }); }
  get picked() { return this.live[this.sel]?.w ?? null; }
  /** the word under a point of the glass (0..1 across and up) */
  at(u: number, v: number): number { const x = u * W, y = (1 - v) * H; return this.live.findIndex((l) => Math.abs(y - l.y) < this.pitch * .5 && x > 30 && x < Math.max(330, l.x1 + 40)); }
  select(i: number): boolean { if (i < 0 || i >= this.live.length || i === this.sel) return false; this.sel = i; return true; }
  step(d: number) { const n = this.live.length; return n ? this.select((this.sel + d + n) % n) : false; }
  /** the floor's number, beside the clock */
  level(n: number) { const s = n ? String(-n) : ''; if (s !== this.floor) { this.floor = s; this.dirty = true; } }
  private paint() {
    const c = this.cv.getContext('2d')!; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.textBaseline = 'middle';
    // red: how bright, green: how warm, blue: how much of the picture gives way behind it
    const word = (s: string, x: number, y: number, size: number, hot: number, a: number) => {
      c.font = `${size}px 'Alagard', serif`; c.globalCompositeOperation = 'lighter';
      c.save(); c.shadowColor = `rgba(0,0,255,${a})`; c.shadowBlur = 26; c.fillStyle = `rgba(0,0,255,${a})`; c.fillText(s, x + 3, y + 4); c.fillText(s, x + 5, y + 7); c.restore();
      // the letters' thickness: darker copies stepping back, then the lit face
      for (let k = 4; k > 0; k--) { c.fillStyle = `rgba(${Math.round(34 + hot * 22)},${Math.round(hot * 120)},0,${a})`; c.globalCompositeOperation = 'source-over'; c.fillText(s, x + k, y + k * 1.1); }
      c.globalCompositeOperation = 'lighter'; c.save(); c.shadowColor = `rgba(${Math.round(60 + hot * 40)},${Math.round(hot * 100)},0,${a})`; c.shadowBlur = 9 + hot * 7; c.fillStyle = `rgba(${Math.round(150 + hot * 105)},${Math.round(hot * 255)},0,${a})`; c.globalCompositeOperation = 'source-over'; c.fillText(s, x, y); c.restore(); return c.measureText(s).width;
    };
    for (const l of this.live) { const k = Math.max(0, Math.min(1, l.in)); if (k <= 0) continue; const e = 1 - (1 - k) ** 3; l.x1 = 96 + word(l.w.label, 96 + l.hot * 20 - (1 - e) * 60, l.y, this.size + l.hot * 5, l.hot, e); }
    c.globalAlpha = .75; word(this.clock, W - 238, 52, 34, 0, .8); if (this.floor) { c.font = `92px 'Alagard', serif`; const m = c.measureText(this.floor).width; word(this.floor, W - 74 - m, H - 82, 92, 0, .85); } c.globalAlpha = 1; this.tex.needsUpdate = true;
  }
  update(dt: number) {
    for (const [i, l] of this.live.entries()) { const to = i === this.sel ? 1 : 0; if (Math.abs(to - l.hot) > .004) { l.hot += (to - l.hot) * Math.min(1, dt * 11); this.dirty = true; } else if (l.hot !== to) { l.hot = to; this.dirty = true; } if (l.in < 1) { l.in = Math.min(1, l.in + dt * 2.4); this.dirty = true; } }
    const n = new Date(), s = [n.getHours(), n.getMinutes(), n.getSeconds()].map((q) => String(q).padStart(2, '0')).join(':'); if (s !== this.clock) { this.clock = s; this.dirty = true; } this.shown += (this.power - this.shown) * Math.min(1, dt * 5);
  }
  draw(r: THREE.WebGLRenderer) {
    this.feed.draw(r); if (this.dirty) { this.paint(); this.dirty = false; } const u = this.mat.uniforms; u.uSnow.value = this.feed.snow; u.uPower.value = this.shown; u.uWords.value = this.words; r.setRenderTarget(this.rt); r.render(this.scene, this.cam); r.setRenderTarget(null);
  }
  dispose() { this.rt.dispose(); this.tex.dispose(); this.mat.dispose(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
