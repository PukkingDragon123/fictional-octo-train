import { SHEET, SHEET_INK } from './sheet';
import * as THREE from 'three';
import { U } from './materials';
import { atlas } from './atlas';
import { clamp, damp, lerp } from '../core/math';
import { PostFX, POST_FRAG, FS_VERT, CAMU, SPOTU, ADAPTU } from './postfx';
import { QUALITY, QualityLevel, QualitySetting, ZoneFx, zoneFx, detectQuality } from './fxconfig';
import { MotionFx, type BlurLevel } from './motionFx';

/** Per-zone colour grading and atmosphere */
export interface Grade {
  lift: [number, number, number];
  gain: [number, number, number];
  gamma: number;
  sat: number;
  tint: [number, number, number];
  vignette: number;
  levels: number;
  grain: number;
}

/** what a world redraw (PixelRenderer.redraw) is given: the composite, the scene's buffers, the pass runner */
export interface RedrawCtx {
  pass: (m: THREE.ShaderMaterial, rt: THREE.WebGLRenderTarget) => void;
  post: THREE.Texture; color: THREE.Texture; normal: THREE.Texture; depth: THREE.DepthTexture; ao: THREE.Texture;
  cam: THREE.Camera; w: number; h: number;
}

export const DEFAULT_GRADE: Grade = {
  lift: [0.0, 0.0, 0.0], gain: [1, 1, 1], gamma: 1, sat: 1, tint: [1, 1, 1], vignette: 0.35, levels: 64, grain: 0.012,
};

// the one full-resolution pass: the world picture (with the sub-pixel camera scroll) and, when a
// close-up is up, the held-device layer (already graded at low res, never scrolled) laid over it
const BLIT_FRAG = /* glsl */`
precision highp float;
uniform sampler2D tSrc;
uniform sampler2D tOv;
uniform float uOvOn;
uniform vec2 uLowRes;
uniform float uScale;
uniform vec2 uOffset;
uniform float uMargin;
uniform vec2 uCanvas;
uniform float uSmooth;
uniform vec3 uOvRes; // the close-up layer's own size, and how many of its pixels go to one of the world's
uniform float uFull;
void main() {
  vec2 sp = gl_FragCoord.xy;
  vec2 lp = sp / uScale + vec2(uMargin);
  vec4 c = texture2D(tSrc, uFull > 0.5 ? sp / uCanvas : (lp + uOffset) / uLowRes);
  if (uOvOn > 0.5) {
    vec2 op = lp * uOvRes.z; vec4 o = texture2D(tOv, (uSmooth > 0.5 || fract(uOvRes.z * uScale) > 0.01 && uOvRes.z > 1.0 ? op : floor(op) + 0.5) / uOvRes.xy);
    c.rgb = mix(c.rgb, o.rgb, o.a);
  }
  gl_FragColor = vec4(c.rgb, 1.0);
}
`;

// First-person close-ups go through the same film as the world: the zone's grade, the
// light where the survivor stands, dark-art contrast, grain, a pixel silhouette outline and
// the ordered-dither quantise, so hands and props sit in the same picture as the room. It runs once per
// low-res pixel into its own target (the full-res blit above only lays it over the world).
const OVERLAY_BLIT_FRAG = /* glsl */`
precision highp float;
uniform sampler2D tSrc;
uniform vec2 uLowRes;
uniform float uScale;
uniform float uMargin;
uniform vec3 uLift, uGain, uTint;
uniform float uGamma, uSat, uLevels, uGrain, uTime, uLight, uVignette, uDark, uInk;
uniform vec4 uEdge;
uniform sampler2D tDepth;
${SHEET_INK}float h12(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float bayer4(vec2 p) {
  ivec2 ip = ivec2(mod(p, 4.0));
  int i = ip.y * 4 + ip.x;
  int m[16] = int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
  return (float(m[i]) + 0.5) / 16.0;
}
void main() {
  vec2 px = floor(gl_FragCoord.xy);
  vec2 uv = (px + 0.5) / uLowRes;
  vec4 c = texture2D(tSrc, uv);
  if (c.a < 0.01) {
    // one dark pixel of outline round everything solid held up to the camera, like the world's
    // (only next to opaque pixels: smoke, steam and glass get no black halo)
    vec2 o = 1.0 / uLowRes;
    float n = max(max(texture2D(tSrc, uv + vec2(o.x, 0.0)).a, texture2D(tSrc, uv - vec2(o.x, 0.0)).a),
                  max(texture2D(tSrc, uv + vec2(0.0, o.y)).a, texture2D(tSrc, uv - vec2(0.0, o.y)).a));
    gl_FragColor = (n < 0.5 || uDark < 0.01) ? vec4(0.0) : uEdge;
    return;
  }
  if (uInk > 0.0 && inkAt(uv, uInk) > 0.5) { gl_FragColor = vec4(uEdge.rgb * uEdge.rgb, c.a); return; }
  vec3 l = max(c.rgb, 0.0);
  vec3 s = mix(l * 12.92, 1.055 * pow(l, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, l));
  // the room's light dims what you hold up, but glowing things (screens, lamps, embers) keep their glow
  float glow = smoothstep(0.55, 0.95, max(max(s.r, s.g), s.b));
  s *= mix(uLight, 1.0, glow);
  s = max(s * uGain + uLift, 0.0);
  s = pow(s, vec3(1.0 / uGamma));
  float y = dot(s, vec3(0.299, 0.587, 0.114));
  s = mix(vec3(y), s, uSat);
  s *= uTint;
  // dark art: an S-curve that crushes the shadows, colder shadows, less candy saturation
  vec3 sc = clamp(s, 0.0, 1.0);
  s = mix(s, sc * sc * (3.0 - 2.0 * sc), uDark * 0.2);
  s = mix(s, s * vec3(0.96, 0.98, 1.03), uDark * (1.0 - clamp(y * 2.2, 0.0, 1.0)) * 0.5);
  s = s * 0.97 + 0.018 * uDark;
  vec2 q = uv - 0.5;
  s *= 1.0 - dot(q, q) * 2.0 * uVignette;
  float gl2 = dot(s, vec3(0.299, 0.587, 0.114));
  s = floor(max(s, 0.0) * uLevels + 0.5) / uLevels;
  s += (h12(px + floor(uTime * 12.0) * 7.31) - 0.5) * min(uGrain, 0.35 / uLevels) * (0.4 + gl2);
  gl_FragColor = vec4(s, c.a);
}
`;

const NUM_KEYS: (keyof ZoneFx)[] = ['exposure', 'blob', 'rim', 'hazeDens', 'hazeFall', 'volTop', 'gridMul', 'spotMul', 'sunShafts', 'mistDens', 'mistFall', 'mistLit', 'mistMax', 'bloom', 'bloomTh', 'ao', 'reflect', 'sheen', 'caustics', 'sick', 'motes', 'dirt', 'keyShadow', 'actorShadow', 'pool', 'glow', 'contrast', 'vib'];
const VEC_KEYS: (keyof ZoneFx)[] = ['haze', 'mist', 'rimTint', 'splitLo', 'splitHi', 'bounce'];
const ONE = new THREE.Vector3(1, 1, 1);
const TAN36 = Math.tan(THREE.MathUtils.degToRad(36));
/** internal picture height cap per preset at pixel filter 0 (a 1080p screen renders at 1/1.33 on high, 1/1.6 on medium) */
const HI_RES_H: Record<QualityLevel, number> = { low: 540, medium: 680, high: 810 };
/** bright and punchy: a touch more saturation than the zone grades ask, the vignette at under half strength,
 * and a grade gain under 1 (a gloomy multiplier) only half applied */
const SAT_K = 1.06, VIG_K = 0.4;
function brightGain(out: THREE.Vector3, v: [number, number, number]) {
  out.set(v[0] < 1 ? 1 - (1 - v[0]) * 0.5 : v[0], v[1] < 1 ? 1 - (1 - v[1]) * 0.5 : v[1], v[2] < 1 ? 1 - (1 - v[2]) * 0.5 : v[2]);
}

export class PixelRenderer {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.OrthographicCamera;
  /** overlay (held scanner etc.) has its own scene + perspective camera */
  readonly overlayScene = new THREE.Scene();
  readonly overlayCamera = new THREE.PerspectiveCamera(30, 1, 0.05, 20);
  overlayEnabled = false;
  /** how lit the survivor's spot is (the game sets it each frame): first-person close-ups darken in dark rooms */
  overlayLight = 1;
  /** 0 = clean overlay (menus), 1 = the full dark film like the world */
  overlayFilm = 1;
  /** what is up brings its own light: the room's does not dim it */
  overlayLit = false;
  /** 0..1: what is held up keeps its own colours instead of the zone's grade (a lit screen, a menu held in the hands) */
  overlayTrue = 0;
  /** the look of the item sheets (src/gfx/sheet.ts): stepped light, a dark line on every edge, no zone grade */
  overlaySheet = false;
  /** the one-pixel line round whatever is held up: near black, or the blueprint's white (src/build/bp/tray.ts) */
  readonly overlayEdge = new THREE.Vector4(0.035, 0.03, 0.024, 0.85);
  /** photo mode hides the held devices without touching overlayEnabled */
  hideOverlay = false;

  // ---- first-person eye (src/fp/eye.ts)
  /** when set, the world pass is drawn through this perspective camera (first person) instead of the iso rig */
  eyeCamera: THREE.PerspectiveCamera | null = null;
  /** vertical field of view (deg) the eye asks for on a landscape picture; narrow (portrait) pictures widen it */
  eyeFov = 62;
  /** round 42: degrees the camera's feel adds to that this frame (src/game/camFeel.ts), and how far the edges close in */
  eyeFovAdd = 0; lens = 0;
  /** objects hidden while the eye draws the world (the survivor's own body), restored right after */
  eyeHide: THREE.Object3D[] = [];
  /** called first thing in every render(dt) (the eye follows the head here) */
  readonly beforeRender: ((dt: number) => void)[] = [];

  private rtScene!: THREE.WebGLRenderTarget;
  private rtPost!: THREE.WebGLRenderTarget;
  private rtOverlay!: THREE.WebGLRenderTarget;
  /** the graded held-device layer at low res (laid over the world by the final blit) */
  private rtOverlayPost!: THREE.WebGLRenderTarget;
  private postMat: THREE.ShaderMaterial;
  private blitMat: THREE.ShaderMaterial;
  private overlayBlitMat: THREE.ShaderMaterial;
  private fsScene = new THREE.Scene();
  private fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private fsQuad: THREE.Mesh;

  // camera rig
  target = new THREE.Vector3();
  yaw = Math.PI / 4;          // camera sits at +x,+z looking toward -x,-z (north is up-right)
  yawTarget = Math.PI / 4;
  pitch = THREE.MathUtils.degToRad(36);
  pitchTarget = THREE.MathUtils.degToRad(36);
  /** metres per low-res pixel (effective, including any camera zoom multipliers) */
  pxSize = 1 / 32;
  pxSizeTarget = 1 / 32;
  /** extra world-space offset of the view (shake, recoil, sway) applied before pixel snapping */
  camOffset = new THREE.Vector3();
  /** set by the camera controller (src/game/camera.ts): it animates yaw / pitch / zoom itself */
  externalRig = false;
  readonly margin = 2;
  scale = 2;
  lowW = 480; lowH = 270;
  private subOffset = new THREE.Vector2();
  /** legacy trauma (0..2) other systems bump; the camera controller turns it into smooth shake and decays it */
  shake = 0;
  grade: Grade = { ...DEFAULT_GRADE };
  gradeTarget: Grade = { ...DEFAULT_GRADE };
  fx = { glitch: 0, panic: 0, hurt: 0, desat: 0, wobble: 0, blink: 0, corruptFlash: 0, dream: 0, outline: 1, edgeLight: 0.2, /** heat shimmer (the Ledge, src/world/anomalies/ledgeFx.ts) */ heat: 0, /** exposure multiplier (the sleep cut dims the lights, src/game/sleep) */ dim: 1 };
  /** a local space warp (the Hotel's Manager coming through): set each frame with setWarp, it lapses when not renewed */
  private warp = { x: 0, y: 0, z: 0, r: 1, s: 0, fresh: false };
  setWarp(x: number, y: number, z: number, r: number, s: number) { const w = this.warp; w.x = x; w.y = y; w.z = z; w.r = r; w.s = s; w.fresh = true; }
  private warpTmp = new THREE.Vector3(); private warpTmp2 = new THREE.Vector3();
  /** user setting: target internal height in px (the chunky picture at full pixel filter) */
  targetLowH = 360;
  /** backing-store scale 0.5..1 (Settings > Display) */
  renderScale = 1;
  /**
   * Pixel filter strength (Options, default low): 0 renders near native resolution (the preset's cap) with a
   * smooth upscale, no posterise and fine, soft ink; 1 is the classic chunky picture at targetLowH (whole
   * pixel scale, nearest upscale, posterised, full outlines). In between blends resolution and strength.
   */
  pixelFilter = 0.2;
  /** fractional internal scale with a filtered upscale (pixel filter below the chunky range) */
  smooth = false;
  dpr = 1;

  // ---- realism layer
  readonly postfx = new PostFX();
  /** motion blur and the mind's eye (src/gfx/motionFx.ts): after the composite, before the upscale */
  readonly motion = new MotionFx();
  /** quality setting ('auto' picks by device and steps down when frames run long) and the level in use */
  qualitySetting: QualitySetting = 'auto';
  quality: QualityLevel = 'high';
  /** photo mode: force a level regardless of the setting */
  qualityOverride: QualityLevel | null = null;
  zoneFx: ZoneFx = zoneFx('lobby');
  zoneFxTarget: ZoneFx = zoneFx('lobby');
  /** film grain / lens dirt multiplier (Options grain slider), and photo-mode 'clean' switch */
  film = 1;
  clean = false;
  /** lights the volumetric pass follows (set by the game) */
  spot: THREE.SpotLight | null = null;
  sun: THREE.DirectionalLight | null = null;
  /** no tube flutter (reduce flashing) */
  calm = false;
  /** rolling frame time (ms) seen by render(), for the auto quality and the perf overlay */
  frameMs = 16;
  private lastFrameAt = 0;
  private slowFor = 0;
  private builtDefines = '';
  /** a real compare-mode depth texture for the shadow samplers when no shadow map is live (an unbound one is a GL error) */
  private noShadow: THREE.WebGLRenderTarget;

  private tmpR = new THREE.Vector3();
  private tmpU = new THREE.Vector3();
  private tmpF = new THREE.Vector3();
  private tmpP = new THREE.Vector3();

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.autoClear = false;
    this.camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 160);
    this.scene.background = new THREE.Color(0x000000);
    this.quality = detectQuality();
    // close-up textures for the first-person eye cost a 16 MB atlas: not on the low preset (phones)
    atlas().hdEnabled = this.quality !== 'low';
    this.postfx.q = QUALITY[this.quality];
    this.postfx.zone = this.zoneFx;

    this.postMat = new THREE.ShaderMaterial({
      vertexShader: FS_VERT, fragmentShader: POST_FRAG, depthTest: false, depthWrite: false,
      defines: this.postfx.compositeDefines(),
      uniforms: {
        ...CAMU, ...SPOTU, ...ADAPTU,
        uLightTex: U.uLightTex, uLightInfo: U.uLightInfo, uGridScale: U.uGridScale, uVisTex: U.uVisTex, uVisInfo: U.uVisInfo, uVisOn: U.uVisOn,
        uPlayerPos: U.uPlayerPos, uFogNear: U.uFogNear, uFogFar: U.uFogFar,
        tColor: { value: null }, tNormal: { value: null }, tDepth: { value: null },
        tAO: { value: null }, tVol: { value: null }, tBloom: { value: null }, tBloomWide: { value: null }, tDirt: { value: this.postfx.dirt },
        uRes: { value: new THREE.Vector2() }, uTime: U.uTime,
        uOutline: { value: 1 }, uEdgeLight: { value: 0.32 }, uHighlight: { value: new THREE.Color(0xfff2b0) },
        uLift: { value: new THREE.Vector3() }, uGain: { value: new THREE.Vector3(1, 1, 1) }, uGamma: { value: 1 },
        uSat: { value: 1 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uVignette: { value: 0.35 }, uLevels: { value: 30 },
        uGrain: { value: 0.03 }, uGlitch: { value: 0 }, uPanic: { value: 0 }, uHurt: { value: 0 }, uDesat: { value: 0 },
        uWobble: { value: 0 }, uBlink: { value: 0 }, uCorruptFlash: { value: 0 }, uDream: { value: 0 }, uHeat: { value: 0 }, uWarpSS: { value: new THREE.Vector4() },
        uAOStr: { value: 1 }, uBloomStr: { value: 0.5 }, uDirtStr: { value: 0.5 }, uReflect: { value: 0.5 },
        uWaveTex: U.uWaveTex, uWaveInfo: U.uWaveInfo, uWaveOn: U.uWaveOn,
        uMistCol: { value: new THREE.Vector3(0.5, 0.5, 0.5) }, uMistDens: { value: 0 }, uMistFall: { value: 1 }, uMistLit: { value: 0.5 }, uMistMax: { value: 0.3 },
        uMotes: { value: 0 }, uSick: { value: 0 }, uFlicker: { value: 1 }, uFilm: { value: 1 }, uVoid: { value: new THREE.Color(0) },
        uBlobs: { value: this.postfx.blobs }, uBlobH: { value: this.postfx.blobH }, uBlobN: { value: 0 }, uRim: { value: 0 }, uRimTint: { value: new THREE.Vector3() },
        uSunDir2: { value: new THREE.Vector2(1, 0) }, uSunGlow: { value: 0 }, uSunDir3: { value: new THREE.Vector3(0, 1, 0) }, uExposure: { value: 1.75 },
        uKeyShadow: { value: 1 }, uContrast: { value: 0.1 }, uSplitLo: { value: new THREE.Vector3(1, 1, 1) }, uSplitHi: { value: new THREE.Vector3(1, 1, 1) },
      },
    });
    this.blitMat = new THREE.ShaderMaterial({
      vertexShader: FS_VERT, fragmentShader: BLIT_FRAG, depthTest: false, depthWrite: false,
      uniforms: { tSrc: { value: null }, tOv: { value: null }, uOvOn: { value: 0 }, uLowRes: { value: new THREE.Vector2() }, uScale: { value: 2 }, uOffset: { value: new THREE.Vector2() }, uMargin: { value: 2 }, uCanvas: { value: new THREE.Vector2() }, uSmooth: { value: 0 }, uFull: { value: 0 }, uOvRes: { value: new THREE.Vector3(1, 1, 1) } },
    });
    this.overlayBlitMat = new THREE.ShaderMaterial({
      vertexShader: FS_VERT, fragmentShader: OVERLAY_BLIT_FRAG, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
      uniforms: {
        tSrc: { value: null }, uLowRes: { value: new THREE.Vector2() }, uScale: { value: 2 }, uMargin: { value: 2 },
        uLift: { value: new THREE.Vector3() }, uGain: { value: new THREE.Vector3(1, 1, 1) }, uTint: { value: new THREE.Vector3(1, 1, 1) },
        uGamma: { value: 1 }, uSat: { value: 1 }, uLevels: { value: 30 }, uGrain: { value: 0.03 }, uTime: { value: 0 },
        uLight: { value: 1 }, uVignette: { value: 0.35 }, uDark: { value: 1 }, uEdge: { value: this.overlayEdge }, uInk: { value: 0 }, tDepth: { value: null },
      },
    });
    const nsd = new THREE.DepthTexture(1, 1);
    nsd.compareFunction = THREE.LessEqualCompare;
    this.noShadow = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: true, depthTexture: nsd });
    this.renderer.initRenderTarget(this.noShadow);
    SPOTU.tSpotShadow.value = nsd; SPOTU.tSunShadow.value = nsd;
    this.fsQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.postMat);
    this.fsQuad.frustumCulled = false;
    this.fsScene.add(this.fsQuad);
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  /** what is held up to the eyes at the screen's own fineness (up to 1080 lines), for things with small print on them */
  private ovFine = false; private ovK = 1;
  setOverlayFine(on: boolean) { if (on === this.ovFine) return; this.ovFine = on; if (this.rtOverlay) this.makeOverlay(); }
  private makeOverlay() {
    const RW = this.lowW + this.margin * 2, RH = this.lowH + this.margin * 2, k = (this.ovK = this.ovFine ? Math.max(1, Math.min(this.scale, 1080 / this.lowH)) : 1), w = Math.round(RW * k), h = Math.round(RH * k), up = this.smooth || k !== 1 ? THREE.LinearFilter : THREE.NearestFilter;
    this.rtOverlay?.dispose(); this.rtOverlayPost?.dispose();
    this.rtOverlay = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, type: THREE.HalfFloatType });
    this.rtOverlay.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.rtOverlayPost = new THREE.WebGLRenderTarget(w, h, { minFilter: up, magFilter: up, depthBuffer: false });
  }

  resize() {
    // the backing store matches the device pixels exactly (fractional DPR laptops, 3x phones): the
    // browser must never resample the finished frame, or every pixel edge goes soft
    // renderScale (Settings > Display) renders fewer backing pixels and lets the canvas stretch them (slow GPUs)
    const dpr = Math.min(window.devicePixelRatio || 1, 3) * this.renderScale;
    this.dpr = dpr;
    const W = Math.max(1, Math.floor(window.innerWidth * dpr)), H = Math.max(1, Math.floor(window.innerHeight * dpr));
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(W, H, false);
    const canvas = this.renderer.domElement;
    canvas.style.width = (W / dpr) + 'px';
    canvas.style.height = (H / dpr) + 'px';
    canvas.style.imageRendering = 'pixelated';
    this.scale = this.pickScale(H);
    this.smooth = this.pixelFilter < 0.6;
    this.lowW = Math.ceil(W / this.scale);
    this.lowH = Math.ceil(H / this.scale);
    const RW = this.lowW + this.margin * 2, RH = this.lowH + this.margin * 2;
    this.rtScene?.dispose(); this.rtPost?.dispose();
    const depthTex = new THREE.DepthTexture(RW, RH);
    depthTex.type = THREE.FloatType;
    this.rtScene = new THREE.WebGLRenderTarget(RW, RH, {
      count: 2, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, depthTexture: depthTex,
      type: THREE.HalfFloatType,
    });
    const up = this.smooth ? THREE.LinearFilter : THREE.NearestFilter;
    this.rtPost = new THREE.WebGLRenderTarget(RW, RH, { minFilter: up, magFilter: up, depthBuffer: false });
    this.makeOverlay();
    this.overlayCamera.aspect = RW / RH;
    this.overlayCamera.updateProjectionMatrix();
    U.uSnapRes.value.set(RW, RH);
    this.postfx.setSize(RW, RH);
    this.motion.setSize(RW, RH, this.smooth);
    if (this.zoomLevel >= 0) this.setZoomLevel(this.zoomLevel);
  }

  get pixelsPerMetre() { return 1 / this.pxSize; }

  // ---------------------------------------------------------------- quality & atmosphere
  /** apply the graphics settings that live in Options (quality preset, film grain) */
  /**
   * Internal picture scale for a backing store H px tall: the pixel filter blends from the preset's
   * resolution cap (near native) down to the chunky targetLowH; above 0.6 it snaps to whole pixels.
   */
  private pickScale(H: number): number {
    const pf = clamp(this.pixelFilter, 0, 1);
    const hi = Math.min(H, HI_RES_H[this.qualityOverride ?? this.quality]);
    const tH = Math.max(120, hi + (Math.min(H, this.targetLowH) - hi) * pf);
    const sc = Math.max(1, H / tH);
    if (pf >= 0.6) return Math.max(1, Math.round(sc));
    return sc < 1.12 ? 1 : sc;
  }

  applySettings(s: { quality?: QualitySetting; grain?: number; pixelFilter?: number; motionBlur?: BlurLevel; renderScale?: number }) {
    if (typeof s.renderScale === 'number' && Math.abs(clamp(s.renderScale, 0.5, 1) - this.renderScale) > 1e-3) { this.renderScale = clamp(s.renderScale, 0.5, 1); this.resize(); }
    if (s.motionBlur) this.motion.level = s.motionBlur;
    if (s.quality) this.qualitySetting = s.quality;
    if (typeof s.grain === 'number') this.film = clamp(s.grain, 0, 2);
    if (typeof s.pixelFilter === 'number' && Math.abs(s.pixelFilter - this.pixelFilter) > 1e-3) { this.pixelFilter = clamp(s.pixelFilter, 0, 1); this.resize(); }
    const lvl = this.qualitySetting === 'auto' ? detectQuality() : this.qualitySetting;
    this.setQuality(lvl);
  }

  setQuality(level: QualityLevel) {
    this.quality = level;
    this.slowFor = 0;
    this.rebuildFx();
    // the preset caps the internal resolution: a step down (auto, frames running long) also renders fewer pixels
    if (this.rtScene && Math.abs(this.pickScale(this.renderer.domElement.height) - this.scale) > 1e-3) this.resize();
  }

  private rebuildFx() {
    const lvl = this.qualityOverride ?? this.quality;
    const q = QUALITY[lvl];
    this.fitShadows(q.sunShadow, q.spotShadow);
    const key = lvl + '|' + this.postfx.bypass + '|' + this.postfx.debugView;
    if (key === this.builtDefines) return;
    this.builtDefines = key;
    this.postfx.setQuality(q);
    this.postMat.defines = this.postfx.compositeDefines();
    this.postMat.needsUpdate = true;
  }

  /** shadow map resolution for the preset (a changed size drops the old map; three makes a new one) */
  private fitShadows(sun: number, spot: number) {
    const fit = (l: THREE.Light | null, n: number) => {
      const sh = (l as THREE.SpotLight | null)?.shadow;
      if (!sh || sh.mapSize.x === n) return;
      sh.mapSize.set(n, n);
      sh.map?.dispose(); (sh as any).map = null;
    };
    fit(this.sun, sun); fit(this.spot, spot);
  }

  /** photo mode helpers: force a level, or bypass all realism passes */
  setFxOverride(level: QualityLevel | null, bypass = false) {
    this.qualityOverride = level;
    this.postfx.bypass = bypass;
    this.rebuildFx();
  }

  /** atmosphere for a zone grade key (see src/gfx/fxconfig.ts) */
  setZoneFx(grade: string, instant = false) {
    this.zoneFxTarget = zoneFx(grade);
    if (instant) this.zoneFx = zoneFx(grade);
    this.postfx.zone = this.zoneFx;
  }

  /** Camera basis vectors */
  forward(out = new THREE.Vector3()) {
    return out.set(-Math.sin(this.yaw) * Math.cos(this.pitch), -Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch));
  }

  updateCamera(dt: number) {
    if (!this.externalRig) {
      this.yaw = lerp(this.yaw, this.yawTarget, 1 - Math.exp(-10 * dt));
      if (Math.abs(this.yaw - this.yawTarget) < 0.0005) this.yaw = this.yawTarget;
      this.pitch = damp(this.pitch, this.pitchTarget, 10, dt);
      this.pxSize = damp(this.pxSize, this.pxSizeTarget, 12, dt);
    }
    const cam = this.camera;
    const dist = 60;
    const F = this.forward(this.tmpF);
    const focus = this.tmpP.copy(this.target).add(this.camOffset);
    // orientation
    cam.position.copy(focus).addScaledVector(F, -dist);
    cam.up.set(0, 1, 0);
    cam.lookAt(focus);
    cam.updateMatrixWorld();
    const R = this.tmpR.setFromMatrixColumn(cam.matrixWorld, 0);
    const Up = this.tmpU.setFromMatrixColumn(cam.matrixWorld, 1);
    // pixel-perfect snap of the camera in its own image plane
    const ps = this.pxSize;
    const tr = focus.dot(R), tu = focus.dot(Up);
    const sr = Math.round(tr / ps) * ps, su = Math.round(tu / ps) * ps;
    this.subOffset.set((tr - sr) / ps, (tu - su) / ps);
    focus.addScaledVector(R, sr - tr).addScaledVector(Up, su - tu);
    cam.position.copy(focus).addScaledVector(F, -dist);
    cam.updateMatrixWorld();
    const RW = this.lowW + this.margin * 2, RH = this.lowH + this.margin * 2;
    const hw = (RW * ps) / 2, hh = (RH * ps) / 2;
    cam.left = -hw; cam.right = hw; cam.top = hh; cam.bottom = -hh;
    cam.near = 0.1; cam.far = 160;
    cam.updateProjectionMatrix();
    // shared camera basis for the screen-space passes
    CAMU.uCamPos.value.copy(cam.position);
    CAMU.uCamR.value.copy(R); CAMU.uCamU.value.copy(Up); CAMU.uCamF.value.copy(F);
    CAMU.uHalf.value.set(hw, hh);
    CAMU.uNear.value = cam.near; CAMU.uFar.value = cam.far;
    CAMU.uPxM.value = ps;
    CAMU.uSinPitch.value = Math.sin(this.pitch);
    CAMU.uPersp.value = 0;
    // lower angles hide more behind walls and props: widen the cutaway; the wet-floor sheen slides with the angle
    const tp = Math.tan(clamp(this.pitch, 0.2, 1.4));
    const cutK = clamp(TAN36 / tp, 0.6, 2.2);
    U.uCutScale.value = Math.max(1, cutK);
    U.uCutWide.value = Math.max(4.2, 5.5 * cutK);
    U.uSpecOff.value = 2.6 / tp;
  }

  private applyGrade(dt: number) {
    const g = this.grade, t = this.gradeTarget, k = 1 - Math.exp(-2 * dt);
    for (let i = 0; i < 3; i++) {
      g.lift[i] = lerp(g.lift[i], t.lift[i], k); g.gain[i] = lerp(g.gain[i], t.gain[i], k); g.tint[i] = lerp(g.tint[i], t.tint[i], k);
    }
    g.gamma = lerp(g.gamma, t.gamma, k); g.sat = lerp(g.sat, t.sat, k); g.vignette = lerp(g.vignette, t.vignette, k);
    g.levels = t.levels; g.grain = lerp(g.grain, t.grain, k);
    // atmosphere follows the zone the same way
    const z = this.zoneFx as any, zt = this.zoneFxTarget as any;
    for (const key of NUM_KEYS) z[key] = lerp(z[key], zt[key], k);
    for (const key of VEC_KEYS) for (let i = 0; i < 3; i++) z[key][i] = lerp(z[key][i], zt[key][i], k);
    const u = this.postMat.uniforms;
    u.uSat.value = g.sat * SAT_K * (z.vib ?? 1);
    // zone grades keep their colour (the coloured light washes are the look); only their darkening is eased
    u.uLift.value.set(...g.lift); brightGain(u.uGain.value, g.gain); u.uTint.value.set(...g.tint);
    u.uGamma.value = g.gamma;
    u.uExposure.value = (z.exposure ?? 1.75) * (this.fx.dim ?? 1);
    // first person puts big smooth light falloffs right in your face: finer steps so they don't contour
    // the pixel filter sets how much of the palette posterise survives (low: effectively smooth 8-bit)
    const pf = clamp(this.pixelFilter, 0, 1);
    const lv = this.eyeCamera ? g.levels * 2 : g.levels;
    u.uLevels.value = lv + (255 - lv) * (1 - pf) * (1 - pf);
    const clean = this.clean;
    u.uVignette.value = (clean ? 0.5 : 1) * g.vignette * VIG_K * (1 + this.lens);
    u.uGrain.value = (g.grain * 0.5 + 0.004) * (clean ? 0 : 1);
    u.uFilm.value = this.film;
    u.uGlitch.value = this.fx.glitch; u.uPanic.value = clean ? 0 : this.fx.panic; u.uHurt.value = clean ? 0 : this.fx.hurt; u.uDesat.value = this.fx.desat;
    u.uWobble.value = this.fx.wobble; u.uBlink.value = clean ? 0 : this.fx.blink; u.uCorruptFlash.value = this.fx.corruptFlash; u.uDream.value = this.fx.dream;
    u.uHeat.value = this.fx.heat;
    // ink: full hand-drawn lines with the chunky filter, a fine soft contour on the near-native picture
    const ink = 0.42 + 0.58 * pf;
    u.uOutline.value = this.fx.outline * ink; u.uEdgeLight.value = this.fx.edgeLight * ink;
    // zone atmosphere
    u.uAOStr.value = 1;
    u.uBloomStr.value = z.bloom * 0.3;
    u.uDirtStr.value = clean ? 0 : z.dirt * 0.35 * this.film;
    u.uReflect.value = z.reflect;
    u.uMistCol.value.set(z.mist[0], z.mist[1], z.mist[2]);
    u.uMistDens.value = z.mistDens; u.uMistFall.value = Math.max(0.05, z.mistFall); u.uMistLit.value = z.mistLit; u.uMistMax.value = z.mistMax;
    u.uMotes.value = z.motes;
    u.uRim.value = z.rim; u.uRimTint.value.set(z.rimTint[0], z.rimTint[1], z.rimTint[2]);
    u.uBlobN.value = Math.min(16, this.postfx.blobN);
    u.uSick.value = z.sick;
    u.uKeyShadow.value = QUALITY[this.qualityOverride ?? this.quality].ss > 0 && !this.postfx.bypass ? 1 : 0;
    u.uContrast.value = z.contrast;
    u.uSplitLo.value.set(z.splitLo[0], z.splitLo[1], z.splitLo[2]);
    u.uSplitHi.value.set(z.splitHi[0], z.splitHi[1], z.splitHi[2]);
    U.uPool.value = this.postfx.bypass ? 0 : z.pool;
    U.uBounceTint.value.set(z.bounce[0], z.bounce[1], z.bounce[2]);
    u.uFlicker.value = this.calm ? 0 : 1;
    U.uCaustics.value = z.caustics;
    U.uSheen.value = z.sheen;
  }

  /** flashlight cone + sun shafts for the volumetric pass and motes (after the scene pass: shadow matrices are fresh) */
  private updateLightUniforms() {
    const s = this.spot, S = SPOTU;
    if (s && s.visible && s.intensity > 0.01) {
      S.uSpotOn.value = 1;
      S.uSpotPos.value.setFromMatrixPosition(s.matrixWorld);
      S.uSpotDir.value.setFromMatrixPosition(s.target.matrixWorld).sub(S.uSpotPos.value).normalize();
      const outer = Math.cos(s.angle), inner = Math.cos(s.angle * (1 - s.penumbra));
      S.uSpotCos.value.set(outer, Math.max(inner, outer + 0.01));
      S.uSpotRange.value = s.distance || 18;
      S.uSpotCol.value.copy(s.color).multiplyScalar(Math.min(1.6, s.intensity / 26));
      const map = s.castShadow ? (s.shadow.map as any)?.depthTexture as THREE.Texture | undefined : undefined;
      S.tSpotShadow.value = map ?? this.noShadow.depthTexture;
      S.uSpotShadowOn.value = map ? 1 : 0;
      if (map) S.uSpotMat.value.copy(s.shadow.matrix);
    } else S.uSpotOn.value = 0;
    const sun = this.sun;
    if (sun && sun.intensity > 0.01 && sun.castShadow) {
      const map = (sun.shadow.map as any)?.depthTexture as THREE.Texture | undefined;
      S.uSunOn.value = map ? 1 : 0;
      S.tSunShadow.value = map ?? this.noShadow.depthTexture;
      if (map) S.uSunMat.value.copy(sun.shadow.matrix);
      S.uSunCol.value.copy(sun.color).multiplyScalar(Math.min(2, sun.intensity));
      // where the sun sits in screen space (warm glow on that side), stronger when it is low
      const d = this.tmpP.copy(sun.position).sub(sun.target.position).normalize();
      const sx = d.dot(CAMU.uCamR.value), sy = d.dot(CAMU.uCamU.value), sl = Math.hypot(sx, sy) || 1;
      const pu = this.postMat.uniforms;
      pu.uSunDir2.value.set(sx / sl, sy / sl);
      pu.uSunDir3.value.copy(d);
      pu.uSunGlow.value = this.zoneFx.sunShafts * (1.2 - Math.min(1, Math.max(0, d.y)) * 0.8);
    } else { S.uSunOn.value = 0; this.postMat.uniforms.uSunGlow.value = 0; }
  }

  /** Player view-space position used by the wall cutout */
  updatePlayerView(worldPos: THREE.Vector3) {
    U.uPlayerPos.value.copy(worldPos);
    U.uCamFwd.value.set(-Math.sin(this.yaw), -Math.cos(this.yaw)).normalize();
    const v = this.tmpP.copy(worldPos).add(this.tmpR.set(0, 1.0, 0)).applyMatrix4(this.camera.matrixWorldInverse);
    U.uPlayerView.value.copy(v);
    CAMU.uFloorY.value = worldPos.y;
    U.uFloorRef.value = worldPos.y;
  }

  private pass = (m: THREE.ShaderMaterial, rt: THREE.WebGLRenderTarget) => {
    this.fsQuad.material = m;
    this.renderer.setRenderTarget(rt);
    this.renderer.render(this.fsScene, this.fsCam);
  };

  /** rolling frame time; 'auto' quality steps down after several seconds of slow frames */
  private trackFrame() {
    const now = performance.now();
    const ms = now - this.lastFrameAt;
    this.lastFrameAt = now;
    if (ms > 0) this.rawMs = this.rawMs * 0.8 + Math.min(ms, 2000) * 0.2;
    if (ms <= 0 || ms > 250) return;
    this.frameMs = this.frameMs * 0.95 + ms * 0.05;
    if (this.qualitySetting !== 'auto' || this.qualityOverride || this.quality === 'low') { this.slowFor = 0; return; }
    if (this.frameMs > 27) this.slowFor += ms / 1000; else this.slowFor = Math.max(0, this.slowFor - ms / 2000);
    if (this.slowFor > 6) this.setQuality(this.quality === 'high' ? 'medium' : 'low');
  }

  /** aim the screen-space passes at the eye camera (perspective) and fit its field of view to the picture */
  private setupEye(eye: THREE.PerspectiveCamera, RW: number, RH: number) {
    const asp = RW / RH;
    const base = THREE.MathUtils.degToRad(this.eyeFov + this.eyeFovAdd * Math.min(1, this.eyeFov / 62));
    // portrait: keep roughly the horizontal view of a 6:5 picture
    const vf = asp >= 1.2 ? base : Math.min(THREE.MathUtils.degToRad(104), 2 * Math.atan(Math.tan(base / 2) * 1.2 / asp));
    eye.fov = THREE.MathUtils.radToDeg(vf);
    eye.aspect = asp;
    eye.updateProjectionMatrix();
    eye.updateMatrixWorld();
    const tY = Math.tan(vf / 2), tX = tY * asp;
    CAMU.uCamPos.value.setFromMatrixPosition(eye.matrixWorld);
    CAMU.uCamR.value.setFromMatrixColumn(eye.matrixWorld, 0).normalize();
    CAMU.uCamU.value.setFromMatrixColumn(eye.matrixWorld, 1).normalize();
    CAMU.uCamF.value.setFromMatrixColumn(eye.matrixWorld, 2).normalize().negate();
    CAMU.uHalf.value.set(tX, tY);
    CAMU.uNear.value = eye.near; CAMU.uFar.value = eye.far;
    CAMU.uPersp.value = 1;
    CAMU.uPxPersp.value = (2 * tY) / RH;
    CAMU.uPxM.value = (2 * tY * 3) / RH;
    // no sub-pixel scroll: the perspective picture is never snapped
    this.subOffset.set(0, 0);
  }

  /**
   * lights that must always count (the game's flashlight and point-light pools): three builds a shader
   * per light count, so a light that hides when unused (a torch switched off, a friend's torch joining)
   * would recompile every lit material in the scene. They stay in at zero intensity instead.
   */
  pinLights: THREE.Light[] = [];
  private shownTmp: boolean[] = [];

  /** keep the light set stable and skip shadow maps nobody can see */
  private prepLights() {
    for (const l of this.pinLights) if (!l.visible) { l.visible = true; l.intensity = 0; }
    // a shadow map is drawn at least once (a sampler with no map bound is a GL error that drops every
    // lit draw), then only while its light is on
    const sun = this.sun;
    if (sun?.castShadow) sun.shadow.autoUpdate = sun.intensity > 0.01 || !sun.shadow.map;
    const sp = this.spot;
    if (sp?.castShadow) sp.shadow.autoUpdate = (sp.visible && sp.intensity > 0.01) || !sp.shadow.map;
  }

  render(dt: number) {
    const r = this.renderer;
    for (const f of this.beforeRender) f(dt);
    this.trackFrame();
    this.rebuildFx();
    this.prepLights();
    this.applyGrade(dt);
    if (this.full) { const c = r.domElement, t = this.full(r, c.width, c.height); this.present(t, null, true); for (const f of this.afterRender) f(r); return; }
    const eye = this.eyeCamera;
    if (eye) this.setupEye(eye, this.lowW + this.margin * 2, this.lowH + this.margin * 2);
    // 1. scene into low-res MRT
    r.setRenderTarget(this.rtScene);
    r.setClearColor(0x000000, 1);
    r.clear(true, true, true);
    if (eye) {
      // first person: full-height walls (no cutaway), the survivor's own body out of the way
      const cutWas = U.uCutOn.value;
      U.uCutOn.value = 0;
      U.uCloseUp.value = 1;
      const shown = this.shownTmp; shown.length = 0;
      for (const o of this.eyeHide) { shown.push(o.visible); o.visible = false; }
      r.render(this.scene, eye);
      for (let i = 0; i < this.eyeHide.length; i++) this.eyeHide[i].visible = shown[i];
      U.uCutOn.value = cutWas;
      U.uCloseUp.value = 0;
    } else r.render(this.scene, this.camera);
    this.updateLightUniforms();
    // 2. realism passes (AO, bloom, volumetrics) at low / half res
    const fxo = this.postfx.run(this.pass, { color: this.rtScene.textures[0], normal: this.rtScene.textures[1], depth: this.rtScene.depthTexture! }, this.zoneFx);
    // 3. composite (reflections, outline, haze, mist, bloom, grade, dither) into rtPost
    const RW = this.lowW + this.margin * 2, RH = this.lowH + this.margin * 2;
    const pu = this.postMat.uniforms;
    pu.tColor.value = this.rtScene.textures[0];
    pu.tNormal.value = this.rtScene.textures[1];
    pu.tDepth.value = this.rtScene.depthTexture;
    {
      // the local warp: the world bends near the point (materials uWarpAt) and the picture round it wraps (uWarpSS)
      const w = this.warp, cam = eye ?? this.camera;
      if (!w.fresh) w.s = 0;
      w.fresh = false;
      U.uWarpK.value = w.s; U.uWarpAt.value.set(w.x, w.y, w.z, w.r);
      if (w.s > 0.001) {
        const c = this.warpTmp.set(w.x, w.y, w.z).project(cam);
        const up = this.warpTmp2.set(0, 1, 0).applyQuaternion(cam.quaternion).multiplyScalar(w.r).add(this.warpTmp.set(w.x, w.y, w.z)).project(cam);
        c.set(w.x, w.y, w.z).project(cam);
        const rad = Math.max(0.02, Math.abs(up.y - c.y) / 2);
        pu.uWarpSS.value.set((c.x + 1) / 2, (c.y + 1) / 2, rad, c.z < 1 ? w.s : 0);
      } else pu.uWarpSS.value.w = 0;
    }
    pu.tAO.value = fxo.ao; pu.tVol.value = fxo.vol; pu.tBloom.value = fxo.bloom; pu.tBloomWide.value = fxo.wide;
    pu.uRes.value.set(RW, RH);
    this.pass(this.postMat, this.rtPost);
    let shown: THREE.Texture = this.rtPost.texture;
    // 3a. the world redrawn (the blueprint, src/build/bp/ink.ts): its picture takes the place of the composite
    const redrawn = eye ? null : this.redraw?.({ pass: this.pass, post: shown, color: this.rtScene.textures[0], normal: this.rtScene.textures[1], depth: this.rtScene.depthTexture!, ao: fxo.ao, cam: this.camera, w: RW, h: RH });
    if (redrawn) shown = redrawn;
    // 3b. motion blur and the mind's eye (skipped when off and the mind is calm)
    if (!redrawn && !this.postfx.bypass && this.motion.active()) {
      this.motion.quality = this.qualityOverride ?? this.quality;
      shown = this.motion.run(this.pass, this.rtPost.texture, this.rtScene.depthTexture!, eye ?? this.camera, dt, eye ? eye.position : this.target, this.postfx);
    }
    this.present(shown, eye, false);
    this.warmStep();
    // 6. small screen-space layers drawn with this same context (the body HUD): no second WebGL context
    for (const f of this.afterRender) f(r);
  }
  /** the close-up layer through its film, then the picture and it onto the screen */
  private present(shown: THREE.Texture, eye: THREE.Camera | null, full: boolean) {
    const r = this.renderer, pu = this.postMat.uniforms, RW = this.lowW + this.margin * 2, RH = this.lowH + this.margin * 2;
    // 4. overlay scene (held devices) into its own low-res target, then its film (grade, outline, grain)
    // once per low-res pixel into rtOverlayPost
    const overlay = !full && this.overlayEnabled && !this.hideOverlay;
    if (overlay) {
      r.setRenderTarget(this.rtOverlay);
      r.setClearColor(0x000000, 0);
      r.clear(true, true, true);
      SHEET.uSheet.value = this.overlaySheet ? 1 : 0; r.render(this.overlayScene, this.overlayCamera); SHEET.uSheet.value = 0;
      const ou = this.overlayBlitMat.uniforms;
      ou.tSrc.value = this.rtOverlay.texture;
      ou.uLowRes.value.set(this.rtOverlay.width, this.rtOverlay.height);
      // share the world's grade and film so the close-up sits in the same picture
      ou.uLift.value.copy(pu.uLift.value); ou.uGain.value.copy(pu.uGain.value); ou.uTint.value.copy(pu.uTint.value);
      ou.uGamma.value = pu.uGamma.value; ou.uSat.value = pu.uSat.value; ou.uLevels.value = pu.uLevels.value;
      ou.uGrain.value = pu.uGrain.value * 0.45; ou.uVignette.value = pu.uVignette.value * 0.8;
      ou.uTime.value = performance.now() / 1000;
      ou.uLight.value = this.overlayLight; ou.uDark.value = this.overlayFilm;
      const tr = this.overlayTrue; if (tr > 0) { ou.uLift.value.multiplyScalar(1 - tr); ou.uGain.value.lerp(ONE, tr); ou.uTint.value.lerp(ONE, tr); ou.uGamma.value += (1 - ou.uGamma.value) * tr; ou.uSat.value += (1 - ou.uSat.value) * tr; ou.uVignette.value *= 1 - tr; ou.uGrain.value *= 1 - tr; ou.uDark.value *= 1 - tr * 0.8; }
      ou.uLight.value = this.overlayLight; ou.uDark.value = this.overlayFilm; ou.uInk.value = 0;
      if (this.overlaySheet) { ou.uLift.value.setScalar(0); ou.uGain.value.setScalar(1); ou.uTint.value.setScalar(1); ou.uGamma.value = 1; ou.uSat.value = 1.06; ou.uLevels.value = 40; ou.uGrain.value = 0; ou.uVignette.value = 0.22; ou.uLight.value = 1; ou.uInk.value = 0.011; ou.tDepth.value = this.rtOverlay.depthTexture; }
      this.pass(this.overlayBlitMat, this.rtOverlayPost);
    }
    // 5. upscale to screen with sub-pixel camera offset, the close-up layer over it (one full-res pass)
    r.setRenderTarget(null);
    const bu = this.blitMat.uniforms;
    bu.tSrc.value = shown;
    bu.tOv.value = this.rtOverlayPost.texture;
    bu.uOvOn.value = overlay ? 1 : 0;
    bu.uLowRes.value.set(RW, RH); bu.uOvRes.value.set(this.rtOverlay.width, this.rtOverlay.height, this.ovK);
    bu.uScale.value = this.scale;
    bu.uSmooth.value = this.smooth ? 1 : 0;
    bu.uMargin.value = this.margin;
    bu.uOffset.value.copy(this.subOffset); bu.uFull.value = full ? 1 : 0; if (full) bu.uCanvas.value.set(r.domElement.width, r.domElement.height);
    this.fsQuad.material = this.blitMat;
    r.render(this.fsScene, this.fsCam);
  }
  /** a room that fills the screen and is drawn at its own size (a workshop, src/craft/tables/shop): its finished picture
   *  stands where the world's would, which is not drawn at all; the close-up layer is drawn in it, not over it */
  full: ((r: THREE.WebGLRenderer, w: number, h: number) => THREE.Texture) | null = null;
  /** a screen-space redraw of the finished world picture (null: the picture as it is); the isometric camera only */
  redraw: ((c: RedrawCtx) => THREE.Texture | null) | null = null;
  /** called at the end of every render with the renderer, default framebuffer bound */
  readonly afterRender: ((r: THREE.WebGLRenderer) => void)[] = [];

  // ---------------------------------------------------------------- progressive shader warm-up
  // Close-up stages (src/fp: build, cook, scope, trade...) sit hidden in the overlay scene until they are
  // first opened, and a hidden material is only compiled when it first draws: opening one used to stall
  // for its shaders. After the world has settled, one hidden stage per tick is compiled ahead (in the
  // background where the GPU driver can: KHR_parallel_shader_compile), and the world scene is swept now
  // and then so props, creatures and items that are still hidden are ready before they show.
  private warmFrames = 0;
  /** rolling frame interval without the long-frame cut-off (warm-up only runs on a machine that keeps up) */
  private rawMs = 16;
  private warmAt = 0;
  private warmed = new WeakSet<THREE.Object3D>();
  private warmWorldAt = 0;
  /** dev / probes: number of warm-up compiles issued */
  warmCount = 0;

  private compileAhead(scene: THREE.Scene, cam: THREE.Camera) {
    const r = this.renderer as THREE.WebGLRenderer & { compileAsync?: (s: THREE.Object3D, c: THREE.Camera) => Promise<unknown> };
    // compile() only submits the shaders; nothing waits on them until they first draw
    if (r.compileAsync && r.extensions.has('KHR_parallel_shader_compile')) r.compileAsync(scene, cam).catch(() => { /* drawn later anyway */ });
    else r.compile(scene, cam);
    this.warmCount++;
  }

  private warmStep() {
    const now = performance.now();
    // start once the world has drawn a few frames (its own shaders first)
    if (++this.warmFrames === 6) this.warmAt = now + 1500;
    if (this.warmFrames < 6 || now < this.warmAt) return;
    this.warmAt = now + 700;
    // compiling ahead only pays where the driver compiles in the background, or where frames have room to
    // spare; a software GL that already struggles would just pay twice (on first use it compiles anyway)
    if (!this.renderer.extensions.has('KHR_parallel_shader_compile') && this.rawMs > 40) return;
    try {
      // one hidden close-up stage, compiled with exactly the lights it will have (its own rig + the scene's)
      const os = this.overlayScene;
      const stage = os.children.find((c) => !c.visible && c.name.startsWith('fp:') && !this.warmed.has(c));
      if (stage) {
        this.warmed.add(stage);
        const kids = os.children;
        os.children = kids.filter((c) => c === stage || !c.name.startsWith('fp:'));
        stage.visible = true;
        try { this.compileAhead(os, this.overlayCamera); } finally { stage.visible = false; os.children = kids; }
        return;
      }
      // the world, every few seconds (cheap when everything is already compiled)
      if (now > this.warmWorldAt) {
        this.warmWorldAt = now + 4000;
        this.compileAhead(this.scene, this.eyeCamera ?? this.camera);
      }
    } catch (e) { console.warn('shader warm-up', e); }
  }

  /** Convert CSS pixel coords to a world ray, intersect with horizontal plane y */
  screenToWorld(cssX: number, cssY: number, planeY = 0): THREE.Vector3 | null {
    const ray = this.screenRay(cssX, cssY);
    if (Math.abs(ray.direction.y) < 1e-5) return null;
    const t = (planeY - ray.origin.y) / ray.direction.y;
    return ray.origin.clone().addScaledVector(ray.direction, t);
  }

  screenRay(cssX: number, cssY: number): THREE.Ray {
    // low-res pixel coords (account for scale, margin and sub-pixel offset)
    const sx = cssX * this.dpr, sy = (window.innerHeight - cssY) * this.dpr;
    const RW = this.lowW + this.margin * 2, RH = this.lowH + this.margin * 2;
    const lx = sx / this.scale + this.margin + this.subOffset.x;
    const ly = sy / this.scale + this.margin + this.subOffset.y;
    const ndc = new THREE.Vector3((lx / RW) * 2 - 1, (ly / RH) * 2 - 1, -1);
    if (this.eyeCamera) {
      const origin = new THREE.Vector3().setFromMatrixPosition(this.eyeCamera.matrixWorld);
      const dir = ndc.clone().unproject(this.eyeCamera).sub(origin).normalize();
      return new THREE.Ray(origin, dir);
    }
    const origin = ndc.clone().unproject(this.camera);
    const dir = this.forward().normalize();
    return new THREE.Ray(origin, dir);
  }

  worldToScreen(p: THREE.Vector3): { x: number; y: number; z: number } {
    const v = p.clone().project(this.eyeCamera ?? this.camera);
    const RW = this.lowW + this.margin * 2, RH = this.lowH + this.margin * 2;
    const lx = (v.x + 1) / 2 * RW, ly = (v.y + 1) / 2 * RH;
    const sx = (lx - this.margin - this.subOffset.x) * this.scale, sy = (ly - this.margin - this.subOffset.y) * this.scale;
    return { x: sx / this.dpr, y: window.innerHeight - sy / this.dpr, z: v.z };
  }

  /** CSS px per world metre at current zoom (for sizing DOM bubbles) */
  cssPerMetre() { return (this.scale / this.pxSize) / this.dpr; }

  /** zoom levels expressed as low-res pixels per metre at a 360-line picture (scaled with the picture height) */
  static readonly ZOOMS = [18, 24, 32, 40, 48, 58, 70];
  private zoomLevel = -1;
  setZoomLevel(level: number) {
    const z = PixelRenderer.ZOOMS;
    this.zoomLevel = clamp(Math.round(level), 0, z.length - 1);
    // the same framing on every screen: taller internal pictures (1080p, 1440p) get finer pixels, not
    // a wider view; narrow (portrait) views pull out so roughly 7.5 m stay visible across the screen
    const base = z[this.zoomLevel];
    const ppm = Math.min(base * clamp(this.lowH / 360, 0.8, 3.2), base * this.lowW / 300);
    this.pxSizeTarget = 1 / ppm;
  }
}
