// THE CAMERA'S DIRECTION (round 31): the iso camera (./camera.ts) still follows, peeks, shakes and punches; this
// layer on top of it frames the play. It never takes the camera away from the controller: every frame it hands
// over a few eased offsets (a bias of the follow point, a zoom factor, a pitch and a yaw nudge, an optional
// override point with its weight) plus a letterbox, a desaturation and a simulation time scale, and the
// controller folds them into its own rig.
//
//   framing   a lead in the direction of travel and a slight pull-out at a sprint; a tightening (and a lean
//             toward it) when an inhabitant spots the unit and comes for it; a low, slow tilt and pull-out on
//             a big inhabitant the first time it comes into view; a gentle push toward a way out (a door to
//             another level, stairs, a lift, a ladder, the slide chute, the hole) while the unit stands at it
//   beats     the first sighting of a species ever (bus 'specimenDiscovered'): a short reveal shot, letterbox
//             bars, a slow push onto it while the world runs at a crawl; any key, click, tap or pad button
//             ends it. Zone entry (bus 'travelEnd'): an establishing drift that starts wide and high over the
//             level and settles on the unit (moving cuts it short). Never under automation or ?quick unless
//             the URL asks (?cambeat), so the harness never waits on a shot.
//   bodies    knocked down: a low angle, a slow orbit, the colour draining; dead: lower, slower, greyer
//   impacts   heavy blows the unit takes or lands get a short zoom punch (through src/gfx/juice.ts, so the
//             motion blur keeps an impact's jolt within its few-pixel cap)
//
// Everything is eased (critically damped, no overshoot) and small: the iso base stays readable. Options ->
// PICTURE -> Camera work picks Off (the plain follow camera), Subtle (default) or Cinematic; motion comfort
// scales it down and drops the orbits.
import { G } from './G';
import { bus } from '../core/events';
import { clamp, clamp01 } from '../core/math';
import { motionOf } from '../entities/motion';
import { fpOwner } from '../fp/fp';
import { punch, shake } from '../gfx/juice';
import { cineRunning } from './cine/engine';
import { isLoading } from '../ui/loading';
import type { Creature } from '../creatures/creature';
import type { Player } from '../entities/player';

export type CamWork = 'off' | 'subtle' | 'cinematic';
const DEG = Math.PI / 180;
/** the follow camera's pitch floor minus the controller's allowance (./camera.ts PITCH_MIN - 6 deg) */
const PITCH_FLOOR = 20 * DEG;

function smoothDamp(cur: number, target: number, vel: { v: number }, time: number, dt: number) {
  const omega = 2 / Math.max(0.0001, time);
  const x = omega * dt;
  const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = cur - target;
  const temp = (vel.v + omega * change) * dt;
  vel.v = (vel.v - omega * temp) * e;
  return target + (change + temp) * e;
}
/** one eased channel */
class Ch {
  v = 0; private vel = { v: 0 };
  to(goal: number, time: number, dt: number) { this.v = smoothDamp(this.v, goal, this.vel, time, dt); return this.v; }
  set(v: number) { this.v = v; this.vel.v = 0; }
}
const sstep = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeIO = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

let allow: boolean | null = null;
/** may the directed shots play (never under automation or ?quick unless the URL says ?cambeat) */
export function camBeatsAllowed(): boolean {
  if (allow !== null) return allow;
  try {
    const q = new URLSearchParams(location.search);
    if (q.has('cambeat')) return (allow = true);
    if (q.has('nocambeat') || q.has('quick') || q.has('nocine')) return (allow = false);
    if ((navigator as unknown as { webdriver?: boolean }).webdriver) return (allow = false);
    return (allow = true);
  } catch { return (allow = false); }
}

/** is p the unit nearest to c (d = their distance) */
function nearestIs(c: Creature, p: Player, d: number): boolean {
  for (const q of G.players.values()) if (q !== p && q.zoneKey === c.zoneKey && !q.body.dead && Math.hypot(q.x - c.x, q.z - c.z) < d) return false;
  return true;
}

/** is a big inhabitant (tall or broad enough to deserve a low, slow look) */
export function isBig(c: Creature): boolean { return (c.height ?? 0) >= 2.2 || (c.radius ?? 0) >= 0.8; }

interface Beat { c: Creature; t: number; dur: number; out: number; key: string }
interface Est { t: number; dur: number; x0: number; z0: number; side: number; fast: number }
interface Reveal { c: Creature; t: number; dur: number }

export class CamDirector {
  level: CamWork = 'subtle';
  comfort = false;
  // ---- what the controller reads each frame
  /** world-space bias of the follow point (m) */
  biasX = 0; biasZ = 0;
  /** zoom factor on the picture's metres per pixel (> 1 pulls out) */
  zoom = 1;
  /** pitch (rad, + steeper) and yaw (rad) nudges */
  pitch = 0; yaw = 0;
  /** an override point and its weight (beats, the establishing drift) */
  ovX = 0; ovZ = 0; ovW = 0;
  /** the frame's desaturation floor and the letterbox (0..1) */
  desat = 0; letterbox = 0;
  /** lift the look point (m): a tall inhabitant's body, not its feet, sits in the middle of the shot */
  liftY = 0;
  private huntLift = 0;
  /** the simulation's time scale (the first-sighting beat slows the world) */
  simScale = 1;
  /** set for one frame: the controller cuts straight to the override (the establishing shot's wide start) */
  snap = false;

  // ---- eased channels
  private cBX = new Ch(); private cBZ = new Ch(); private cZoom = new Ch(); private cPitch = new Ch(); private cYaw = new Ch();
  private cDesat = new Ch(); private cRun = new Ch(); private cHunt = new Ch(); private cPoi = new Ch(); private cDown = new Ch();
  private cSim = new Ch(); private cLeave = new Ch(); private cLift = new Ch();
  private poiX = 0; private poiZ = 0;
  private huntX = 0; private huntZ = 0;
  private spotP = 0;
  private spotted = new Map<string, number>();
  private revealed = new Set<string>();
  private reveal: Reveal | null = null;
  private est: Est | null = null;
  private estWait = -1;
  private beat: Beat | null = null;
  /** round 33: the Manager's eat (src/game/hotelHouse.ts): the knockdown shot, held on the unit as she lifts it to her mouth */
  private dv: { focus: () => { x: number; y: number; z: number }; t: number; dur: number; side: number } | null = null;
  private orbit = 0;
  private deadT = 0;
  private leaving = 0;
  private t = 0;
  private lb: HTMLDivElement | null = null;
  private hudHidden = false;
  private offSkip: (() => void) | null = null;

  constructor() { this.wire(); }

  applySettings(s: { camWork?: string; comfort?: boolean }) {
    if (s.camWork === 'off' || s.camWork === 'subtle' || s.camWork === 'cinematic') this.level = s.camWork;
    if (typeof s.comfort === 'boolean') this.comfort = s.comfort;
  }

  /** framing strength: 0 off, 1 subtle, 1.6 cinematic (motion comfort: under half) */
  amp(): number { const a = this.level === 'off' ? 0 : this.level === 'cinematic' ? 1.6 : 1; return this.comfort ? a * 0.45 : a; }
  get cine() { return this.level === 'cinematic'; }
  /** a directed shot is playing or about to (the first-visit reveal in ./cine/moments.ts waits for it) */
  busy(): boolean { return !!this.beat || !!this.est || this.estWait >= 0; }
  get beatOn() { return !!this.beat; }

  // ================================================================ events
  private wire() {
    const local = () => G.local;
    bus.on('travelStart', (p: Player) => { if (p && p === local()) this.leaving = 1; });
    bus.on('travelEnd', (p: Player) => {
      if (!p || p !== local()) return;
      this.leaving = 0;
      this.endBeat(true);
      this.reveal = null;
      if (this.amp() > 0 && camBeatsAllowed()) this.estWait = 0;
    });
    bus.on('enterZone', () => { this.spotted.clear(); this.reveal = null; this.dv = null; this.cHunt.set(0); this.cPoi.set(0); this.spotP = 0; });
    // a big inhabitant in sight for the first time on this visit: the low, slow look
    bus.on('creatureSeen', (c: Creature) => {
      const p = local();
      if (!p || !c || c.dead || c.tamedBy || !isBig(c) || this.revealed.has(c.id) || this.amp() <= 0) return;
      this.revealed.add(c.id);
      if (this.beat || this.est) return;
      this.reveal = { c, t: 0, dur: this.cine ? 4.8 : 3.8 };
    });
    // the first sighting of a species, ever: the reveal shot (after the sighting has been filed)
    bus.on('specimenDiscovered', (key: string) => { setTimeout(() => this.firstSighting(key), 0); });
    // impacts: a short punch, scaled by the setting (juice keeps the blur within its cap)
    bus.on('playerHit', (p: Player, _part: string, _kind: string, h: { dmg?: number } | undefined) => {
      if (p !== local() || this.amp() <= 0) return;
      const dmg = h?.dmg ?? 0;
      if (dmg >= 18) { punch(Math.min(0.09, 0.045 + dmg / 600) * Math.min(1.3, this.amp()), 0.3); shake(0.3 + Math.min(0.3, dmg / 120), 0.3); }
    });
    bus.on('creatureHurt', (c: Creature, hit: { dmg?: number; crit?: boolean; by?: string } | undefined) => {
      const p = local();
      if (!p || !hit || hit.by !== p.id || this.amp() <= 0) return;
      if ((hit.dmg ?? 0) >= 24 || hit.crit) punch(0.04 * Math.min(1.3, this.amp()), 0.22);
      if (c && (c.radius ?? 0) > 0.6 && (hit.dmg ?? 0) >= 18) shake(0.22, 0.28);
    });
    bus.on('noise', (n: { kind?: string; by?: string; zone?: string } | undefined) => {
      const p = local();
      if (!p || !n || n.by !== p.id || this.amp() <= 0) return;
      if (n.kind === 'slam') punch(0.06 * Math.min(1.3, this.amp()), 0.3);
    });
  }

  // ================================================================ per frame
  update(dt: number, p: Player, o: { scripted: boolean; inVeh: boolean }) {
    this.t += dt;
    const A = this.amp();
    let bx = 0, bz = 0, zoom = 0, pitch = 0, yaw = 0, desat = 0, lb = 0, sim = 1, lift = 0;
    let ovW = 0;
    const closeUp = !!fpOwner();
    const live = A > 0 && !o.scripted && !closeUp && !p.body.dead;
    // ---- lead and the sprint's pull-out
    const sp = Math.hypot(p.vx, p.vz);
    const run = this.cRun.to(live && !o.inVeh && p.running && sp > 2.4 ? 1 : 0, p.running ? 0.7 : 1.1, dt);
    if (live && !o.inVeh && sp > 0.3) {
      const lead = (0.3 + 0.85 * run) * A * clamp01((sp - 0.3) / 2);
      bx += (p.vx / sp) * lead; bz += (p.vz / sp) * lead;
    }
    zoom += 0.055 * run * A;
    // ---- spotted: an inhabitant comes for the unit
    let hunter: Creature | null = null;
    if (live && !o.inVeh) {
      let hd = 1e9;
      for (const c of (G.creatures?.list?.() ?? []) as Creature[]) {
        if (c.dead || c.tamedBy) continue;
        if (c.state !== 'chase' && c.state !== 'attack' && c.state !== 'stalk' && c.state !== 'warn') continue;
        const d = Math.hypot(c.x - p.x, c.z - p.z);
        // a chase names its quarry; a warning or a stalk has none yet: it is on whoever stands nearest
        if (c.targetId !== p.id && (c.targetId || c.state === 'chase' || c.state === 'attack' || !nearestIs(c, p, d))) continue;
        if (d > 20 || (!c.visibleToLocal && d > 5)) continue;
        if (!this.spotted.has(c.id)) { this.spotted.set(c.id, this.t); this.spotP = 1; }
        else this.spotted.set(c.id, Math.max(this.spotted.get(c.id)!, this.t - 25));
        if (d < hd) { hd = d; hunter = c; }
      }
      if (this.spotted.size > 24) for (const [id, at] of this.spotted) if (this.t - at > 40) this.spotted.delete(id);
    }
    const hunt = this.cHunt.to(hunter ? 1 : 0, hunter ? 0.4 : 1.5, dt);
    if (hunter) {
      const dx = hunter.x - p.x, dz = hunter.z - p.z, d = Math.hypot(dx, dz) || 1, k = Math.min(0.32 * d, 2.6) / d;
      this.huntX = dx * k; this.huntZ = dz * k;
    }
    this.spotP = Math.max(0, this.spotP - dt / 1.1);
    const pulse = Math.sin(Math.min(1, (1 - this.spotP) * 1.6) * Math.PI) * (this.spotP > 0 ? 1 : 0);
    bx += this.huntX * hunt * Math.min(1, A); bz += this.huntZ * hunt * Math.min(1, A);
    zoom -= (0.035 * hunt + 0.05 * pulse) * A;
    pitch -= 1.4 * hunt * A;
    // (a tall one: the shot lifts to take in its body)
    if (hunter) this.huntLift = Math.min(1.8, (hunter.height ?? 1) * 0.3);
    lift = Math.max(lift, this.huntLift * hunt * Math.min(1, A));
    // ---- a big inhabitant's first appearance: low and slow
    const rv = this.reveal;
    if (rv) {
      rv.t += dt;
      const c = rv.c;
      if (!live || c.dead || c.zoneKey !== p.zoneKey || rv.t > rv.dur) this.reveal = null;
      else {
        const env = sstep(0, 1.3, rv.t) * (1 - sstep(rv.dur - 1.6, rv.dur, rv.t));
        const dx = c.x - p.x, dz = c.z - p.z, d = Math.hypot(dx, dz) || 1, k = Math.min(0.42 * d, 4) / d;
        bx += dx * k * env; bz += dz * k * env;
        pitch -= 6 * env * A;
        zoom += 0.08 * env * A;
        yaw += 2.6 * env * A * (rv.t / rv.dur - 0.3);
        lift = Math.max(lift, (c.height ?? 2) * 0.38 * env * Math.min(1, A));
      }
    }
    // ---- a way out under the unit's feet: a gentle push toward it
    let poiW = 0;
    if (live && !o.inVeh) {
      const z = G.view?.zone;
      if (z && z.key === p.zoneKey) {
        let best = 3.4;
        for (const pt of z.portals) {
          if (pt.kind === 'loop' || pt.kind === 'walk' || pt.hidden) continue;
          const d = Math.hypot(pt.x + 0.5 - p.x, pt.y + 0.5 - p.z);
          if (d < best) { best = d; this.poiX = pt.x + 0.5; this.poiZ = pt.y + 0.5; }
        }
        for (const s of (z.meta?.slides || []) as { start?: [number, number][] }[]) for (const [sx, sy] of s.start || []) {
          const d = Math.hypot(sx + 0.5 - p.x, sy + 0.5 - p.z);
          if (d < best) { best = d; this.poiX = sx + 0.5; this.poiZ = sy + 0.5; }
        }
        poiW = sstep(3.4, 1.1, best);
      }
    }
    const poi = this.cPoi.to(poiW, 0.9, dt);
    if (poi > 0.001) {
      bx += (this.poiX - p.x) * 0.38 * poi * Math.min(1, A); bz += (this.poiZ - p.z) * 0.38 * poi * Math.min(1, A);
      zoom -= 0.075 * poi * A;
    }
    const leave = this.cLeave.to(this.leaving, 0.35, dt);
    zoom -= 0.08 * leave * A;
    // ---- knocked down, dead (and the Manager's eat: the same low, turning, draining shot, whatever the setting)
    const M = (() => { try { return motionOf(p); } catch { return null; } })();
    const eaten = !!this.dv && this.dv.t < this.dv.dur;
    const down = ((!p.body.dead && (p.body.downed || M?.st === 'fallen' || M?.st === 'getup') && A > 0) || eaten) && !closeUp;
    const dk = this.cDown.to(down ? 1 : 0, down ? 0.5 : 1.3, dt);
    if (down && !this.comfort) this.orbit = Math.min(0.32 * Math.min(1.3, Math.max(A, eaten ? 1 : 0)), this.orbit + dt * (eaten ? 0.09 : 0.13 * A));
    else if (!p.body.dead) this.orbit = Math.max(0, this.orbit - dt * 0.2);
    pitch -= 8 * dk * A;
    zoom -= 0.05 * dk * A;
    desat = Math.max(desat, 0.38 * dk * Math.min(1.4, A));
    if (p.body.dead && A > 0) {
      this.deadT += dt;
      const k = sstep(0, 2.5, this.deadT);
      pitch -= 6 * k * A;
      if (!this.comfort) this.orbit += dt * 0.045 * Math.min(1.3, A);
      desat = Math.max(desat, Math.min(0.9, 0.72 * k * Math.min(1.25, A)));
    } else this.deadT = 0;
    yaw += this.orbit / DEG;
    // ---- the establishing drift on entering a level
    if (this.estWait >= 0) {
      this.estWait += dt;
      const blocked = cineRunning() || !!fpOwner() || G.transitioning || isLoading() || p.body.dead || G.fade > 0.5;
      if (this.estWait > 12 || A <= 0) this.estWait = -1;
      else if (!blocked && this.estWait > 0.05) { this.estWait = -1; this.startEst(p); }
    }
    const es = this.est;
    if (es) {
      // moving (or any order) cuts it short: the settle runs three times faster
      const inp = G.input;
      let hurry = 1;
      try { if (inp && (inp.moveAxis().mag > 0.2 || inp.mouseDown[0] || inp.mouseDown[2])) hurry = 3.2; } catch { /* input not ready */ }
      if (es.fast > 0) hurry = Math.max(hurry, 3.2);
      es.t += dt * hurry;
      const u = clamp01(es.t / es.dur), e = easeIO(u);
      if (u >= 1 || !live) this.est = null;
      else {
        this.ovX = es.x0; this.ovZ = es.z0; ovW = 1 - e;
        const k = (1 - e) * Math.min(1.35, Math.max(0.7, A));
        zoom += 0.26 * k;
        pitch += 8 * k;
        yaw += 7 * es.side * k;
        lb = Math.max(lb, 0.55 * (1 - sstep(0.5, 0.9, u)));
      }
    }
    // ---- the first-sighting beat
    const bt = this.beat;
    if (bt) {
      bt.t += dt;
      const c = bt.c;
      if (c.dead || c.zoneKey !== p.zoneKey || p.body.dead || bt.t > bt.dur + bt.out + 3 || (closeUp && bt.t > 0.2)) this.endBeat(true);
      else {
        const end = bt.t > bt.dur ? sstep(bt.dur, bt.dur + bt.out, bt.t) : 0;
        const k = sstep(0, 0.4, bt.t) * (1 - end);
        const push = clamp01(bt.t / bt.dur);
        const Ab = this.cine ? 1.35 : 1;
        this.ovX = c.x * 0.78 + p.x * 0.22; this.ovZ = c.z * 0.78 + p.z * 0.22;
        ovW = Math.max(ovW, k);
        zoom -= (0.1 + 0.12 * easeIO(push)) * k * Ab;
        pitch -= 5 * k * Ab;
        yaw += 6 * k * Ab * (push - 0.4);
        lb = Math.max(lb, k);
        lift = Math.max(lift, (c.height ?? 1.5) * 0.45 * k);
        sim = Math.min(sim, 1 - 0.88 * k);
        if (bt.t >= bt.dur + bt.out) this.endBeat(false);
      }
    }
    // ---- the devour: whatever the setting, the unit in her hands is the shot (comfort keeps it still): low, so she
    // towers; the look point rides up with the unit to her mouth (the lift may go far past a normal tall inhabitant's)
    const dv = this.dv;
    if (dv) {
      dv.t += dt;
      const Ad = Math.max(0.9, A);
      const k = sstep(0, 0.35, dv.t) * (1 - sstep(dv.dur, dv.dur + 1.2, dv.t));
      let f: { x: number; y: number; z: number } | null = null;
      try { f = dv.focus(); } catch { f = null; }
      if (f) { this.ovX = f.x; this.ovZ = f.z; ovW = Math.max(ovW, k); lift = Math.max(lift, (f.y - (p.y ?? 0)) * k); }
      zoom -= 0.16 * k * Ad;
      pitch -= 10 * k * Ad;
      if (!this.comfort) yaw += dv.side * (3 + 8 * easeIO(clamp01(dv.t / dv.dur))) * k;
      lb = Math.max(lb, k);
      desat = Math.max(desat, 0.18 * k);
      if (dv.t > dv.dur + 1.2) this.dv = null;
    }
    // ---- ease everything (the beats carry their own curves: quick channels so they read)
    const shot = !!this.beat || !!this.est || !!this.dv;
    const tB = shot ? 0.12 : 0.75;
    this.biasX = this.cBX.to(bx, tB, dt); this.biasZ = this.cBZ.to(bz, tB, dt);
    this.zoom = 1 + this.cZoom.to(clamp(zoom, -0.32, 0.45), shot ? 0.1 : 0.55, dt);
    this.pitch = this.cPitch.to(clamp(pitch, -14, 12), shot || down ? 0.15 : 0.7, dt) * DEG;
    this.yaw = this.cYaw.to(clamp(yaw, -30, 30), shot ? 0.12 : 0.9, dt) * DEG;
    this.ovW = ovW;
    this.desat = this.cDesat.to(desat, 0.8, dt);
    this.liftY = this.cLift.to(Math.min(lift, this.dv ? 7 : 2.4), shot ? (this.dv ? 0.3 : 0.15) : 0.6, dt);
    const slow = this.cSim.to(1 - sim, 0.12, dt);
    this.simScale = slow > 0.002 ? 1 - clamp(slow, 0, 0.9) : 1;
    this.letterbox = lb;
    this.paintBars(lb);
  }

  /** the pitch the controller may go to (keeps the low shots inside what the walls and cutaways are tuned for) */
  clampPitch(goal: number) { return Math.max(PITCH_FLOOR, goal); }

  // ================================================================ the establishing drift
  private startEst(p: Player) {
    const z = G.view?.zone;
    if (!z || z.key !== p.zoneKey) return;
    // drift in from the most open direction: march the floor out from the unit and take the longest clear run
    const R = this.cine ? 13 : 9.5;
    let bestA = 0, bestD = -1;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.2;
      const dx = Math.cos(a), dz = Math.sin(a);
      let d = 0;
      for (let s = 1; s <= R; s += 0.5) {
        const tx = Math.floor(p.x + dx * s), ty = Math.floor(p.z + dz * s);
        if (!z.inb(tx, ty) || !z.floor[z.idx(tx, ty)]) break;
        d = s;
      }
      // a little preference for the middle of the level
      const toMid = (dx * (z.W / 2 - p.x) + dz * (z.H / 2 - p.z)) / Math.max(1, Math.hypot(z.W / 2 - p.x, z.H / 2 - p.z));
      const score = d + toMid * 0.8;
      if (score > bestD) { bestD = score; bestA = a; }
    }
    const reach = Math.max(4, Math.min(R, bestD));
    this.est = { t: 0, dur: this.cine ? 3.4 : 2.5, x0: p.x + Math.cos(bestA) * reach, z0: p.z + Math.sin(bestA) * reach, side: Math.sin(bestA * 3.7) > 0 ? 1 : -1, fast: 0 };
    this.ovX = this.est.x0; this.ovZ = this.est.z0; this.ovW = 1;
    // start on the wide shot (a cut, not a swoop): the channels jump to the start of the drift
    const k = Math.min(1.35, Math.max(0.7, this.amp()));
    this.cZoom.set(0.26 * k); this.cPitch.set(8 * k); this.cYaw.set(7 * this.est.side * k);
    this.snap = true;
    // a skip: any key or click hurries it along
    const hurry = (e: Event) => { if ((e as KeyboardEvent).repeat) return; if (this.est) this.est.fast = 1; };
    window.addEventListener('keydown', hurry, { capture: true, once: true });
    window.addEventListener('pointerdown', hurry, { capture: true, once: true });
  }

  // ================================================================ the first sighting
  private firstSighting(key: string) {
    const p = G.local;
    if (!p || this.amp() <= 0 || !camBeatsAllowed() || this.beat) return;
    if (p.body.dead || p.inVehicle || G.transitioning || fpOwner() || cineRunning() || isLoading()) return;
    let c: Creature | null = null, bd = 26;
    for (const q of (G.creatures?.list?.() ?? []) as Creature[]) {
      if (q.sp?.key !== key || q.dead || !q.visibleToLocal) continue;
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d < bd) { bd = d; c = q; }
    }
    if (!c) return;
    this.est = null; this.estWait = -1; this.reveal = null;
    this.beat = { c, t: 0, dur: this.cine ? 2.6 : 2.0, out: 0.5, key };
    if (isBig(c)) this.revealed.add(c.id);
    try { G.audio?.flat?.('heartbeat', 'sfx', 0.4); } catch { /* audio optional */ }
    // the HUD steps out like for any shot
    document.body.classList.add('noclip-cine');
    G.hudBody?.setHidden?.('camBeat', true);
    this.hudHidden = true;
    // any input ends it (key repeats from a held key do not)
    const skip = (e: Event) => {
      if ((e as KeyboardEvent).repeat) return;
      const b = this.beat;
      if (!b || b.t < 0.15) return;
      if (b.t < b.dur) b.t = b.dur;
      e.stopPropagation();
      if (e.type === 'keydown') e.preventDefault();
    };
    window.addEventListener('keydown', skip, true);
    window.addEventListener('pointerdown', skip, true);
    window.addEventListener('wheel', skip, { capture: true, passive: true });
    let raf = 0;
    const pad = () => {
      raf = 0;
      if (!this.beat) return;
      try { for (const gp of navigator.getGamepads?.() ?? []) if (gp?.buttons.some((b) => b.pressed)) { const b = this.beat; if (b.t > 0.25 && b.t < b.dur) b.t = b.dur; } } catch { /* no pads */ }
      raf = requestAnimationFrame(pad);
    };
    raf = requestAnimationFrame(pad);
    this.offSkip = () => {
      window.removeEventListener('keydown', skip, true);
      window.removeEventListener('pointerdown', skip, true);
      window.removeEventListener('wheel', skip, true);
      if (raf) cancelAnimationFrame(raf);
    };
  }
  private endBeat(hard: boolean) {
    if (!this.beat && !this.hudHidden) return;
    this.beat = null;
    this.offSkip?.(); this.offSkip = null;
    if (this.hudHidden) {
      this.hudHidden = false;
      document.body.classList.remove('noclip-cine');
      G.hudBody?.setHidden?.('camBeat', false);
    }
    if (hard) { this.cSim.set(0); this.simScale = 1; }
  }

  /** dev / screenshots: play the first-sighting beat on the nearest inhabitant, or the establishing drift */
  devBeat(c?: Creature) {
    const p = G.local; if (!p) return false;
    const q = c ?? ((G.creatures?.list?.() ?? []) as Creature[]).filter((x) => !x.dead).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    if (!q) return false;
    const was = q.visibleToLocal; q.visibleToLocal = true;
    allow = true;
    this.firstSighting(q.sp.key);
    q.visibleToLocal = was;
    return !!this.beat;
  }
  devEst() { const p = G.local; if (!p) return false; this.startEst(p); return !!this.est; }
  devReveal(c: Creature) { this.revealed.add(c.id); this.reveal = { c, t: 0, dur: this.cine ? 4.8 : 3.8 }; }
  /** dev: freeze the beat / drift at a moment (screenshots) */
  devHold(t: number) { if (this.beat) this.beat.t = t; if (this.est) this.est.t = t; if (this.reveal) this.reveal.t = t; }
  /** the Manager's eat: the knockdown shot held on focus() (world, its y the height to look at) for dur seconds */
  devour(focus: () => { x: number; y: number; z: number }, dur = 7) { this.endBeat(true); this.est = null; this.reveal = null; this.dv = { focus, t: 0, dur, side: Math.random() < 0.5 ? -1 : 1 }; }

  get state() { return { devour: this.dv ? +this.dv.t.toFixed(2) : null, beat: this.beat ? { key: this.beat.key, t: +this.beat.t.toFixed(2) } : null, est: this.est ? +this.est.t.toFixed(2) : null, reveal: this.reveal ? +this.reveal.t.toFixed(2) : null, hunt: +this.cHunt.v.toFixed(2), poi: +this.cPoi.v.toFixed(2), down: +this.cDown.v.toFixed(2), run: +this.cRun.v.toFixed(2), zoom: +this.zoom.toFixed(3), sim: +this.simScale.toFixed(2) }; }

  // ================================================================ the letterbox
  private paintBars(k: number) {
    if (k <= 0.002 && !this.lb) return;
    if (!this.lb) {
      const el = this.lb = document.createElement('div');
      el.className = 'cam-lb';
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '<i class="t"></i><i class="b"></i>';
      const st = document.createElement('style');
      // film bars: black with a soft lip where they meet the picture (no line, no frame), under the subtitle strip
      st.textContent = `.cam-lb{position:fixed;inset:0;pointer-events:none;z-index:31}
.cam-lb i{position:absolute;left:0;right:0;height:0;background:#000}
.cam-lb .t{top:0;box-shadow:0 2px 14px 6px rgba(0,0,0,.55)}.cam-lb .b{bottom:0;box-shadow:0 -2px 14px 6px rgba(0,0,0,.55)}`;
      document.head.append(st);
      document.body.append(el);
    }
    const h = (easeIO(clamp01(k)) * 10.5).toFixed(2) + 'vh';
    const [t, b] = this.lb.children as unknown as HTMLElement[];
    if (t.style.height !== h) { t.style.height = h; b.style.height = h; }
    this.lb.style.display = k > 0.002 ? '' : 'none';
  }
}

/** the simulation's time scale this frame (Game.step multiplies the world's dt by it) */
export function camSimScale(): number {
  const d = (G as unknown as { camera?: { dir?: CamDirector } } | null)?.camera?.dir;
  return d ? d.simScale : 1;
}
/** a directed shot is playing or pending (the first-visit reveal waits) */
export function camShotBusy(): boolean {
  const d = (G as unknown as { camera?: { dir?: CamDirector } } | null)?.camera?.dir;
  return !!d?.busy();
}
