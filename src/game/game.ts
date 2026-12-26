import * as THREE from 'three';
import { DIVE } from './diveHook';
import { PixelRenderer, Grade, DEFAULT_GRADE } from '../gfx/renderer';
import { U } from '../gfx/materials';
import { atlas } from '../gfx/atlas';
import { Input } from '../core/input';
import { bus } from '../core/events';
import { clamp, damp, lerp, wrapAngle } from '../core/math';
import { Zone, Portal } from '../world/zone';
import { ZoneRenderer } from '../world/zoneRenderer';
import { LightGrid } from '../world/lighting';
import { Visibility } from '../world/visibility';
import { generateZone, zoneSpec } from '../world/worldGraph';
import { moveCircle } from '../world/collision';
import { floorDef } from '../world/defs';
import { Player } from '../entities/player';
import { motionOf } from '../entities/motion';
import { FEEL } from '../entities/feel';
import { Clock } from './clock';
import { setGame } from './G';
import { gatePortal } from './gate';
import { itemDef } from '../items/item';
import { CameraController } from './camera';
import { SceneFx } from '../gfx/scenefx';
import { gfxSettings } from '../ui/menus/common';
import { timeScale } from '../gfx/juice';
import { updateStepFx } from '../gfx/stepFx';
import { camSimScale } from './camDirector';
import { fpsCap } from '../gfx/frameCap';
import { setPadAim, setPadMenuCheck } from '../core/gamepad';
import { limbDoes } from '../survival/limbDo';

export interface GameSystem {
  name: string;
  /** dt real seconds, dh in-game hours */
  update(dt: number, dh: number): void;
  onZoneChange?(z: Zone): void;
}

export interface ZoneView { zone: Zone; zr: ZoneRenderer; lg: LightGrid; vis: Visibility; }

export const GRADES: Record<string, Partial<Grade>> = {
  hotel: { lift: [0.0, 0.0, 0.0], gain: [1.04, 1.0, 0.95], sat: 1.12, tint: [1.02, 1.0, 0.96], vignette: 0.26 },
  lobby: { lift: [0.02, 0.018, 0.0], gain: [1.02, 1.0, 0.86], gamma: 1.0, sat: 0.92, tint: [1, 0.99, 0.9], vignette: 0.42 },
  office: { lift: [0.0, 0.01, 0.02], gain: [0.95, 1.0, 1.02], sat: 0.8, vignette: 0.45 },
  pool: { lift: [0.0, 0.008, 0.014], gain: [0.98, 1.04, 1.07], sat: 1.02, tint: [0.97, 1.01, 1.03], vignette: 0.32 },
  deepend: { lift: [0.0, 0.006, 0.012], gain: [0.99, 1.03, 1.06], sat: 1.08, tint: [0.98, 1.01, 1.02], vignette: 0.3 },
  deep: { lift: [0.0, 0.03, 0.04], gain: [0.86, 1.05, 1.09], sat: 1.06, tint: [0.88, 1.02, 1.05], vignette: 0.34 },
  mall: { lift: [0.03, 0.02, 0.03], gain: [1.03, 0.98, 1.0], sat: 0.85, tint: [1.02, 0.98, 1.0], vignette: 0.4 },
  market: { lift: [0.01, 0.02, 0.02], gain: [0.98, 1.02, 1.0], sat: 0.8, vignette: 0.45 },
  parking: { lift: [0.03, 0.015, 0.0], gain: [1.08, 0.9, 0.7], sat: 0.9, vignette: 0.55 },
  suburbs: { lift: [0.03, 0.03, 0.05], gain: [1.0, 1.0, 1.05], sat: 1.05, vignette: 0.3 },
  fields: { lift: [0.05, 0.05, 0.08], gain: [1.0, 1.02, 1.04], sat: 1.1, vignette: 0.25 },
  school: { lift: [0.01, 0.01, 0.0], gain: [1.0, 0.98, 0.92], sat: 0.85, vignette: 0.45 },
  hospital: { lift: [0.0, 0.02, 0.02], gain: [0.92, 1.02, 0.98], sat: 0.7, vignette: 0.5 },
  tunnels: { lift: [0.0, 0.0, 0.01], gain: [0.9, 0.92, 0.95], sat: 0.6, vignette: 0.6 },
  lab: { lift: [0.0, 0.01, 0.03], gain: [0.95, 1.0, 1.06], sat: 0.7, vignette: 0.4 },
  server: { lift: [0.0, 0.01, 0.04], gain: [0.85, 0.95, 1.1], sat: 0.85, vignette: 0.55 },
  stairwell: { lift: [0.01, 0.01, 0.01], gain: [0.95, 0.95, 0.95], sat: 0.6, vignette: 0.6 },
  corrupt: { lift: [0.04, 0.0, 0.05], gain: [1.1, 0.9, 1.15], sat: 1.2, vignette: 0.5 },
  exit: { lift: [0.1, 0.1, 0.1], gain: [1.1, 1.1, 1.1], sat: 0.5, vignette: 0.2 },
  void: { lift: [0, 0, 0], gain: [0.8, 0.8, 0.9], sat: 0.4, vignette: 0.7 },
  house: { lift: [0.03, 0.02, 0.01], gain: [1.05, 1.0, 0.9], sat: 0.95, tint: [1.02, 1.0, 0.94], vignette: 0.45 },
  // round 37, Kisaragi: ōmagatoki. Warm amber in the lit, lilac in the shade, the reds kept rich; never murky
  kisaragi: { lift: [0.0, 0.0, 0.01], gain: [1.1, 1.03, 0.96], sat: 1.24, tint: [1.03, 1.0, 0.97], vignette: 0.22 },
};

export class Game {
  pr: PixelRenderer;
  input: Input;
  clock = new Clock();
  zones = new Map<string, Zone>();
  view: ZoneView | null = null;
  players = new Map<string, Player>();
  local!: Player;
  systems: GameSystem[] = [];
  worldSeed = 1337;
  time = 0;
  dt = 0;
  paused = false;
  /** multiplayer role */
  role: 'solo' | 'host' | 'client' = 'solo';
  /** gore: 0 off, 1 normal, 2 heavy (dismemberment, gibs, arterial spray); limbLoss: 1 = survivors can lose limbs */
  sandbox = { dayLength: 60, creatures: 1, loot: 1, startHour: 8.5, collapseSpeed: 1, waterShutoffDays: 14, powerShutoffDays: 10, gore: 2, limbLoss: 1,
    /** the band's detonation (src/game/debt/band.ts): 0 maims, 1 kills */
    bandLethal: 0,
    /** co-op: survivors' blows hurt each other (src/game/combat.ts) */
    friendlyFire: 0 };
  // lights
  ambient = new THREE.AmbientLight(0xffffff, 1);
  hemi = new THREE.HemisphereLight(0xbfd8ff, 0x405030, 0);
  sun = new THREE.DirectionalLight(0xfff2d8, 0);
  flashlights: THREE.SpotLight[] = [];
  points: THREE.PointLight[] = [];
  /** requests for point lights this frame (fires, flares, lamps) */
  private pointReq: { x: number; y: number; z: number; color: number; intensity: number; dist: number }[] = [];
  /** last frame's dynamic lights big enough to matter for gameplay light checks (fires, lanterns, muzzle flashes) */
  private pointPrev: { x: number; z: number; intensity: number; dist: number }[] = [];
  camZoom = 3;
  /** kept for older callers (the intro resets it); the camera controller does the look-ahead now */
  camLead = new THREE.Vector3();
  /** camera controller: follow, orbit, pitch, shake / punch / kick, peek, photo mode (src/game/camera.ts) */
  camera: CameraController;
  /** realism glue: wet map, contact shadows, rain (src/gfx/scenefx.ts) */
  sceneFx: SceneFx;
  private tmpPlayerPos = new THREE.Vector3();
  // ui / services attached later
  ui: any = null;
  audio: any = null;
  net: any = null;
  creatures: any = null;
  items: any = null;
  missions: any = null;
  combat: any = null;
  picking: any = null;
  interact: any = null;
  survival: any = null;
  /** blood, gibs and dismemberment (src/gore) */
  gore: any = null;
  /** furniture damage, breaking, debris, push / drag, wall holes (src/world/destruction.ts) */
  destruct: any = null;
  /** Staff Sergeant Voss, the hologram handler (src/game/handler.ts) */
  handler: any = null;
  /** the crew's debt ledger, hoppers, transport (src/game/debt) */
  debt: any = null;
  /** BAILIFF band rules: escape detection, shocks, removal, detonation (src/game/debt/band.ts) */
  band: any = null;
  /** BAILIFF band hologram HUD: boot(), ping(kind, value), expand(), collapse(), say(), toast() (src/ui/holo) */
  holo: any = null;
  /** the iron-cube backpack: toggle(), focus(c), quickDraw(), open (src/ui/inventory.ts) */
  pack: any = null;
  /** hands-on crafting: inspect(it, c), workObject(o), bench(o), busy() (src/craft) */
  craft: any = null;
  /** build mode, welding, settlements, farming (src/build) */
  build: any = null;
  /** cooking at stoves and fires, butchering corpses (src/cook) */
  cook: any = null;
  /** physical interaction: right-click primary verbs, grab / push / pull / carry, tool clicks (src/interact/grab.ts) */
  grab: any = null;
  /** body HUD: IV blood bag, lung pump, acid-jar stomach, first-person eating (src/ui/body) */
  hudBody: any = null;
  /** cyberware: installed parts, effects, field surgery (src/survival/cyber.ts) */
  cyber: any = null;
  /** retired (round 14): the wrist watch is gone. Quests: the J broadcast (src/ui/broadcast); scanning: the suit
   *  scanner (src/scan); the light: the suit lamp (src/game/suitLamp.ts); research: the lab between runs. Kept null for older callers. */
  watch: any = null;
  /** emotes, whistling, shouting, the 8-bit voice and floating speech (src/social) */
  social: any = null;
  /** shared floors: holes, falling, generated floors, other players' floors, dimensions (src/social/floors.ts) */
  floors: any = null;
  /** the four survivor tribes: standing, tabs, camps, raids, recruits (src/tribes) */
  tribes: any = null;
  /** brain-swap domination: knock-downs, the operation, thralls and their stations (src/dominion) */
  dominion: any = null;
  /** scanning for DATA: research for first scans, the knowledge entries (src/scan) */
  scan: any = null;
  /** the Remittance Presses (src/game/debt/hopper.ts): pull(p, press | uid) throws a lever */
  press: any = null;
  collapse = 0;
  /** title-screen mode: replaces player control with a scripted wanderer */
  attract: ((dt: number) => void) | null = null;
  /** save slot of this world (set on first save / load) */
  saveId: string | null = null;
  playMinutes = 0;
  sessionStart = performance.now();
  fade = 0; fadeTarget = 0; fadeCb: (() => void) | null = null;
  transitioning = false;

  constructor(canvas: HTMLCanvasElement) {
    setGame(this);
    this.pr = new PixelRenderer(canvas);
    this.input = new Input(canvas);
    // the backpack and the item panel read the pad themselves (a cursor on the stick)
    setPadMenuCheck(() => !!(this.ui as { inventory?: { open?: boolean } } | undefined)?.inventory?.open || !!document.querySelector('.ipnl'));
    // the controller's right stick aims three metres out from the unit, in the camera's frame
    setPadAim((rx, ry) => {
      const p = this.local; if (!p) return null;
      const yaw = this.pr.yaw;
      return { x: p.x + (-Math.sin(yaw) * ry + Math.cos(yaw) * rx) * 3, z: p.z + (-Math.cos(yaw) * ry - Math.sin(yaw) * rx) * 3 };
    });
    atlas().flush();
    const s = this.pr.scene;
    s.add(this.ambient); s.add(this.hemi); s.add(this.sun); s.add(this.sun.target);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera as THREE.OrthographicCamera;
    sc.left = -28; sc.right = 28; sc.top = 28; sc.bottom = -28; sc.near = 1; sc.far = 120;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.02;
    for (let i = 0; i < 4; i++) {
      const f = new THREE.SpotLight(0xfff1d6, 0, 18, 0.48, 0.55, 1.3);
      f.castShadow = i === 0;
      if (i === 0) { f.shadow.mapSize.set(1024, 1024); f.shadow.camera.near = 0.15; f.shadow.bias = -0.0006; f.shadow.normalBias = 0.02; }
      s.add(f); s.add(f.target);
      this.flashlights.push(f);
    }
    for (let i = 0; i < 8; i++) {
      const p = new THREE.PointLight(0xff8a3a, 0, 8, 1.6);
      s.add(p); this.points.push(p);
    }
    this.pr.setZoomLevel(this.camZoom);
    this.pr.spot = this.flashlights[0]; this.pr.sun = this.sun;
    this.camera = new CameraController(this);
    this.sceneFx = new SceneFx(this);
    // stored picture settings (pixel size, quality preset, film grain, camera comfort)
    try {
      const gs = gfxSettings();
      if (gs.pixelHeight && gs.pixelHeight !== this.pr.targetLowH) { this.pr.targetLowH = gs.pixelHeight; this.pr.resize(); }
      this.pr.applySettings(gs as any);
      this.camera.applySettings(gs as any);
    } catch (e) { console.warn('gfx settings', e); }
  }

  addSystem(s: GameSystem) { this.systems.push(s); return s; }

  // ---------------- zones ----------------
  getZone(key: string): Zone {
    let z = this.zones.get(key);
    if (!z) {
      z = generateZone(key, this.worldSeed);
      this.zones.set(key, z);
      bus.emit('zoneGenerated', z);
    }
    return z;
  }

  get zone(): Zone { return this.view!.zone; }

  setView(z: Zone) {
    if (this.view?.zone === z) return;
    if (this.view) { this.pr.scene.remove(this.view.zr.root); this.view.zr.dispose(); }
    const zr = new ZoneRenderer(z);
    this.pr.scene.add(zr.root);
    this.view = { zone: z, zr, lg: new LightGrid(z), vis: new Visibility(z) };
    this.applyZoneEnv(z, true);
    for (const s of this.systems) s.onZoneChange?.(z);
    bus.emit('zoneView', z);
  }

  applyZoneEnv(z: Zone, instant = false) {
    const e = z.env;
    this.ambient.color.set(e.ambient);
    this.ambient.intensity = e.ambientI * Math.PI;
    U.uFogColor.value.set(e.fog);
    U.uFogNear.value = e.fogNear; U.uFogFar.value = e.fogFar;
    U.uVoidColor.value.set(e.void);
    this.pr.scene.background = new THREE.Color(e.void);
    const g = { ...DEFAULT_GRADE, ...(GRADES[e.grade] || {}) } as Grade;
    this.pr.gradeTarget = JSON.parse(JSON.stringify(g));
    if (instant) this.pr.grade = JSON.parse(JSON.stringify(g));
    this.pr.setZoneFx(e.grade, instant);
    this.sun.intensity = e.sky ? e.sunI : 0;
    this.sun.color.set(e.sun);
    this.hemi.intensity = e.sky ? 0.9 : 0;
    // outdoors: the land around you is known and memory reads brighter
    U.uRememberAmt.value = e.sky ? 0.72 : 0.42;
    if (this.view?.zone === z) this.view.vis.autoExplore = e.sky ? 22 : 0;
    this.hemi.color.set(e.skyColor);
  }

  /** closest tile to (tx,ty) a player can stand on (generator mistakes never strand anyone) */
  nearestWalkable(z: Zone, tx: number, ty: number): [number, number] {
    const ok = (x: number, y: number) => z.inb(x, y) && z.floor[z.idx(x, y)] !== 0 && z.solid[z.idx(x, y)] !== 1;
    if (ok(tx, ty)) return [tx, ty];
    for (let r = 1; r < 40; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      if (ok(tx + dx, ty + dy)) return [tx + dx, ty + dy];
    }
    return [tx, ty];
  }

  /** Move a player to a zone/tile (handles view swap for the local player) */
  placePlayer(p: Player, zoneKey: string, tx: number, ty: number, facing?: number) {
    const z = this.getZone(zoneKey);
    p.zoneKey = zoneKey;
    p.x = tx + 0.5; p.z = ty + 0.5;
    p.y = z.heightAt(tx, ty);
    // (round 30: a teleport, not a step off a ledge: no landing crumple, which would also drop the queued work)
    p.motion?.placed();
    if (facing !== undefined) { p.facing = p.targetFacing = facing; }
    if (p === this.local) {
      this.setView(z);
      this.pr.target.set(p.x, 0, p.z);
      bus.emit('enterZone', z, p);
    }
  }

  addPlayer(p: Player) {
    this.players.set(p.id, p);
    this.pr.scene.add(p.rig.root);
    p.footstepCb = (pl) => bus.emit('footstep', pl);
  }
  removePlayer(id: string) {
    const p = this.players.get(id);
    if (!p) return;
    this.pr.scene.remove(p.rig.root);
    p.rig.dispose();
    this.players.delete(id);
  }

  /** request a dynamic point light for this frame */
  pointLight(x: number, y: number, z: number, color: number, intensity: number, dist = 7) {
    this.pointReq.push({ x, y, z, color, intensity, dist });
  }

  /** fade to black, run cb, fade back */
  fadeThen(cb: () => void) { this.fadeTarget = 1; this.fadeCb = cb; }

  // ---------------- main loop ----------------
  start() {
    let last = performance.now();
    // the frame cap (Settings > Display, src/ui/menus/display.ts): a frame is skipped until its slot comes round
    const frame = () => {
      const now = performance.now();
      const cap = fpsCap();
      if (cap > 0 && now - last < 1000 / cap - 1.5) { requestAnimationFrame(frame); return; }
      const dt = Math.min(0.05, (now - last) / 1000) * timeScale();
      last = now;
      try { this.step(dt); } catch (e) { console.error(e); }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  /** rolling per-section timings in ms (debug overlay / perf probes) */
  perf: Record<string, number> = {};
  /** this frame's simulation dt (dt slowed by a camera beat, src/game/camDirector.ts) */
  dtSim = 0;
  private perfMark(k: string, t0: number) { const v = performance.now() - t0; this.perf[k] = (this.perf[k] ?? v) * 0.9 + v * 0.1; }

  step(dt: number) {
    this.dt = dt;
    const tStart = performance.now();
    this.input.beginFrame();
    this.time += dt;
    U.uTime.value = this.time;
    const sim = !this.paused;
    // round 31: a camera beat (the first sighting) slows the world, never the camera, the film or the UI
    const sdt = dt * camSimScale();
    this.dtSim = sdt;
    let dh = 0;
    if (sim) dh = this.clock.advance(sdt);
    // fade transitions
    if (this.fadeTarget > 0 || this.fade > 0) {
      this.fade = damp(this.fade, this.fadeTarget, 9, dt);
      if (this.fadeTarget === 1 && this.fade > 0.97) {
        const cb = this.fadeCb; this.fadeCb = null; this.fadeTarget = 0; this.fade = 1;
        cb?.();
      }
      if (this.fadeTarget === 0 && this.fade < 0.01) this.fade = 0;
    }
    let t0 = performance.now();
    if (this.attract) this.attract(dt);
    else if (sim && this.local) this.controlLocal(sdt);
    this.perfMark('control', t0);
    if (sim) for (const s of this.systems) {
      t0 = performance.now();
      try { s.update(sdt, dh); } catch (e) { console.error('system', s.name, e); }
      this.perfMark('sys:' + s.name, t0);
    }
    t0 = performance.now();
    this.updateWorldView(dt);
    this.perfMark('view', t0);
    t0 = performance.now();
    this.ui?.update?.(dt);
    this.perfMark('ui', t0);
    this.pr.fx.blink = Math.max(this.pr.fx.blink, this.fade);
    t0 = performance.now();
    this.pr.render(dt);
    this.perfMark('render', t0);
    this.perfMark('frame', tStart);
    this.input.endFrame();
  }

  // ---------------- local player control ----------------
  controlLocal(dt: number) {
    const p = this.local;
    const z = this.zone;
    const inp = this.input;
    p.actions.update(dt);
    // camera: quarter turns, zoom / Alt+wheel pitch, PageUp/PageDown, free orbit, P photo mode
    this.camera.handleInput(inp);
    if (p.body.dead) { p.speed = 0; return; }
    const mods = p.body.mods(p.heavyLoad());
    const cur = p.actions.current;
    const locked = (cur && cur.started && cur.locks) || p.body.downed || this.transitioning || p.sleeping || p.carriedBy || p.inVehicle;
    // the body in motion (src/entities/motion.ts): C crouch (sprinting: slide), Ctrl crawl, Space vault / hop;
    // sliding / vaulting / stumbling / on the floor steer nothing
    const M = motionOf(p);
    M.input(p, inp, !!locked || !!this.ui?.blocksMovement?.());
    const mlock = M.locked;
    // camera-relative movement (keys, or the analog on-screen stick)
    let ix = 0, iy = 0, mag = 0, analog = false;
    if (!locked && !mlock && !this.ui?.blocksMovement?.()) {
      const mv = inp.moveAxis();
      ix = mv.x; iy = mv.y; mag = mv.mag; analog = mv.analog;
    }
    // the instant camera is up (src/photo/finder.ts): the steps follow the eyes, and no running with it
    const vf = this.camera.finder.up ? this.camera.finder : null;
    const yaw = vf ? Math.atan2(-Math.cos(vf.yaw), -Math.sin(vf.yaw)) : this.pr.yaw;
    const fwdX = -Math.sin(yaw), fwdZ = -Math.cos(yaw);
    const rtX = Math.cos(yaw), rtZ = -Math.sin(yaw);
    let mx = fwdX * iy + rtX * ix, mz = fwdZ * iy + rtZ * ix;
    const ml = Math.hypot(mx, mz);
    if (ml > 0) { mx /= ml; mz /= ml; }
    const moving = ml > 0;
    if (moving && cur && !cur.canMove) p.actions.clear();
    const f = z.floorAt(p.tileX(), p.tileY());
    const deep = f?.water === 'deep';
    // no legs to stand on (limb loss, src/survival/limbs.ts), legs too hurt to carry it, or chose to go flat: crawl
    p.stance = p.body.downed || mods.crawl ? 'crawl' : deep ? 'swim' : M.crawling(p, mods.limp) ? 'crawl' : p.sneaking || M.low ? 'sneak' : 'stand';
    // run: Shift, the touch run latch, or the stick pushed to its rim; a latched run also speeds up tap-to-walk
    const autoWalk = !!(cur && cur.started && cur.name === 'Walk');
    const wantRun = inp.down('run') || inp.runLatch || (analog && mag >= 0.92);
    p.running = (moving || (autoWalk && inp.runLatch)) && wantRun && mods.canRun && p.stance === 'stand' && !p.aiming && !vf && M.canRun(p);
    let speed = p.running ? FEEL.move.run : p.stance === 'sneak' ? FEEL.move.sneak : p.stance === 'swim' ? FEEL.move.swim * (p.body.perks.has('swimmer') ? 1.5 : 1) * (DIVE.swimMul?.(p) ?? 1) : p.stance === 'crawl' ? M.crawlSpeed(p, mods.limp) : FEEL.move.walk;
    speed *= mods.move * (f?.slow ?? 1) * (p.packSlow?.() ?? 1) * M.speedMul(p);
    // a small stick deflection creeps
    if (analog && !p.running) speed *= 0.4 + 0.6 * clamp((mag - 0.15) / 0.65, 0, 1);
    if (p.aiming || vf) speed *= 0.55;
    const tvx = mx * speed, tvz = mz * speed;
    // momentum, turning arcs, trips, slams, knockback (src/entities/motion.ts)
    M.integrate(z, p, tvx, tvz, dt);
    const swimY = DIVE.swimY?.(p, z, deep, dt) ?? null;
    p.y = swimY ?? damp(p.y, z.heightAt(p.tileX(), p.tileY()) + (deep ? -0.9 : 0), 12, dt);
    // aim (right mouse held, or the on-screen attack button)
    const over = inp.pointerOverUI;
    const ta = inp.touchAim;
    p.aiming = !locked && ((!over && inp.mouseDown[2] && inp.heldFor(2) > 140 && !this.grab?.ownsRmb?.()) || !!ta);
    if (ta) { p.aimX = ta.x; p.aimZ = ta.z; }
    else {
      const wp = this.pr.screenToWorld(inp.mouseX, inp.mouseY, 0.9);
      if (wp) { p.aimX = wp.x; p.aimZ = wp.z; }
    }
    if (vf) p.aiming = false;
    if (mlock) p.targetFacing = M.dir;
    else if (vf) p.targetFacing = vf.yaw;
    else if (p.aiming) p.targetFacing = Math.atan2(p.aimZ - p.z, p.aimX - p.x);
    else if (moving) p.targetFacing = M.faceDir(p, mx, mz);
    else if (cur?.face && cur.started) p.targetFacing = Math.atan2(cur.face.z - p.z, cur.face.x - p.x);
    p.turn(dt, p.aiming || vf ? 22 : M.turnRate(p));
    // flashlight
    if (!locked && inp.hit('flashlight')) this.toggleFlashlight(p); // round 14: a light held in hand, else the suit lamp
    // exertion for body sim
    if (p.running) p.exertionTimer = 1;
    p.exertionTimer = Math.max(0, p.exertionTimer - dt * 0.5);
    // portals
    this.checkPortals(p);
  }

  /** quarter-turn the camera: +1 turns the view clockwise (Z), -1 counter-clockwise (X) */
  rotateCamera(dir: number) { this.camera.rotate(dir); }
  /** step through the zoom levels: +1 closer, -1 further */
  zoomCamera(steps: number) {
    this.camZoom = clamp(this.camZoom + steps, 0, PixelRenderer.ZOOMS.length - 1);
    this.pr.setZoomLevel(this.camZoom);
  }

  toggleFlashlight(p: Player) {
    // the local unit: a light held in hand, else the lamp on its helmet (src/game/suitLamp.ts)
    const lamp = (this as any).suitLamp;
    if (p === this.local && lamp?.toggle) { lamp.toggle(); return; }
    let light = p.lightItem;
    if (!light) {
      light = p.findItem((it, d) => !!d.light && (it.uses ?? 1) > 0) || null;
      if (light) { if (!p.handR || p.handR === light) p.equip(light, 'R'); else p.equip(light, 'L'); }
    }
    if (!light) { bus.emit('think', p, "I don't have a light."); return; }
    p.flashlightOn = !p.flashlightOn;
    bus.emit('sound', 'click', p.x, p.z, 0.4);
  }

  checkPortals(p: Player) {
    if (this.transitioning || p.inVehicle) return; // cars handle portals and loops for everyone inside
    const z = this.zone;
    const tx = p.tileX(), ty = p.tileY();
    for (const portal of z.portals) {
      if (portal.x !== tx || portal.y !== ty) continue;
      if (portal.kind === 'loop') {
        // seamless shift: move the player (and camera) by the loop offset
        const dx = portal.loopDx ?? 0, dy = portal.loopDy ?? 0;
        p.x += dx; p.z += dy;
        this.pr.target.x += dx; this.pr.target.z += dy;
        bus.emit('loop', p, portal);
        return;
      }
      if (portal.kind === 'door' || portal.kind === 'elevator' || portal.kind === 'manhole' || portal.kind === 'ladder' || portal.kind === 'vent') continue; // these need interaction
      this.usePortal(p, portal);
      return;
    }
  }

  /** go through a portal: lock check, special destinations, anchor resolution */
  usePortal(p: Player, portal: Portal) {
    if (portal.to === '__ending__') {
      if (portal.locked && this.missions && !this.missions.isUnlocked?.(portal.locked, p)) { bus.emit('think', p, this.missions.lockText?.(portal.locked) || "It won't open."); return; }
      this.missions?.ending?.(p);
      return;
    }
    // holes: the fall (src/social/floors.ts)
    if (portal.kind === 'hole' && this.floors?.jumpPortal?.(p, portal)) return;
    // round 34: the gate room's portal cable (src/game/gate.ts): the first portal of a run opens on the tuned level
    if (p === this.local && (!this.net || this.net.isHost) && portal.kind !== 'hole') {
      const to = gatePortal(portal.to);
      if (to) { const z = this.getZone(to); const sp = (z.meta.spawn as [number, number]) || [10, 10]; this.travel(p, to, sp[0], sp[1]); return; }
    }
    this.travel(p, portal.to, portal.tx, portal.ty, portal.face, portal.locked, portal.anchor ?? portal.id);
  }

  travel(p: Player, zoneKey: string, tx: number, ty: number, face?: number, lockReq?: string, anchor?: string) {
    if (lockReq && this.missions && !this.missions.isUnlocked?.(lockReq, p)) {
      bus.emit('think', p, this.missions.lockText?.(lockReq) || "It won't budge.");
      return;
    }
    this.transitioning = true;
    p.actions.clear();
    bus.emit('travelStart', p, zoneKey);
    this.fadeThen(() => {
      const z = this.getZone(zoneKey);
      const a = anchor ? (z.meta.anchors?.[anchor] as number[] | undefined) : undefined;
      if (a) { tx = a[0]; ty = a[1]; if (a[2] !== undefined) face = a[2]; }
      [tx, ty] = this.nearestWalkable(z, tx, ty);
      this.placePlayer(p, zoneKey, tx, ty, face);
      p.vx = p.vz = 0;
      this.transitioning = false;
      bus.emit('travelEnd', p, zoneKey);
      this.net?.onLocalTravel?.(zoneKey);
    });
  }

  // ---------------- per-frame world view ----------------
  updateWorldView(dt: number) {
    const v = this.view;
    if (!v || !this.local) return;
    const p = this.local;
    // camera: follow + look-ahead + aim peek, orbit, shake, punches, photo mode
    this.camera.update(dt);
    updateStepFx(this.dtSim);
    this.pr.updatePlayerView(this.tmpPlayerPos.set(p.x, p.y, p.z));
    this.sceneFx.update(dt);
    const viewR = (this.pr.lowW * this.pr.pxSize) * 0.75 + 4;
    let t0 = performance.now();
    v.lg.update(dt, p.x, p.z, this.time);
    // first-person close-ups take the light where the survivor stands (a lit torch helps)
    const here = v.lg.lightAt(p.x, p.z) * 0.85 + (p.flashlightOn ? 0.35 : 0);
    // (a crafting table and the blueprint tray bring their own lamps: src/craft/tables, src/build/bp/tray.ts)
    this.pr.overlayLight = this.pr.overlayLit ? 1 : damp(this.pr.overlayLight, clamp(0.3 + here, 0.3, 1.1), 4, dt);
    this.perfMark('lights', t0);
    // vision cone narrows with panic & tiredness
    const m = p.body.mods(0);
    v.vis.coneHalf = THREE.MathUtils.degToRad(82 - m.panic * 20 - m.tired * 10 + (p.body.has('eagle_eyed') ? 12 : 0) - (p.body.has('short_sighted') ? 6 : 0));
    v.vis.range = 34 * (p.body.has('short_sighted') ? 0.75 : 1);
    v.vis.extra = [];
    for (const o of this.players.values()) if (o !== p && o.zoneKey === p.zoneKey && !o.body.dead) v.vis.extra.push({ x: o.x, z: o.z, facing: o.facing });
    t0 = performance.now();
    v.vis.update(dt, p.x, p.z, p.facing, this.clock.hours);
    this.perfMark('vis', t0);
    t0 = performance.now();
    v.zr.update(this.pr.target.x, this.pr.target.z, viewR, dt);
    this.perfMark('chunks', t0);
    // sun follows player for shadows
    if (v.zone.env.sky) {
      const dayF = this.clock.dayFrac;
      const ang = (dayF - 0.25) * Math.PI * 2;
      const sx = Math.cos(ang) * 30, sy = Math.max(8, Math.sin(ang) * 40 + 12), sz = 18;
      this.sun.position.set(p.x + sx, sy, p.z + sz);
      this.sun.target.position.set(p.x, 0, p.z);
      this.sun.target.updateMatrixWorld();
    }
    this.updateLights(dt);
    // players visuals
    for (const pl of this.players.values()) {
      const same = pl.zoneKey === p.zoneKey;
      pl.rig.root.visible = same && !pl.inVehicle && (pl === p || v.vis.isVisible(Math.floor(pl.x), Math.floor(pl.z)));
      if (same) pl.updateVisual(this.dtSim);
    }
  }

  private updateLights(_dt: number) {
    // flashlights: local first (with shadow), then visible remote players
    const list = [...this.players.values()].filter((pl) => pl.zoneKey === this.local.zoneKey && pl.flashlightOn && pl.lightItem && !pl.body.dead);
    list.sort((a, b) => (a === this.local ? -1 : b === this.local ? 1 : 0));
    for (let i = 0; i < this.flashlights.length; i++) {
      const f = this.flashlights[i];
      const pl = list[i];
      if (!pl) { f.intensity = 0; f.visible = false; continue; }
      f.visible = true;
      const d = itemDef(pl.lightItem!.key);
      const charge = pl.lightItem!.uses ?? 1;
      const flick = charge < 0.15 ? (Math.random() < 0.15 ? 0.2 : 1) : 1;
      const base = (d.light?.intensity ?? 1) * 26 * Math.min(1, 0.35 + charge * 1.3) * flick;
      f.intensity = base;
      // (a lamp for an eye throws the suit's light twice as far: src/survival/limbDo.ts)
      const far = pl.lightItem!.key === 'suit_lamp' && limbDoes(pl, 'lamp_optic');
      if (far) f.intensity *= 1.6;
      f.distance = (d.light?.range ?? 14) * (far ? 2 : 1) + 4;
      f.angle = (d.light?.cone ?? 0.5) + (far ? 0.08 : 0);
      f.color.set(d.light?.color ?? 0xfff1d6);
      const hx = pl.x + Math.cos(pl.facing) * 0.35, hz = pl.z + Math.sin(pl.facing) * 0.35;
      f.position.set(hx, pl.y + 1.25, hz);
      f.target.position.set(pl.x + Math.cos(pl.facing) * 7, pl.y + 0.2, pl.z + Math.sin(pl.facing) * 7);
      f.target.updateMatrixWorld();
    }
    // dynamic point lights, nearest first
    const req = this.pointReq;
    const p = this.local;
    req.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
    for (let i = 0; i < this.points.length; i++) {
      const L = this.points[i], r = req[i];
      if (!r) { L.intensity = 0; continue; }
      L.position.set(r.x, r.y, r.z); L.color.set(r.color); L.intensity = r.intensity * 8; L.distance = r.dist;
    }
    this.pointPrev = req.filter((r) => r.dist >= 4).map((r) => ({ x: r.x, z: r.z, intensity: r.intensity, dist: r.dist }));
    this.pointReq.length = 0;
  }

  /** Light level (0..1+) at a world position from static grid + flashlights (for stealth / creature visibility) */
  lightLevelAt(x: number, z: number): number {
    let l = this.view ? this.view.lg.lightAt(x, z) : 0;
    l += this.zone.env.ambientI * 0.25;
    if (this.zone.env.sky) l += this.sun.intensity * 0.35;
    for (const pl of this.players.values()) {
      if (!pl.flashlightOn || pl.zoneKey !== this.local.zoneKey) continue;
      const dx = x - pl.x, dz = z - pl.z, d = Math.hypot(dx, dz);
      if (d > 16) continue;
      const ang = Math.abs(wrapAngle(Math.atan2(dz, dx) - pl.facing));
      if (ang < 0.55 || d < 1.2) l += 1.2 * (1 - d / 16);
    }
    for (const r of this.pointPrev) {
      const d = Math.hypot(x - r.x, z - r.z);
      if (d < r.dist) l += Math.min(1.2, r.intensity * 0.6) * (1 - d / r.dist);
    }
    return l;
  }

  floorAtPlayer(p: Player) { return this.getZone(p.zoneKey).floorAt(p.tileX(), p.tileY()); }
}

export { floorDef, lerp };
