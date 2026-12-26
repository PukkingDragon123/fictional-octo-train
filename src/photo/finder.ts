// THE CAMERA (round 40): a real tool, in every unit's pocket from the start. P raises it: the view goes to the unit's
// own eyes with the instant camera up in both hands, the world still running. The mouse looks about, the wheel (or the
// right button) zooms, a click presses the shutter, P / Esc or a blow puts it down. A shot with a living inhabitant in
// the frame (./shot.ts) is a photograph of it: the print drops out of the camera, is looked at and pocketed
// (./print.ts), and its file in the Archive opens a tier further (src/game/archive).
//   G.camera.finder    up   raise()   lower()   toggle()   shoot()   yaw (game.ts steers by it)
//   bus 'photographed' { species, cell, risky, grade, tier }   'cameraRaised' (bool)
// The old free camera (src/game/photo.ts, saves a picture of the screen) is on Shift+P.
import * as THREE from 'three';
import { bus } from '../core/events';
import { G } from '../game/G';
import type { Game } from '../game/game';
import type { CameraController } from '../game/camera';
import { clamp } from '../core/math';
import { fpArm, fpLightRig, type FpArm } from '../fp/hands';
import { fpClaim, fpRelease, fpGroup, fpOwner, fpCamera } from '../fp/fp';
import { eyeActive, eyeCamera, eyeEnter } from '../fp/eye';
import { fpMat } from '../craft/fpKit';
import { itemCloseGeometry, itemGeometry } from '../items/itemMeshes';
import { itemCloseMat } from '../items/itemLook';
import { aim, FRAME_H, resetShots, taken, type Target } from './shot';
import { makeThumb, PrintDrop } from './print';
import { addPrint, fileShot, photoRp, spareCash } from '../game/archive';
import { grantResearch } from '../game/research';
import { addDollars } from '../game/economy/money';
import { discover } from '../game/meridian';
import { fireGun } from '../game/fn/flashgun';
import { learnRule } from '../creatures/rules';

/** the camera's size in the hands' scene (0.14 m wide as an item) */
const SIZE = 2.35;
const WIDE = 58, TELE = 26, FOREARM = 0.26, ARM = 1.25;
/** where the camera is held (the hands' scene), and where its print comes out */
const HOLD = new THREE.Vector3(0, -0.335, -1.16);
const _d = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion(), _t = new THREE.Vector3(), _e = new THREE.Vector3();

export class Viewfinder {
  up = false;
  yaw = 0; pitch = 9;
  private fov = WIDE; private fovGoal = WIDE; private tele = false;
  private rise = 0;                       // 0 the hands are down .. 1 the camera is up
  private kick = 0; private kickV = 0;
  private dip = 0;                        // the camera steps down while a print is being looked at
  private cock = 0;                       // seconds until the shutter is wound again
  private swayX = 0; private swayY = 0;
  private stage: { body: THREE.Group; arms: { a: FpArm; s: 1 | -1 }[]; glow: THREE.PointLight } | null = null;
  private print: PrintDrop | null = null;
  private target: Target | null = null; private lookT = 0;
  private hud: HTMLCanvasElement | null = null; private brk = { x: 0, y: 0, w: 0, h: 0, k: 0 };
  private lastX = -1; private lastY = -1; private locked = false;
  private touch: { id: number; x: number; y: number; moved: number } | null = null;

  constructor(private g: Game, private cam: CameraController) {
    resetShots();
    // capture phase, idle unless the camera is up: while it is, the mouse belongs to it
    window.addEventListener('mousemove', this.onMove, true);
    for (const t of ['mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'auxclick'] as const) window.addEventListener(t, this.onMouse, true);
    window.addEventListener('wheel', this.onWheel, { capture: true, passive: false });
    window.addEventListener('keydown', this.onKey, true);
    for (const t of ['touchstart', 'touchmove', 'touchend'] as const) window.addEventListener(t, this.onTouch, { capture: true, passive: false });
    document.addEventListener('pointerlockchange', () => {
      const on = !!document.pointerLockElement;
      // Esc leaves the lock without a key event: it means the camera goes down
      if (this.locked && !on && this.up) this.lower();
      this.locked = on;
    });
    bus.on('fpLost', (n: string) => { if (n === 'camera') this.drop(); });
    bus.on('playerHit', (p: { isLocal?: boolean }) => { if (p?.isLocal && this.up) this.lower(); });
    bus.on('death', (p: { isLocal?: boolean }) => { if (p?.isLocal) this.lower(); });
  }

  toggle() { if (this.up) this.lower(); else this.raise(); }
  private canRaise(): boolean {
    const g = this.g, p = g.local, cur = p?.actions.current;
    return !!p && !!g.view && !p.body.dead && !p.body.downed && !p.sleeping && !p.inVehicle && !p.carriedBy && !g.transitioning && !(cur && cur.started && cur.locks) && !g.ui?.blocksMovement?.() && !this.cam.photo.active;
  }
  raise() {
    if (this.up || !this.canRaise() || !fpClaim('camera', 3, { cinematic: 'full', eyePitch: 9 })) return;
    const p = this.g.local;
    this.up = true; this.rise = 0; this.yaw = p.facing; this.pitch = 9; this.tele = false; this.fov = this.fovGoal = WIDE; this.lastX = -1; this.target = null; this.brk.k = 0;
    this.build();
    document.body.classList.add('finder-up');
    const el = this.g.pr.renderer.domElement;
    try { const r = el.requestPointerLock?.() as unknown as Promise<void> | undefined; r?.catch?.(() => { /* no lock: the edges turn it */ }); } catch { /* the same */ }
    G.audio?.ui?.('cam_up', 0.8);
    bus.emit('cameraRaised', true);
  }
  lower() {
    if (!this.up) return;
    fpRelease('camera');
    this.drop();
  }
  private drop() {
    if (!this.up) return;
    this.up = false; this.target = null; G.audio?.ui?.('cam_down', 0.7);
    this.print?.dispose(); this.print = null;
    document.body.classList.remove('finder-up');
    if (this.hud) this.hud.style.display = 'none';
    if (document.pointerLockElement) document.exitPointerLock?.();
    // the cursor's old place must not swing the unit round
    const p = this.g.local; if (p) p.targetFacing = p.facing;
    bus.emit('cameraRaised', false);
  }

  // ================================================================== input (while it is up)
  private look(dx: number, dy: number) {
    const k = (this.fov / WIDE) * 0.0027;
    this.yaw += dx * k; this.pitch = clamp(this.pitch + (dy * k * 180) / Math.PI, -32, 44);
  }
  private onMove = (e: MouseEvent) => {
    if (!this.up) return;
    e.stopImmediatePropagation();
    if (this.locked) { this.look(e.movementX, e.movementY); return; }
    if (this.lastX >= 0) this.look((e.clientX - this.lastX) * 1.6, (e.clientY - this.lastY) * 1.3);
    this.lastX = e.clientX; this.lastY = e.clientY;
  };
  private onMouse = (e: MouseEvent) => {
    if (!this.up) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (e.type === 'mousedown') { if (e.button === 0) this.shoot(); else if (e.button === 2) this.zoom(!this.tele); }
  };
  private onWheel = (e: WheelEvent) => {
    if (!this.up) return;
    e.stopImmediatePropagation(); e.preventDefault();
    this.fovGoal = clamp(this.fovGoal + Math.sign(e.deltaY) * 7, TELE, WIDE); this.tele = this.fovGoal < (WIDE + TELE) / 2;
    G.audio?.ui?.('cam_zoom', 0.6);
  };
  private onKey = (e: KeyboardEvent) => {
    if (!this.up) return;
    if (e.code === 'KeyP' || e.code === 'Escape') { if (!e.repeat) this.lower(); } else if (e.code === 'Space' || e.code === 'Enter') { if (!e.repeat) this.shoot(); } else return;
    e.stopImmediatePropagation(); e.preventDefault();
  };
  private onTouch = (e: TouchEvent) => {
    if (!this.up) return;
    const t = e.changedTouches[0];
    // the stick and the buttons stay theirs; the picture is for looking (drag) and shooting (tap)
    if (e.type === 'touchstart') { if (this.touch || (e.target as HTMLElement)?.tagName !== 'CANVAS' || t.clientX < window.innerWidth * 0.3) return; this.touch = { id: t.identifier, x: t.clientX, y: t.clientY, moved: 0 }; } else {
      const m = this.touch && [...e.changedTouches].find((q) => q.identifier === this.touch!.id);
      if (!m || !this.touch) return;
      if (e.type === 'touchmove') { const dx = m.clientX - this.touch.x, dy = m.clientY - this.touch.y; this.touch.moved += Math.abs(dx) + Math.abs(dy); this.look(-dx * 1.7, -dy * 1.4); this.touch.x = m.clientX; this.touch.y = m.clientY; } else { if (this.touch.moved < 12) this.shoot(); this.touch = null; }
    }
    e.stopImmediatePropagation(); e.preventDefault();
  };
  private zoom(on: boolean) { this.tele = on; this.fovGoal = on ? TELE + 4 : WIDE; G.audio?.ui?.('cam_zoom', 0.9); }

  // ================================================================== the shutter
  shoot() {
    const g = this.g, p = g.local;
    if (!this.up || this.cock > 0 || this.rise < 0.9 || !eyeActive() || !p) return;
    this.cock = 0.7; this.kickV -= 3.2;
    const t = aim(p, eyeCamera());
    G.audio?.flat?.('cam_snap', 'sfx', 0.9, 0.97 + Math.random() * 0.06);
    const pic = this.expose(t?.d ?? 4);
    this.flash();
    if (fireGun(p).length) G.audio?.at?.('tc_zap', p.x, p.z, 0.7);
    bus.emit('noise', { x: p.x, z: p.z, radius: 4.5, kind: 'shutter', zone: p.zoneKey, by: p.id });
    // the flash is seen by whatever it lights
    if (t && g.role !== 'client') t.c.awareness.set(p.id, Math.min(1.4, (t.c.awareness.get(p.id) ?? 0) + (t.d < 9 ? 0.45 : 0.2)));
    if (!t || !t.fresh || !pic) return;
    taken(t.c);
    this.cock = 3.4;
    this.file(t, pic.url);
    this.print?.dispose();
    this.print = new PrintDrop(this.stage!.body.parent!, pic.cv, t.cell.title, () => _t.copy(HOLD).setY(HOLD.y + 0.1 + this.kick * 0.1), () => {
      this.print?.dispose(); this.print = null;
      bus.emit('printPocketed', { cell: t.cell.id });
    });
  }
  /** put it in its file: the tier, the pay, the rule */
  private file(t: Target, url: string) {
    const key = t.cell.species, th = t.cell.threat, p = this.g.local;
    discover(t.c.sp.key);
    const tier = fileShot(key);
    addPrint(t.cell.id, { url, grade: t.grade, risky: t.risky, at: Date.now(), zone: p.zoneKey });
    if (tier > 0) grantResearch(photoRp(th, tier as 1 | 2 | 3, t.grade, t.risky), 'photo:' + key);
    else addDollars(spareCash(th, t.grade, t.risky), 'photo:' + key);
    if (tier === 2) learnRule(t.c.sp.key, 'watched');
    if (tier === 3) bus.emit('think', p, t.cell.weak);
    bus.emit('photographed', { species: key, cell: t.cell.id, risky: t.risky, grade: t.grade, tier });
  }
  /** draw the world once more, lit by the flash and without the hands, and cut the frame out of it */
  private expose(d: number) {
    const pr = this.g.pr, cv = pr.renderer.domElement, e = eyeCamera().position, L = this.g.points[0];
    const had = pr.hideOverlay;
    try {
      if (L) { L.position.copy(e).add(_d.set(0, 0.12, 0)); L.color.set(0xfff6e6); L.intensity = 30 * Math.max(1, Math.min(9, (d / 3) ** 2)); L.distance = Math.max(13, d * 2.2); }
      pr.hideOverlay = true;
      pr.render(0);
      const h = cv.height * FRAME_H, w = Math.min(cv.width * 0.98, (h * 4) / 3);
      return makeThumb(cv, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
    } catch (err) { console.warn('photograph', err); return null; } finally { pr.hideOverlay = had; }
  }
  private flash() {
    if (this.stage) this.stage.glow.intensity = 9;
    if (document.documentElement.classList.contains('reduce-flash')) return;
    const f = document.createElement('div');
    f.style.cssText = 'position:fixed;inset:0;z-index:8999;background:#fff8e8;opacity:.9;pointer-events:none;transition:opacity .4s ease-out';
    document.body.append(f);
    requestAnimationFrame(() => { f.style.opacity = '0'; });
    setTimeout(() => f.remove(), 460);
  }

  // ================================================================== the hands and the camera in them
  private build() {
    const grp = fpGroup('camera');
    if (!this.stage) {
      const body = new THREE.Group();
      // the item's own model, standing as it was built (its back to the unit)
      const geo = itemCloseGeometry('camera_polaroid') || itemGeometry('camera_polaroid')!;
      const mesh = new THREE.Mesh(geo, geo.attributes.aSurf ? itemCloseMat(null) : fpMat());
      mesh.frustumCulled = false; mesh.position.y = -0.05; body.scale.setScalar(SIZE);
      body.add(mesh);
      const lit = fpLightRig(); for (const l of lit.children) (l as THREE.Light).intensity *= 0.55;
      grp.add(body, lit);
      const glow = new THREE.PointLight(0xfff2dc, 0, 3); glow.position.set(0, 0.1, -1.6); grp.add(glow);
      const p = this.g.local as unknown as { app?: { skin?: number; suit?: { sleeves?: string } } };
      const arms = ([1, -1] as const).map((s) => {
        const a = fpArm(s === 1 ? 'right' : 'left', { skin: p?.app?.skin ?? 0xe8b98f, sleeve: 0xeeb415, sleeveStyle: p?.app?.suit?.sleeves === 'rolled' ? 'rolled' : 'long', scale: ARM });
        a.pose('cup', true); a.idle = false; grp.add(a.root);
        return { a, s };
      });
      this.stage = { body, arms, glow };
    }
  }

  update(dt: number) {
    if (!this.up) return;
    const g = this.g, p = g.local;
    if (!p || p.body.dead || p.body.downed || p.inVehicle || g.transitioning || g.ui?.blocksMovement?.() || fpOwner() !== 'camera') { this.lower(); return; }
    dt = Math.min(0.05, dt);
    // no pointer lock: held at the edge of the screen the view keeps turning
    if (!this.locked && this.lastX >= 0 && !this.touch) {
      const e = this.lastX / window.innerWidth, m = 0.06;
      if (e < m) this.yaw -= dt * 1.8 * (1 - e / m); else if (e > 1 - m) this.yaw += dt * 1.8 * (1 - (1 - e) / m);
    }
    this.fov += (this.fovGoal - this.fov) * Math.min(1, dt * 9);
    const cam = fpCamera();
    if (Math.abs(cam.fov - 40) > 0.01) { cam.fov = 40; cam.updateProjectionMatrix(); }
    if (eyeActive()) { eyeEnter({ pitchDeg: this.pitch, fov: this.fov }); this.rise = Math.min(1, this.rise + dt * 3.2); }
    this.cock = Math.max(0, this.cock - dt);
    // the recoil and the hands' own weight
    this.kickV += (-this.kick * 260 - this.kickV * 17) * dt; this.kick += this.kickV * dt;
    const dy = Math.atan2(Math.sin(p.targetFacing - p.facing), Math.cos(p.targetFacing - p.facing));
    this.swayX += (clamp(dy * 0.25, -0.06, 0.06) - this.swayX) * Math.min(1, dt * 7);
    this.swayY += ((p.speed > 0.2 ? Math.sin(performance.now() / 150) * 0.012 : Math.sin(performance.now() / 900) * 0.004) - this.swayY) * Math.min(1, dt * 8);
    this.dip += ((this.print && this.print.phase !== 'eject' ? 1 : 0) - this.dip) * Math.min(1, dt * 7);
    const st = this.stage!, k = 1 - Math.pow(1 - this.rise, 3), b = st.body;
    b.position.set(HOLD.x - this.swayX, HOLD.y + this.swayY - (1 - k) * 0.5 - this.dip * 0.13 + this.kick * 0.18, HOLD.z + this.kick * -0.25);
    b.rotation.set(0.1 + this.kick * 0.9 + (1 - k) * 0.6, Math.PI + this.swayX * 1.4, this.swayX * 0.8);
    st.glow.intensity *= Math.exp(-dt * 11);
    const fear = clamp((p.body.panic ?? 0) / 100, 0, 1);
    for (const { a, s } of st.arms) {
      _t.set(b.position.x + s * 0.178, b.position.y - 0.045, b.position.z + 0.03);
      _e.set(s * 0.46, -0.86, -0.62);
      _d.subVectors(_t, _e).normalize();
      a.root.position.copy(_t).addScaledVector(_d, -FOREARM * ARM);
      a.root.quaternion.setFromUnitVectors(_up, _d).multiply(_q.setFromAxisAngle(_up, -1.35 * s));
      a.tremor = fear * 0.6; a.update(dt);
    }
    this.print?.update(dt);
    this.lookT -= dt;
    if (this.lookT <= 0) { this.lookT = 0.12; this.target = this.rise > 0.9 && !this.print ? aim(p, eyeCamera()) : null; }
    this.paint(dt);
  }

  // ================================================================== the finder's marks (its own pixels, no text)
  private paint(dt: number) {
    const cv = (this.hud ??= (() => { const c = document.createElement('canvas'); c.className = 'finder-marks'; c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:4;pointer-events:none;image-rendering:pixelated'; document.body.append(c); return c; })());
    cv.style.display = 'block';
    const S = 3, W = Math.ceil(window.innerWidth / S), H = Math.ceil(window.innerHeight / S);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const c = cv.getContext('2d')!; c.clearRect(0, 0, W, H);
    const a = this.rise * this.rise;
    if (a < 0.2) return;
    const fh = (H * FRAME_H) / 2, fw = Math.min(W * 0.49, (fh * 4) / 3), cx = W / 2, cy = H / 2;
    const corner = (x: number, y: number, sx: number, sy: number, n: number, col: string) => {
      x = Math.round(x); y = Math.round(y);
      const r = (rx: number, ry: number, w: number, h: number, f: string) => { c.fillStyle = f; c.fillRect(sx > 0 ? rx : rx - w + 1, sy > 0 ? ry : ry - h + 1, w, h); };
      r(x - sx, y - sy, n + 2, 4, 'rgba(10,9,7,.8)'); r(x - sx, y - sy, 4, n + 2, 'rgba(10,9,7,.8)');
      r(x, y, n, 2, col); r(x, y, 2, n, col);
    };
    c.globalAlpha = a * 0.85;
    for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) corner(cx - fw * sx, cy - fh * sy, sx, sy, 11, '#f3eedf');
    // the marks that close on what the shutter would take: green when it makes a photograph, amber when it is after you
    const t = this.target, q = this.brk, on = !!t && t.fresh, ez = Math.min(1, dt * 11);
    let gx = cx, gy = cy, gw = 9, gh = 9;
    if (t) { const [x0, y0, x1, y1] = t.box; gx = ((x0 + x1) / 2 + 1) * cx; gy = (1 - (y0 + y1) / 2) * cy; gw = Math.max(7, ((x1 - x0) / 2) * cx + 3); gh = Math.max(7, ((y1 - y0) / 2) * cy + 3); gx = clamp(gx, cx - fw + gw * 0.4, cx + fw - gw * 0.4); gw = Math.min(gw, fw * 0.94); gh = Math.min(gh, fh * 0.94); gy = clamp(gy, cy - fh + gh, cy + fh - gh); }
    if (!q.k) Object.assign(q, { x: cx, y: cy, w: 14, h: 14 });
    q.x += (gx - q.x) * ez; q.y += (gy - q.y) * ez; q.w += (gw - q.w) * ez; q.h += (gh - q.h) * ez; q.k += ((on ? 1 : 0.45) - q.k) * ez;
    const col = on ? (t!.risky ? '#ffc23c' : '#8dff7a') : '#d8d0bc', puls = on ? Math.sin(performance.now() / (t!.risky ? 90 : 220)) * 1.2 : 0;
    if (this.print) return;
    c.globalAlpha = a * q.k;
    for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) corner(q.x - (q.w + puls) * sx, q.y - (q.h + puls) * sy, sx, sy, on ? 4 + t!.grade * 2 : 4, col);
    c.globalAlpha = 1;
  }
}
