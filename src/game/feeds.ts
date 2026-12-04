// THE FEEDS (round 31): sit at a CCTV bank, a security desk or any computer in a level and watch what the level's
// security cameras (src/world/secCams.ts) see. A real picture from each lens: the world is drawn again from that
// camera into a small render target (only while the desk is up), toned down to the cold green-white of a security
// tube, the camera's number, a running clock and a REC lamp burned in, and corner marks round any inhabitant in
// shot. It plays on a green machine-kit monitor in the first-person overlay (the CRT skin: bulged glass,
// scanlines, grille, roll), with a second, smaller monitor showing the next camera along.
//
// Change camera with the two bakelite keys, the channel knob, a lamp in the lamp row, the small monitor, the wheel
// or the arrow keys (A / D too); every switch rolls a burst of static. Esc, E or a click off the desk leaves.
import * as THREE from 'three';
import { G } from './G';
import { bus } from '../core/events';
import { fpGroup, fpClaim, fpRelease, fpOwner, fpCamera, fpBlend } from '../fp/fp';
import { crtMaterial, type CrtMaterial } from '../gfx/crt';
import { Shape } from '../craft/shapes';
import { pixMat } from '../craft/fpTex';
import { ink } from '../craft/fpScene';
import { PointerLayer, overlayRay } from '../scan/pix';
import { FS_VERT } from '../gfx/postfx';
import { U } from '../gfx/materials';
import { bitText } from '../gfx/bitfont';
import { lineOfSight } from '../world/collision';
import { LWIN } from '../world/lighting';
import { queueAt } from '../actions/basic';
import { UseObjectAction } from '../actions/world';
import { camPose, type SecCam, type SecCams } from '../world/secCams';
import type { Game } from './game';
import { camShotBusy } from './camDirector';
import type { Player } from '../entities/player';
import type { TileObject } from '../world/zone';
import type { MenuOption } from '../ui/ui';

/** how far from the light grid's window edge a lens may look before its feed is lit from a window of its own */
const LIT_MARGIN = 20;

// ---------------------------------------------------------------- one feed: lens -> render target -> tube picture
const POST_FRAG = /* glsl */`
uniform sampler2D tColor, tOsd;
uniform float uExp, uTime, uStatic, uSignal;
uniform vec2 uRes;
varying vec2 vUv;
float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 toneMap(vec3 c) {
  float L = dot(c, vec3(0.2126, 0.7152, 0.0722));
  const float k = 0.62;
  float Lt = L < k ? L : k + (L - k) / (1.0 + (L - k) / (1.0 - k));
  c *= Lt / max(L, 1e-5);
  float m = max(c.r, max(c.g, c.b));
  if (m > 1.0) c = Lt + (c - Lt) * ((1.0 - Lt) / max(m - Lt, 1e-4));
  return c;
}
// the tube camera's iris: a 5 x 5 look over the frame pulls a white-tiled, brightly lit room back from clipping
// (it never opens past the set exposure, so dim rooms keep their look)
float iris() {
  float s = 0.0;
  for (int i = 0; i < 5; i++) for (int j = 0; j < 5; j++) {
    vec3 t = texture2D(tColor, (vec2(float(i), float(j)) + 0.5) / 5.0).rgb * uExp;
    s += dot(t, vec3(0.2126, 0.7152, 0.0722));
  }
  return clamp(0.5 / max(s / 25.0, 1e-3), 0.5, 1.0);
}
float bayer(vec2 p) {
  vec2 q = mod(floor(p), 4.0);
  float i = q.x + q.y * 4.0;
  return mod(i * 7.0 + floor(i / 4.0) * 3.0, 16.0) / 16.0;
}
void main() {
  // the frame is held a touch: a security camera's picture steps at its own rate
  vec2 px = floor(vUv * uRes) + 0.5;
  vec2 uv = px / uRes;
  float frame = floor(uTime * 15.0);
  // the odd line slips sideways (the cable is long)
  uv.x += (h(vec2(px.y, frame)) - 0.5) * 0.003 + step(0.985, h(vec2(floor(px.y / 6.0), frame))) * 0.012;
  vec3 c = toneMap(texture2D(tColor, uv).rgb * uExp * iris());
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  // a cheap tube camera: lifted blacks, a bit of contrast, almost no colour, a cold green-white cast
  l = pow(clamp(0.04 + (l - 0.02) * 1.12, 0.0, 1.0), 0.84);
  vec3 col = mix(l * vec3(0.84, 1.0, 0.88), c * vec3(0.92, 1.0, 0.94), 0.14);
  // bloom from the brightest things (lamps, windows) and a soft halo
  // posterise in the game's way: a few steps, ordered dither between them
  float lv = 22.0;
  col = floor(col * lv + bayer(px)) / lv;
  // snow: a burst on every switch, all of it with no signal; a rolling hum bar
  float n = h(px + fract(uTime * 7.31) * 113.0);
  float st = clamp(max(uStatic, 1.0 - uSignal), 0.0, 1.0);
  float bar = smoothstep(0.0, 0.18, abs(fract(vUv.y + uTime * 0.31) - 0.5));
  vec3 snow = vec3(0.12 + n * 0.78) * mix(0.72, 1.0, bar);
  col = mix(col * (0.94 + 0.06 * n), snow, st);
  // the burned-in captions
  vec4 o = texture2D(tOsd, vUv);
  col = mix(col, o.rgb, o.a * (1.0 - st * 0.6));
  gl_FragColor = vec4(col, 1.0);
}`;

const _v = new THREE.Vector3(), _d = new THREE.Vector3(), _pp = new THREE.Vector3(), _li = new THREE.Vector4();

class FeedRender {
  readonly rtScene: THREE.WebGLRenderTarget;
  readonly rtOut: THREE.WebGLRenderTarget;
  readonly cam: THREE.PerspectiveCamera;
  private osd: HTMLCanvasElement;
  private octx: CanvasRenderingContext2D;
  private osdTex: THREE.CanvasTexture;
  private mat: THREE.ShaderMaterial;
  private quad: THREE.Scene;
  private qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  /** 0..1 snow over the picture (a switch) */
  stat = 0;
  private lastT = 0;
  constructor(readonly w: number, readonly h: number, private small: boolean) {
    this.rtScene = new THREE.WebGLRenderTarget(w, h, { count: 2, type: THREE.HalfFloatType, depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.rtOut = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.cam = new THREE.PerspectiveCamera(small ? 66 : 70, w / h, 0.08, 64);
    this.cam.layers.enable(1);
    this.osd = document.createElement('canvas'); this.osd.width = w; this.osd.height = h;
    this.octx = this.osd.getContext('2d')!;
    this.osdTex = new THREE.CanvasTexture(this.osd);
    this.osdTex.colorSpace = THREE.SRGBColorSpace;
    this.osdTex.minFilter = this.osdTex.magFilter = THREE.NearestFilter; this.osdTex.generateMipmaps = false;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: FS_VERT, fragmentShader: POST_FRAG, depthTest: false, depthWrite: false,
      uniforms: {
        tColor: { value: this.rtScene.textures[0] }, tOsd: { value: this.osdTex },
        uExp: { value: 1.9 }, uTime: { value: 0 }, uStatic: { value: 0 }, uSignal: { value: 1 }, uRes: { value: new THREE.Vector2(w, h) },
      },
    });
    this.quad = new THREE.Scene();
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); q.frustumCulled = false;
    this.quad.add(q);
  }

  /** draw what camera c sees now (or snow when c is null) */
  render(c: SecCam | null, dt: number) {
    const pr = G.pr, r = pr.renderer, z = G.view?.zone;
    const u = this.mat.uniforms;
    u.uTime.value = performance.now() / 1000;
    // (real time: a slow frame must not leave the snow up)
    const now = performance.now() / 1000, rdt = Math.min(0.25, Math.max(dt, now - this.lastT));
    this.lastT = now;
    this.stat = Math.max(0, this.stat - rdt * 2.6);
    u.uStatic.value = this.stat;
    u.uSignal.value = c && z ? 1 : 0;
    const prev = r.getRenderTarget();
    if (c && z) {
      camPose(c, _v, _d);
      this.cam.position.copy(_v);
      this.cam.lookAt(_d.add(_v));
      this.cam.updateMatrixWorld();
      // the world as a lens sees it: full walls (no cutaway), nothing masked by the survivor's sight, the fog
      // measured from the lens; inhabitants in front of it drawn whether or not the survivor sees them
      const cut = U.uCutOn.value, vis = U.uVisOn.value;
      _pp.copy(U.uPlayerPos.value);
      U.uCutOn.value = 0; U.uVisOn.value = 0;
      U.uPlayerPos.value.set(c.x, _v.y - 2, c.z);
      // a lens looking at a room past the edge of the survivor's light window gets a window of its own
      const lg = G.view?.lg;
      const lx = c.x + c.dx * 8, lz = c.z + c.dz * 8;
      let lit: [THREE.Texture, THREE.Texture] | null = null;
      if (lg && (lx - lg.winX < LIT_MARGIN || lz - lg.winY < LIT_MARGIN || lx - lg.winX > LWIN - LIT_MARGIN || lz - lg.winY > LWIN - LIT_MARGIN)) {
        const w = lg.feedWindow(this.small ? 1 : 0, lx, lz);
        lit = [U.uLightTex.value, U.uDomTex.value];
        _li.copy(U.uLightInfo.value);
        U.uLightTex.value = w.tex; U.uDomTex.value = w.domTex;
        U.uLightInfo.value.set(w.winX, w.winY, 1 / LWIN, 1 / LWIN);
      }
      const shown: [THREE.Object3D, boolean][] = [];
      const cr = G.creatures?.list?.() ?? [];
      for (const k of cr) {
        if (!k.rig || Math.hypot(k.x - c.x, k.z - c.z) > 30) continue;
        shown.push([k.rig.root, k.rig.root.visible], [k.rig.body, k.rig.body.visible]);
        k.rig.root.visible = true; k.rig.body.visible = !k.mem?.gibbed;
      }
      const smAuto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
      r.setRenderTarget(this.rtScene);
      r.setClearColor(0x000000, 1);
      r.clear(true, true, true);
      try { r.render(pr.scene, this.cam); } finally {
        r.shadowMap.autoUpdate = smAuto;
        for (const [o, v] of shown) o.visible = v;
        U.uCutOn.value = cut; U.uVisOn.value = vis; U.uPlayerPos.value.copy(_pp);
        if (lit) { U.uLightTex.value = lit[0]; U.uDomTex.value = lit[1]; U.uLightInfo.value.copy(_li); }
      }
      const post = (pr as unknown as { postMat?: THREE.ShaderMaterial }).postMat;
      u.uExp.value = (post?.uniforms.uExposure?.value ?? 1.75) * 1.3;
    }
    this.drawOsd(c, z);
    r.setRenderTarget(this.rtOut);
    r.render(this.quad, this.qcam);
    r.setRenderTarget(prev);
  }

  private drawOsd(c: SecCam | null, z: { key: string } | undefined | null) {
    const x = this.octx, W = this.w, H = this.h;
    x.clearRect(0, 0, W, H);
    x.imageSmoothingEnabled = false;
    const t = performance.now() / 1000;
    const ink = '#0a0b10', pale = '#e4f2dc';
    // viewfinder corners
    x.fillStyle = 'rgba(228,242,220,0.85)';
    const m = this.small ? 6 : 8, L = this.small ? 10 : 16;
    for (const [cx, cy, sx, sy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) {
      x.fillRect(sx > 0 ? cx : cx - L, sy > 0 ? cy : cy - 1, L, 1);
      x.fillRect(sx > 0 ? cx : cx - 1, sy > 0 ? cy : cy - L, 1, L);
    }
    if (!c) return void (this.osdTex.needsUpdate = true);
    const num = 'CAM ' + String(c.num).padStart(2, '0');
    bitText(x, num, m + 4, m + 2, { color: pale, outline: ink });
    // the REC lamp: a red dot, blinking
    if ((t % 1.2) < 0.75) {
      const rx = W - m - 10, ry = m + 9;
      x.fillStyle = ink; x.fillRect(rx - 4, ry - 3, 9, 7); x.fillRect(rx - 3, ry - 4, 7, 9);
      x.fillStyle = '#ff3a2a'; x.fillRect(rx - 3, ry - 2, 7, 5); x.fillRect(rx - 2, ry - 3, 5, 7);
      x.fillStyle = '#ffb0a0'; x.fillRect(rx - 2, ry - 2, 2, 2);
    }
    if (!this.small) {
      const cl = G.clock;
      const hh = cl ? Math.floor(cl.hourOfDay) : 0, mm = cl ? cl.minute : 0;
      const ss = cl ? Math.floor(((cl.hourOfDay * 3600) % 60)) : Math.floor(t % 60);
      const pad = (n: number) => String(n).padStart(2, '0');
      bitText(x, `${pad(cl ? cl.day : 1)}  ${pad(hh)}:${pad(mm)}:${pad(ss)}`, m + 4, H - m - 18, { color: pale, outline: ink });
    }
    // an inhabitant in shot: amber corner marks round it
    if (z) {
      x.fillStyle = '#ffc24a';
      for (const k of G.creatures?.list?.() ?? []) {
        if (k.dead || !k.rig || Math.hypot(k.x - c.x, k.z - c.z) > 26) continue;
        const ht = Math.max(0.6, k.height ?? 1.4);
        _v.set(k.x, k.y + ht * 0.55, k.z).project(this.cam);
        if (_v.z > 1 || Math.abs(_v.x) > 1.1 || Math.abs(_v.y) > 1.1) continue;
        if (!lineOfSight(G.view.zone, c.x, c.z, k.x, k.z)) continue;
        const d = Math.max(1, this.cam.position.distanceTo(_d.set(k.x, k.y + ht * 0.5, k.z)));
        const f = H / (2 * Math.tan(THREE.MathUtils.degToRad(this.cam.fov) / 2));
        const hh = Math.max(8, (ht * f) / d * 0.62), hw = Math.max(7, hh * 0.75);
        const sx = Math.round((_v.x * 0.5 + 0.5) * W), sy = Math.round((0.5 - _v.y * 0.5) * H);
        const l = Math.max(3, Math.round(hw * 0.35));
        // caught on the main feed: the field contracts count it (src/game/contracts.ts 'photo')
        if (!this.small) bus.emit('feedSighted', { id: k.id, key: k.sp?.key });
        for (const [ax, ay, dx, dy] of [[-1, -1, 1, 1], [1, -1, -1, 1], [-1, 1, 1, -1], [1, 1, -1, -1]]) {
          const px = Math.round(sx + ax * hw), py = Math.round(sy + ay * hh);
          x.fillRect(dx > 0 ? px : px - l, py, l, 1);
          x.fillRect(px, dy > 0 ? py : py - l, 1, l);
        }
      }
    }
    this.osdTex.needsUpdate = true;
  }

  dispose() { this.rtScene.dispose(); this.rtOut.dispose(); this.osdTex.dispose(); this.mat.dispose(); }
}

// ---------------------------------------------------------------- the desk
/** a tube pane (bulged plane) carrying a feed's picture */
function tube(w: number, h: number, tex: THREE.Texture, res: [number, number]): { mesh: THREE.Mesh; mat: CrtMaterial } {
  const geo = new THREE.PlaneGeometry(w, h, 12, 9);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const bulge = Math.min(w, h) * 0.06;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / (w / 2), y = pos.getY(i) / (h / 2);
    pos.setZ(i, bulge * (1 - Math.min(1, (x * x + y * y) * 0.5)));
  }
  geo.computeVertexNormals();
  const mat = crtMaterial(tex, { curvature: 0.16, scan: 0.42, mask: 0.18, glow: 0.42, noise: 0.018, flicker: 0.3, vignette: 0.85, reflect: 0.65, tint: 0xffffff }, res);
  return { mesh: new THREE.Mesh(geo, mat), mat };
}

/** a green machine-kit monitor: olive housing, a bakelite mask round the tube, the chin with a blank brass plate and two knobs */
function monitor(sw: number, sh: number, depth: number, seed: number): THREE.Group {
  const g = new THREE.Group();
  const olive = new Shape(26), bak = new Shape(30), chrome = new Shape(24), brass = new Shape(12), dark = new Shape(26);
  const bw = sw + 0.07, bh = sh + 0.1, chin = 0.05;
  // the case: front frame, a body that tapers to the back, feet
  olive.jbox(0, -sh / 2 - chin, -depth / 2, bw, bh, depth, 0xffffff, 0.0025, seed);
  olive.taper(0, -sh / 2 - chin + 0.01, -depth - 0.06, bw * 0.92, 0.12, bw * 0.6, 0.08, bh * 0.8, 0xe8e8e0);
  for (const sx of [-1, 1]) olive.box(sx * (bw / 2 - 0.03), -sh / 2 - chin - 0.012, -depth / 2, 0.05, 0.012, depth * 0.8, 0xb8b8a8, 0.003);
  // the mask: a bakelite frame stepping in to the glass
  const mw = sw + 0.026, mh = sh + 0.026;
  bak.box(0, sh / 2, 0.004, mw, 0.013, 0.014, 0xffffff, 0.003);
  bak.box(0, -sh / 2 - 0.013, 0.004, mw, 0.013, 0.014, 0xffffff, 0.003);
  for (const sx of [-1, 1]) bak.box(sx * (sw / 2 + 0.0065), -sh / 2, 0.004, 0.013, sh, 0.014, 0xffffff, 0.003);
  dark.box(0, -sh / 2 - 0.004, -0.006, sw + 0.006, sh + 0.008, 0.01, 0x202020, 0.001);
  // the chin: a blank brass plate, brightness and contrast knobs, a pilot lamp bezel
  brass.box(-bw * 0.18, -sh / 2 - chin + 0.012, 0.002, 0.07, 0.022, 0.006, 0xffffff, 0.0015);
  for (const [x, y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) chrome.dome(-bw * 0.18 + x * 0.03, -sh / 2 - chin + 0.023 + y * 0.006, 0.006, 0.0018, 0xffffff);
  for (const kx of [0.16, 0.3]) {
    chrome.cyl(bw * kx, -sh / 2 - chin / 2 - 0.004, 0.002, 0.012, 0.004, 0xffffff, 10, [Math.PI / 2, 0, 0]);
    bak.cyl(bw * kx, -sh / 2 - chin / 2 - 0.004, 0.006, 0.0095, 0.014, 0x403830, 8, [Math.PI / 2, 0, 0], 0.008);
  }
  // corner screws on the frame, vent slots across the top
  for (const [x, y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) chrome.dome(x * (bw / 2 - 0.012), (y > 0 ? sh / 2 + 0.035 : -sh / 2 - chin + 0.008), 0.001, 0.0035, 0xffffff);
  for (let i = 0; i < 7; i++) dark.box(-bw * 0.3 + i * bw * 0.1, sh / 2 + 0.05 - 0.001, -depth * 0.45, bw * 0.06, 0.003, depth * 0.5, 0x181818, 0.0008);
  g.add(new THREE.Mesh(olive.build(), pixMat('paintOlive')));
  g.add(new THREE.Mesh(bak.build(), pixMat('steel', { color: 0x4a4c46 })));
  g.add(new THREE.Mesh(chrome.build(), pixMat('chrome')));
  g.add(new THREE.Mesh(brass.build(), pixMat('brass')));
  g.add(new THREE.Mesh(dark.build(), pixMat('rubber')));
  return g;
}

/** an engraved triangle (prev / next) as a thin cream inlay */
function arrowInlay(dir: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.007 * dir, -0.008); s.lineTo(0.008 * dir, 0); s.lineTo(-0.007 * dir, 0.008); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.0015, bevelEnabled: false });
  return g;
}

export class FeedDesk {
  private g: THREE.Group;
  private desk = new THREE.Group();
  private main: FeedRender;
  private side: FeedRender;
  private mainTube: { mesh: THREE.Mesh; mat: CrtMaterial };
  private sideTube: { mesh: THREE.Mesh; mat: CrtMaterial };
  private sideMon = new THREE.Group();
  private keys = new Map<string, THREE.Object3D>();
  private knob = new THREE.Group();
  private lamps: THREE.Mesh[] = [];
  private lampMats: THREE.MeshStandardMaterial[] = [];
  private press = new Map<string, number>();
  private layer: PointerLayer;
  private glow: THREE.PointLight;
  private isOpen = false;
  private raise = 0;
  private cams: SecCam[] = [];
  private idx = 0;
  private knobA = 0;
  private sideT = 0;
  private hooked = false;
  private hover: string | null = null;

  constructor(readonly sys: SecCams) {
    this.main = new FeedRender(320, 240, false);
    this.side = new FeedRender(224, 168, true);
    this.g = fpGroup('feeds');
    // lab light: a warm key from above left, a cool fill, the tube's own green spill
    this.g.add(new THREE.HemisphereLight(0xeee6d6, 0x5a5246, 1.35));
    const key = new THREE.DirectionalLight(0xfff2dc, 2.5); key.position.set(-0.5, 1.1, 0.7); this.g.add(key);
    const rim = new THREE.DirectionalLight(0xb0c4d8, 0.6); rim.position.set(0.8, 0.4, -0.6); this.g.add(rim);
    // a soft front fill (the room's own light on the faces of the sets)
    const fill = new THREE.DirectionalLight(0xf4f0e6, 0.9); fill.position.set(0.15, 0.25, 1); this.g.add(fill);
    this.glow = new THREE.PointLight(0x9cffb8, 0.5, 1.1, 1.6); this.glow.position.set(-0.07, 0.04, -0.75); this.g.add(this.glow);
    this.g.add(this.desk);
    this.build();
    this.layer = new PointerLayer('feeds', {
      down: (e) => this.click(e),
      move: (e) => { this.hover = this.pick(e.clientX, e.clientY); this.layer.cursor = this.hover ? 'pointer' : 'default'; },
    });
    this.layer.el.addEventListener('wheel', (e) => { if (!this.isOpen) return; e.preventDefault(); this.step(e.deltaY > 0 ? 1 : -1, 'knob'); }, { passive: false });
    window.addEventListener('keydown', (e) => this.key(e), true);
    bus.on('fpLost', (n: string) => { if (n === 'feeds' && this.isOpen) this.shut(true); });
    bus.on('playerHit', (p: Player) => { if (this.isOpen && p === G.local) this.close(); });
    bus.on('zoneView', () => { if (this.isOpen) this.close(); });
  }

  get open() { return this.isOpen; }

  private build() {
    const D = this.desk;
    // the main monitor, a little left of centre
    const SW = 0.3, SH = 0.225;
    const mon = monitor(SW, SH, 0.3, 3);
    mon.position.set(-0.07, 0.05, -1.02);
    this.mainTube = tube(SW, SH, this.main.rtOut.texture, [320, 240]);
    this.mainTube.mesh.position.set(0, 0, 0.002);
    this.mainTube.mesh.name = 'tube';
    mon.add(this.mainTube.mesh);
    D.add(mon);
    // the small monitor on the right, turned in toward the chair
    const sw = 0.15, sh = 0.1125;
    const sm = monitor(sw, sh, 0.2, 7);
    this.sideTube = tube(sw, sh, this.side.rtOut.texture, [224, 168]);
    this.sideTube.mesh.position.set(0, 0, 0.002);
    this.sideTube.mesh.name = 'side';
    sm.add(this.sideTube.mesh);
    this.sideMon.add(sm);
    this.sideMon.position.set(0.33, 0.06, -1.1);
    this.sideMon.rotation.y = -0.42;
    D.add(this.sideMon);
    // the console deck: a sloped steel-and-enamel panel under the monitors
    const deck = new THREE.Group();
    deck.position.set(-0.02, -0.168, -0.8);
    deck.rotation.x = 1.0;
    const olive = new Shape(26), cream = new Shape(14), chrome = new Shape(24), rub = new Shape(26);
    olive.jbox(0, -0.02, 0, 0.6, 0.02, 0.17, 0xffffff, 0.002, 11);
    cream.box(0, 0, 0.0, 0.54, 0.003, 0.13, 0xffffff, 0.001);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) chrome.dome(x * 0.285, 0.0, z * 0.07, 0.003, 0xffffff, [0, 0, 0]);
    rub.box(0, -0.024, 0.088, 0.6, 0.014, 0.012, 0xffffff, 0.003);
    deck.add(new THREE.Mesh(olive.build(), pixMat('paintOlive')));
    deck.add(new THREE.Mesh(cream.build(), pixMat('enamelYellow')));
    deck.add(new THREE.Mesh(chrome.build(), pixMat('chrome')));
    deck.add(new THREE.Mesh(rub.build(), pixMat('rubber')));
    // prev / next: two square bakelite keys with cream triangles
    for (const [name, x, dir] of [['prev', -0.2, -1], ['next', -0.12, 1]] as const) {
      const k = new THREE.Group(); k.name = name;
      const s = new Shape(30); s.box(0, 0, 0, 0.056, 0.022, 0.046, 0xffffff, 0.005);
      const cap = new THREE.Mesh(s.build(), pixMat('rubber', { color: 0x9a948a })); cap.name = name;
      const tri = new THREE.Mesh(arrowInlay(dir), pixMat('bakeliteCream')); tri.name = name;
      tri.rotation.x = -Math.PI / 2; tri.position.set(0, 0.0225, 0);
      k.add(cap, tri);
      k.position.set(x, 0.0, 0.0);
      deck.add(k); this.keys.set(name, k);
    }
    // the channel knob: fluted bakelite on a chrome skirt, a cream pointer line
    const kb = new Shape(30);
    kb.lathe(0, 0, 0, [[0, 0], [0.03, 0], [0.031, 0.006], [0.026, 0.024], [0.021, 0.03], [0, 0.03]], 0xffffff, 10);
    kb.box(0, 0.03, 0.013, 0.004, 0.002, 0.018, 0xf0e6d0, 0.0008);
    const kc = new Shape(24); kc.cyl(0, -0.002, 0, 0.038, 0.006, 0xffffff, 14);
    const knobM = new THREE.Mesh(kb.build(), pixMat('bakelite', { color: 0x6a5446 })); knobM.name = 'knob';
    const skirt = new THREE.Mesh(kc.build(), pixMat('chrome')); skirt.name = 'knob';
    this.knob.add(knobM); this.knob.name = 'knob';
    const kg = new THREE.Group(); kg.add(skirt, this.knob); kg.position.set(0.0, 0.0, 0.0); kg.name = 'knob';
    deck.add(kg);
    // the lamp row: one glass lamp per camera on a chrome rail
    const rail = new Shape(24); rail.box(0.165, 0.0, 0.0, 0.2, 0.006, 0.03, 0xffffff, 0.002);
    deck.add(new THREE.Mesh(rail.build(), pixMat('chrome')));
    for (let i = 0; i < 9; i++) {
      const m = new THREE.MeshStandardMaterial({ color: 0x3a3a30, emissive: 0x000000, roughness: 0.25, metalness: 0.0, flatShading: true });
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), m);
      l.position.set(0.085 + i * 0.02, 0.006, 0.0);
      l.name = 'lamp:' + i;
      l.userData.noInk = true;
      deck.add(l); this.lamps.push(l); this.lampMats.push(m);
    }
    D.add(deck);
    ink(D, 0.0016);
  }

  // ---------------------------------------------------------------- open / close
  /** every camera in the level, nearest first (the lamp row reads the same way); it opens on the nearest that is
   *  not the one over the desk */
  private gather() {
    const p = G.local;
    if (!p) { this.cams = []; this.idx = 0; return; }
    const d = (c: SecCam) => Math.hypot(c.x - p.x, c.z - p.z);
    this.cams = [...this.sys.list()].sort((a, b) => d(a) - d(b));
    this.idx = Math.max(0, this.cams.findIndex((c) => d(c) > 4));
  }

  show() {
    if (this.isOpen) return;
    if (!G.pr || !fpClaim('feeds', 4, { cinematic: 'full', eyePitch: 8 })) return;
    this.isOpen = true;
    this.raise = 0;
    this.gather();
    this.main.stat = 1; this.side.stat = 1;
    this.mainTube.mat.crt.on = 0; this.mainTube.mat.crt.target = 1;
    this.sideTube.mat.crt.on = 0; this.sideTube.mat.crt.target = 1;
    this.layer.on = true;
    // the body console steps aside while you sit at the desk (it would sit over the tube)
    G.hudBody?.setHidden?.('feeds', true);
    document.body.classList.add('noclip-cine');
    this.watch();
    G.audio?.ui?.('crtOn', 0.5);
    setTimeout(() => { if (this.isOpen) G.audio?.ui?.('tv_hum', 0.18); }, 250);
    if (!this.hooked) {
      this.hooked = true;
      G.pr.beforeRender.push((dt) => { if (this.isOpen) this.renderFeeds(dt); });
    }
    bus.emit('feedsOpen', true);
  }

  close() {
    if (!this.isOpen) return;
    G.audio?.ui?.('crtOff', 0.45);
    this.shut(false);
  }

  private shut(lost: boolean) {
    this.isOpen = false;
    this.layer.on = false;
    this.sys.watched.clear();
    G.hudBody?.setHidden?.('feeds', false);
    if (!camShotBusy()) document.body.classList.remove('noclip-cine');
    if (G.view?.zr) G.view.zr.extraFoci = [];
    if (!lost) fpRelease('feeds');
    bus.emit('feedsOpen', false);
  }

  private get cur(): SecCam | null { return this.cams[this.idx] ?? null; }
  private get next(): SecCam | null { return this.cams.length > 1 ? this.cams[(this.idx + 1) % this.cams.length] : null; }

  private watch() {
    this.sys.watched.clear();
    const c = this.cur;
    if (c) this.sys.watched.add(c.num);
    // keep the ground built round both pictures on the desk (the lens and the room it looks into)
    if (G.view?.zr) G.view.zr.extraFoci = [c, this.next].filter((k): k is SecCam => !!k).map((k) => ({ x: k.x + k.dx * 6, z: k.z + k.dz * 6 }));
  }

  /** change camera (+1 / -1, or straight to i) */
  step(d: number, by: string, to?: number) {
    if (!this.isOpen) return;
    const n = this.cams.length;
    if (by) this.press.set(by, 0.14);
    if (n === 0) { this.main.stat = 1; G.audio?.ui?.('click', 0.4); return; }
    const was = this.idx;
    this.idx = to !== undefined ? Math.max(0, Math.min(n - 1, to)) : (this.idx + d + n) % n;
    this.knobA += (to !== undefined ? this.idx - was : d) * 0.5;
    if (this.idx !== was) {
      this.main.stat = 1; this.side.stat = 0.8;
      this.watch();
      G.audio?.ui?.(by === 'knob' ? 'dial' : 'switch', 0.5);
      setTimeout(() => G.audio?.ui?.('static_burst', 0.22), 30);
    } else G.audio?.ui?.('click', 0.35);
  }

  // ---------------------------------------------------------------- input
  private pick(x: number, y: number): string | null {
    const hit = overlayRay(x, y, fpCamera()).intersectObject(this.desk, true)[0];
    let o: THREE.Object3D | null = hit?.object ?? null;
    while (o && !/^(prev|next|knob|lamp:\d+|side|tube)$/.test(o.name)) o = o.parent;
    return o ? o.name : hit ? 'desk' : null;
  }

  private click(e: PointerEvent) {
    const h = this.pick(e.clientX, e.clientY);
    if (!h) { this.close(); return; }
    if (h === 'prev') this.step(-1, 'prev');
    else if (h === 'next' || h === 'tube') this.step(1, h === 'tube' ? '' : 'next');
    else if (h === 'knob') this.step(e.button === 2 || e.shiftKey ? -1 : 1, 'knob');
    else if (h === 'side') this.step(1, '');
    else if (h.startsWith('lamp:')) { const i = +h.slice(5); if (i < this.cams.length) this.step(0, h, i); }
  }

  private key(e: KeyboardEvent) {
    if (!this.isOpen) return;
    const k = e.code;
    const used = () => { e.preventDefault(); e.stopPropagation(); };
    if (k === 'Escape' || k === 'KeyE' || k === 'Tab') { used(); if (!e.repeat) this.close(); return; }
    if (k === 'ArrowRight' || k === 'KeyD' || k === 'ArrowDown' || k === 'KeyS') { used(); this.step(1, 'next'); return; }
    if (k === 'ArrowLeft' || k === 'KeyA' || k === 'ArrowUp' || k === 'KeyW' || k === 'KeyQ') { used(); this.step(-1, 'prev'); return; }
    const dg = /^Digit([1-9])$/.exec(k);
    if (dg) { used(); const i = +dg[1] - 1; if (i < this.cams.length) this.step(0, 'lamp:' + i, i); return; }
    // the rest of the game's keys wait while you sit at the desk
    if (!/^(F\d+|Backquote)$/.test(k)) used();
  }

  // ---------------------------------------------------------------- per frame
  private renderFeeds(dt: number) {
    const p = G.local;
    if (!p || p.body?.dead || fpOwner() !== 'feeds') { if (this.isOpen && fpOwner() !== 'feeds') this.shut(true); else this.close(); return; }
    this.main.render(this.cur, dt);
    // the small monitor runs at half rate
    this.sideT -= dt;
    if (this.sideT <= 0) { this.sideT = 1 / 12; this.side.render(this.next, 1 / 12); }
  }

  update(dt: number) {
    if (!this.isOpen) return;
    this.raise = Math.min(1, this.raise + dt * 3.2);
    const k = Math.min(1 - Math.pow(1 - this.raise, 3), fpBlend());
    const asp = innerWidth / Math.max(1, innerHeight);
    const nar = asp < 1.25;
    this.desk.position.set(0, -(1 - k) * 0.22, 0);
    this.desk.rotation.x = (1 - k) * 0.25;
    this.desk.scale.setScalar(nar ? Math.max(0.5, asp / 1.6) : 1);
    if (nar) this.desk.position.x = 0.04;
    // keys dip when pressed, the knob turns to its detent, the lamps show which camera is up
    for (const [n, t] of this.press) { const v = Math.max(0, t - dt); this.press.set(n, v); }
    for (const [n, kk] of this.keys) {
      const down = (this.press.get(n) ?? 0) > 0 ? -0.012 : this.hover === n ? -0.003 : 0;
      kk.position.y += (down - kk.position.y) * Math.min(1, dt * 30);
    }
    const want = -this.knobA;
    this.knob.rotation.y += (want - this.knob.rotation.y) * Math.min(1, dt * 14);
    const t = performance.now() / 1000;
    for (let i = 0; i < this.lamps.length; i++) {
      const m = this.lampMats[i], has = i < this.cams.length, on = has && i === this.idx;
      this.lamps[i].visible = has || i < 6;
      m.color.setHex(on ? 0xb8ffc8 : has ? 0xc8a050 : 0x3a3a30);
      m.emissive.setHex(on ? 0x58ff88 : has ? 0x8a5a10 : 0x000000);
      m.emissiveIntensity = on ? 1.4 + 0.2 * Math.sin(t * 6) : has ? 0.35 : 0;
      const pr = this.press.get('lamp:' + i) ?? 0;
      this.lamps[i].position.y = 0.006 - (pr > 0 ? 0.003 : 0);
    }
    // the tube's light on the desk breathes with the picture
    this.glow.intensity = 0.42 + 0.08 * Math.sin(t * 9.1) * Math.sin(t * 3.3) + this.main.stat * 0.3;
    // the side monitor's picture: a snow burst when it rolls round
    this.sideMon.rotation.y = -0.42 + (this.hover === 'side' ? 0.03 : 0);
  }
}

// ---------------------------------------------------------------- install
let desk: FeedDesk | null = null;
export function feedDesk(): FeedDesk | null { return desk; }

const DESKS = new Set(['cctv_monitors', 'security_desk']);
let menuWired = false;
export function installFeeds(g: Game) {
  const sys = (g as unknown as { secCams?: SecCams }).secCams;
  if (!sys) return null;
  if (desk?.sys === sys) return desk;
  desk = new FeedDesk(sys);
  g.addSystem({ name: 'feeds', update: (dt: number) => desk?.update(dt) });
  if (!menuWired) {
    menuWired = true;
    const sit = (p: Player, o: TileObject) => {
      const d = desk; if (!d) return;
      queueAt(p, o.x + 0.5, o.y + 0.5, new UseObjectAction(p, 'Feeds', 0.35, 'type', () => d.show()), 1.5);
    };
    bus.on('objectMenu', (p: Player, o: TileObject, out: MenuOption[]) => {
      if (!desk || p !== G.local || !desk.sys.list().length) return;
      if (DESKS.has(o.key)) out.unshift({ label: 'Watch the feeds', icon: 'crt', action: () => sit(p, o) });
      else if (o.key === 'computer') out.push({ label: 'Camera feeds', icon: 'crt', action: () => sit(p, o) });
    });
  }
  (window as unknown as { __feeds?: FeedDesk }).__feeds = desk;
  return desk;
}
