// Round 42: the camera as a body. In the iso view a "change of field of view" is the zoom, the look ahead, the tilt and
// the lens moving together; in first person (src/fp/eye.ts) the same numbers move the true field of view and the head.
//
//  - held states (sprinting, crouched, flat, aiming, a swing held back, sliding, afraid) are targets that damped springs
//    travel to: sprinting opens the view, letting go of the sprint overshoots a little and settles
//  - events (a landing, a blow taken, a blow landed, a wall, a near miss, a chase beginning) are pushes on those springs,
//    each with its own shape, so any number of them add up instead of cutting each other off
//  - at rest every spring stops dead on its target: the pixel grid stands still while nothing happens
//
// Tuning: src/entities/feel.ts (cam). Strength: Settings > Picture > Camera motion (0 turns all of it off).
import { bus } from '../core/events';
import { G } from './G';
import type { Player } from '../entities/player';
import { itemDef } from '../items/item';
import { FEEL } from '../entities/feel';

const C = FEEL.cam;
const cl = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/** a damped spring that comes to a complete stop */
class Sp {
  x = 0; v = 0;
  to(goal: number, w: number, z: number, dt: number, eps = 1e-4) {
    // semi-implicit in small steps: steady at any frame rate
    let left = dt;
    while (left > 1e-6) {
      const h = left > 1 / 90 ? 1 / 90 : left; left -= h;
      this.v += ((goal - this.x) * w * w - 2 * z * w * this.v) * h;
      this.x += this.v * h;
    }
    if (Math.abs(goal - this.x) < eps && Math.abs(this.v) < eps * 12) { this.x = goal; this.v = 0; }
    return this.x;
  }
  /** push it so that, alone, it would travel about `peak` */
  hit(peak: number, w: number, z: number) { this.v += peak * w * PEAK(z); }
  zero() { this.x = this.v = 0; }
}
/** v0 / (w * peak) of an under-damped spring kicked from rest */
const PEAK = (z: number) => { const q = Math.sqrt(1 - z * z); return Math.exp(z / q * Math.atan2(q, z)); };

export class CamFeel {
  /** 0..1.5: the player's setting, and motion comfort */
  amt = 1; comfort = false;
  // ---- what the controller adds: zoom (+ opens), look ahead (m), tilt (degrees), lift (m), lens (extra edge darkness)
  zoom = 0; leadX = 0; leadZ = 0; pitch = 0; yaw = 0; y = 0; lens = 0;
  // ---- and the first-person eye: degrees of view, roll (radians), dip, bob and sway of the head (m)
  fov = 0; roll = 0; dip = 0; bobY = 0; bobX = 0;

  private open = new Sp(); private low = new Sp(); private aim = new Sp(); private fear = new Sp();
  private hit = new Sp(); private slow = new Sp(); private tP = new Sp(); private tY = new Sp(); private up = new Sp();
  private lX = new Sp(); private lZ = new Sp(); private rl = new Sp(); private miss = new Sp(); private hunt = new Sp();
  private fearGoal = 0; private wasRun = false; private hunted = false; private huntT = 9;

  constructor() { this.wire(); }
  /** the strength everything is multiplied by */
  get m() { return this.amt * (this.comfort ? 0.4 : 1); }

  settle() {
    for (const s of [this.open, this.low, this.aim, this.hit, this.slow, this.tP, this.tY, this.up, this.lX, this.lZ, this.rl, this.miss]) s.zero();
  }

  /** a turn of the view away from (dx, dz), degrees: which way that is on screen decides the sign */
  private twist(dx: number, dz: number, deg: number) {
    const yaw = G.pr?.yaw ?? 0, right = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    this.tY.hit(cl(right, -1, 1) * deg, C.tiltW, C.tiltZ);
    this.rl.hit(cl(right, -1, 1) * deg * 0.012, C.tiltW, C.tiltZ);
  }

  private wire() {
    const me = (p: unknown) => p && p === G.local;
    bus.on('unitFeel', (p: Player, what: string, k = 1, dx = 0, dz = 0) => {
      if (!me(p)) return;
      switch (what) {
        // a landing: the whole view drops with the body and comes back past level, the lower the harder
        case 'land': { const h = cl(k, 0.15, 4), d = Math.min(0.3, 0.05 + h * 0.07); this.up.hit(-d, C.dipW, C.dipZ); this.hit.hit(-Math.min(0.055, 0.008 + h * 0.014), C.hitW * 0.7, C.hitZ); this.tP.hit(Math.min(2.4, h * 0.8), C.tiltW, C.tiltZ); break; }
        case 'hop': this.up.hit(0.07, C.dipW * 0.8, 0.7); break;
        case 'vault': this.up.hit(0.1, C.dipW * 0.6, 0.7); this.slow.hit(C.vault, C.slowW, C.slowZ); break;
        case 'slide': this.up.hit(-0.12, C.dipW * 0.7, 0.8); break;
        // a wall at full tilt: the view carries on, stops short and rebounds, wide open for a moment
        case 'slam': this.slow.hit(0.06 * k, C.hitW * 0.8, 0.42); this.tP.hit(-2.6 * k, C.tiltW, 0.4); this.twist(dx, dz, 1.6 * k); break;
        case 'bump': this.hit.hit(-0.006 * k, C.hitW, C.hitZ); break;
        case 'graze': this.twist(dx, dz, 0.6 * k); break;
        // a blow that missed by a hand: breath held (in, slowly out), the edges close, the head turns after it
        case 'miss': this.slow.hit(-0.05 * k, C.slowW, C.slowZ); this.twist(dx, dz, 1.9 * k); this.miss.x = Math.max(this.miss.x, k); break;
      }
    });
    // a blow taken: knocked the way it came from, the horizon jolts, the view snaps in and shivers back out
    bus.on('playerHit', (p: Player, _part: string, _kind: string, h: { dmg?: number; from?: [number, number] } | undefined) => {
      if (!me(p)) return;
      const k = cl(0.35 + (h?.dmg ?? 10) / 45, 0.35, 1.3), f = h?.from;
      this.hit.hit(-0.018 * k, C.hitW, 0.38);
      this.tP.hit(-2.2 * k, C.tiltW * 1.2, 0.4);
      if (f) { const l = Math.hypot(p.x - f[0], p.z - f[1]) || 1; this.twist((p.x - f[0]) / l, (p.z - f[1]) / l, 2.4 * k); }
    });
    // a blow landed: a short, hard step forward into it, over at once
    bus.on('creatureHurt', (_c: unknown, h: { dmg?: number; crit?: boolean; by?: string } | undefined) => {
      const p = G.local; if (!p || !h || h.by !== p.id) return;
      const k = cl((h.dmg ?? 8) / 26, 0.25, 1.2) * (h.crit ? 1.35 : 1);
      this.hit.hit(-0.026 * k, C.hitW * 1.35, 0.72);
      this.tP.hit(1.1 * k, C.tiltW * 1.3, 0.7);
    });
    // it has seen the unit: the ground seems to fall back for a beat before the view tightens on the two of them
    bus.on('enterZone', () => { this.settle(); this.hunted = false; });
  }

  update(dt: number, p: Player, o: { scripted: boolean; inVeh: boolean; hunted: boolean; panic: number }) {
    const M = this.m, st = p.motion?.st ?? 'free', dead = p.body.dead;
    const on = !o.scripted && !o.inVeh && !dead, sp = Math.hypot(p.vx, p.vz);
    // ---- sprint: a surge that builds with the speed; letting go overshoots once
    const run = on && p.running && sp > 2.3 ? cl((sp - 2) / 1.9, 0, 1) : 0;
    const g0 = on && (st === 'free' || st === 'hop' || st === 'vault') ? C.sprint * run + (run ? 0 : C.walk * cl(sp / 2, 0, 1)) : 0;
    const rising = run > 0;
    this.open.to(g0, rising ? C.sprintW : C.stopW, rising ? C.sprintZ : C.stopZ, dt);
    this.wasRun = rising;
    // ---- low: close and quiet
    const sl = on && st === 'slide';
    this.low.to(!on ? 0 : sl ? C.slide : p.stance === 'crawl' ? C.crawl : p.stance === 'sneak' ? C.crouch : 0, sl ? 7 : C.lowW, C.lowZ, dt);
    // ---- aiming, a swing held back
    const w = p.handR ? itemDef(p.handR.key).weapon : undefined, ch = G.combat?.chargeLevel ?? -1;
    this.aim.to(!on ? 0 : ch >= 0 ? C.charge + (C.chargeFull - C.charge) * ch : p.aiming ? (w?.kind === 'firearm' ? C.aimGun : C.aim) : 0, C.aimW, C.aimZ, dt);
    // ---- fear draws it in a step at a time (it never trembles with the number behind it); relief lets go, past level
    if (Math.abs(o.panic - this.fearGoal) > 0.05 || o.panic === 0 || o.panic === 1) this.fearGoal = o.panic;
    const ease = this.fearGoal < this.fear.x - 0.02;
    this.fear.to(this.fearGoal, ease ? C.reliefW : C.fearW, ease ? C.reliefZ : C.fearZ, dt);
    // ---- a chase begins, and ends
    this.huntT += dt;
    if (o.hunted !== this.hunted) {
      this.hunted = o.hunted;
      if (o.hunted && this.huntT > 4) { this.slow.hit(0.05, C.slowW, 0.5); this.tP.hit(-1.8, 5, 0.6); }
      this.huntT = 0;
    }
    this.hunt.to(o.hunted && on ? 1 : 0, 1.8, 1, dt);
    // ---- the events' own springs run home
    this.hit.to(0, C.hitW, C.hitZ, dt); this.slow.to(0, C.slowW, C.slowZ, dt);
    this.tP.to(sl ? C.slidePitch : 0, C.tiltW, sl ? 1 : C.tiltZ, dt, 1e-3); this.tY.to(0, C.tiltW, C.tiltZ, dt, 1e-3);
    this.up.to(0, C.dipW, C.dipZ, dt); this.miss.to(0, 2.6, 1, dt, 1e-3);
    // ---- ahead of the run
    let lx = 0, lz = 0;
    if (on) {
      const r = sp > 0.01 ? C.leadRun * run / sp : 0;
      lx = p.vx * (C.lead + r) + Math.cos(p.facing) * C.leadFace; lz = p.vz * (C.lead + r) + Math.sin(p.facing) * C.leadFace;
      const l = Math.hypot(lx, lz); if (l > C.leadMax) { lx *= C.leadMax / l; lz *= C.leadMax / l; }
    }
    this.lX.to(lx, C.leadW, C.leadZ, dt, 5e-4); this.lZ.to(lz, C.leadW, C.leadZ, dt, 5e-4);
    // ---- out
    const fear = this.fear.x * (this.comfort ? C.fearComfort / 0.4 : C.fear);
    this.zoom = cl((this.open.x + this.low.x + this.aim.x + fear + this.hit.x + this.slow.x) * M, -0.3, 0.3);
    this.leadX = this.lX.x * Math.min(1, M); this.leadZ = this.lZ.x * Math.min(1, M);
    this.pitch = cl(this.tP.x, -6, 6) * M; this.yaw = cl(this.tY.x, -4, 4) * M;
    this.y = cl(this.up.x, -0.4, 0.25) * M;
    const beat = this.hunt.x > 0.01 ? 0.5 + 0.5 * Math.sin(G.time * 7.5) : 0;
    this.lens = (C.lensRun * cl(this.open.x / C.sprint, 0, 1) + C.lensFear * cl(this.fear.x, 0, 1) + C.lensMiss * this.miss.x + 0.14 * this.hunt.x * beat) * M;
    // ---- the eyes: the same view in degrees; the head bobs with the feet that carry it, rolls into a strafe, dips
    this.fov = this.zoom * C.fov;
    const gait = p.anim.gait, ph = gait.cyc * Math.PI * 2, k = on && gait.moving ? cl(sp / 2, 0, 1) : 0, rr = cl((sp - 2.2) / 1.9, 0, 1);
    this.bobY += (-Math.cos(ph * 2) * (C.bobWalk + (C.bobRun - C.bobWalk) * rr) * k * M - this.bobY) * (1 - Math.exp(-22 * dt));
    this.bobX += (Math.sin(ph) * C.bobSide * (1 + rr) * k * M - this.bobX) * (1 - Math.exp(-22 * dt));
    const side = -p.vx * Math.sin(p.facing) + p.vz * Math.cos(p.facing);
    this.rl.to(on ? cl(side * C.strafe - gait.side * C.bank, -0.06, 0.06) : 0, C.tiltW * 0.8, 0.8, dt);
    this.roll = this.rl.x * M;
    this.dip = this.y * 0.8;
  }
}
