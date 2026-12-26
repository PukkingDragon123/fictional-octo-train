// The death of the local survivor, told as a cinematic:
//
//   1. hold   the world slows, the camera stays on the body, the picture turns
//             into a camera feed (REC, CAM 07, scanlines, letterbox)
//   2. cut    hard cut to the Meridian observation room: the tape of the death
//             plays on the big tube, the camera pulls back over the staff
//   3. talk   the staff react (lines picked for the cause of death, text only,
//             floating Alagard words over their heads), the sign is reset,
//             Ortiz types the report
//   4. case   the unit's own drawer runs out of the mortuary wall (./drawer.ts):
//             a tag with its face, the cause and its time, what was left with the
//             body, the research points on a counter, the skill they bring closer,
//             and the two ways on (./after.ts)
//
// Esc / Enter / Space / tap / gamepad A skip to the report; a second press
// runs the counter out. installDeath() is called once per session (src/game/session.ts).
import './death.css';
import * as THREE from 'three';
import { bus } from '../../core/events';
import type { Game } from '../../game/game';
import type { Player } from '../../entities/player';
import { G } from '../../game/G';
import { slowmo } from '../../gfx/juice';
import { grantResearch } from '../../game/research';
import { flushStats } from '../../game/profile';
import { sfx } from '../menus/sfx';
import { letterTimes } from '../../social/chipVoice';
import { RunTracker, type RunReport } from './stats';
import { goToLab, wireRunEnd } from './summary';
import { DrawerScene } from './drawer';
import { After } from './after';
import { allBodies } from '../../game/body/fallen';
import { Tape } from './recorder';
import { sceneFor, STAFF, type Line, type Who, type Scene } from './lines';
import type { ObsRoom } from './room';
import { goBackIn } from '../../game/body/world';
import { bodyKept } from '../../game/body/view';

const HOLD_MS = 2700;

export interface DeathHooks { tracker: RunTracker; tape: Tape | null }

/** start the run tracker and the tape, and take over the local survivor's death */
export function installDeath(g: Game, p: Player): DeathHooks {
  const tracker = new RunTracker(g, p);
  g.addSystem({ name: 'deathStats', update: () => tracker.update() });
  let tape: Tape | null = null;
  try { tape = new Tape(g.pr, { fps: 10, seconds: 6, w: 256 }); } catch (e) { console.warn('death tape', e); }
  let running: DeathCinematic | null = null;
  // a run that ends alive (passage out, the door): its own summary, the same books (./summary.ts)
  wireRunEnd(g, p, tracker);
  bus.on('death', (pl: Player) => {
    if (pl !== p || running) return;
    running = new DeathCinematic(g, p, tracker, tape);
    running.start();
  });
  if (import.meta.env.DEV && typeof window !== 'undefined') {
    (window as any).__death = {
      tracker, tape,
      report: () => tracker.report(),
      /** kill the survivor: by a creature key ('driller'), 'press', 'band', 'thirst', 'bleed' ... */
      kill(how = 'driller') {
        const b: any = p.body;
        if (b.dead) return;
        if (how === 'thirst') b.thirst = 100; else if (how === 'hunger') b.hunger = 100; else if (how === 'cold') b.temp = 32; else if (how === 'bleed') b.blood = 10;
        else if (how === 'band') bus.emit('bandDetonate', { id: p.id });
        else bus.emit('playerHit', p, 'torso_u', 'bite', { dmg: 40, from: [p.x + 1, p.z], knock: 0, by: how === 'press' ? 'the Remittance Press' : how });
        b.health = 0; b.dead = true;
        bus.emit('death', p);
      },
      get running() { return running; },
    };
  }
  return { tracker, tape };
}

// ------------------------------------------------------------------ sounds (recorded samples via the engine's keys; see notes/sounds-wanted.md)
/** a staffer's reaction noise for a gesture (no speech: the lines are words on screen) */
function react(g: string) {
  const k = g === 'mock' || g === 'clap' ? 'obs_laugh' : g === 'facepalm' || g === 'head' ? 'obs_groan' : g === 'sip' ? 'obs_sip' : g === 'point' || g === 'shrug' ? 'obs_scoff' : '';
  if (k) G.audio?.ui?.(k, 0.6);
}

/** the observation room's tone: mains hum and tube whine, looped until stopped */
function roomTone(): (() => void) | null {
  try {
    const src = (G.audio as any)?.flat?.('obs_room_hum', 'ui', 0.4) as AudioBufferSourceNode | null;
    if (!src) return null;
    src.loop = true;
    return () => { try { src.stop(); } catch { /* gone */ } };
  } catch { return null; }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as any)[c]);

// ------------------------------------------------------------------ the cinematic
type Phase = 'hold' | 'room' | 'case' | 'done';

class DeathCinematic {
  private root = document.createElement('div');
  private stage = document.createElement('div');
  private talkLayer = document.createElement('div');
  private room: ObsRoom | null = null;
  private roomP: Promise<ObsRoom | null> | null = null;
  private report!: RunReport;
  private scene!: Scene;
  private phase: Phase = 'hold';
  private deathAt = performance.now();
  private raf = 0;
  private last = 0;
  private renderWas: ((dt: number) => void) | null = null;
  private toneOff: (() => void) | null = null;
  private skipReq = false; private cutting = false;
  private waiters: (() => void)[] = [];
  private bubbles: { el: HTMLElement; who: Who; sub: boolean }[] = [];
  private drawer: DrawerScene | null = null; private after: After | null = null;
  private tallyDone = false;
  private finishTally: (() => void) | null = null;
  private padPrev: boolean[] = [];
  private pausedWas = false;
  private onKey = (e: KeyboardEvent) => this.key(e);

  constructor(private g: Game, private p: Player, private tracker: RunTracker, private tape: Tape | null) {}

  start() {
    // the books first: the report and its research points are banked at once
    try {
      this.report = this.tracker.report();
      this.tracker.commit(this.report);
      grantResearch(this.report.rp, 'death report');
      // the Meridian file and the commendations read the finished report (src/game/metaRun.ts, achievements.ts)
      bus.emit('runReport', this.report);
      flushStats();
    } catch (e) { console.warn('death report', e); this.report = this.fallbackReport(); }
    this.scene = sceneFor(this.report, (this.p.app.bodyShape ?? 0.3) > 0.6);
    // ---- 1. hold on the body: slow motion, letterbox, the picture becomes a feed
    slowmo(0.3, HOLD_MS);
    this.root.className = 'dz-root dz-hold';
    this.root.innerHTML = `<div class="dz-bar dz-top"></div><div class="dz-bar dz-bot"></div>
      <div class="dz-rec"><span class="dz-cam">CAM 07</span><span class="dz-recl"><i></i>REC</span></div><div class="dz-scan"></div><div class="dz-flash"></div>`;
    this.stage.className = 'dz-stage';
    this.talkLayer.className = 'dz-talk';
    this.root.append(this.stage, this.talkLayer);
    const hint = document.createElement('div');
    hint.className = 'dz-hint nc-ink'; hint.textContent = matchMedia('(pointer: coarse)').matches ? 'tap to skip' : 'esc · skip';
    this.root.append(hint);
    document.body.append(this.root);
    window.addEventListener('keydown', this.onKey, true);
    this.root.addEventListener('pointerup', (e) => { if (this.phase !== 'case' && !(e.target as HTMLElement).closest('.dz-key')) this.skip(); });
    if (this.g.ui) (this.g.ui as any).modal = this.root;
    requestAnimationFrame(() => this.root.classList.add('dz-in'));
    // build the room while the world is slowed (one hitch here is invisible)
    setTimeout(() => { this.roomP = this.buildRoom(); }, 120);
    setTimeout(() => this.cut(), HOLD_MS);
  }

  private fallbackReport(): RunReport {
    return { name: this.p.name, file: '4000-A', hours: 0, cause: { key: 'unknown', text: 'Undetermined' }, newCause: false, earned: 0, valuables: 0, scrip: 0, rooms: 0, kills: 0, metres: 0, lines: [], rp: 0, deaths: 0, zone: '' };
  }

  private async buildRoom(): Promise<ObsRoom | null> {
    try {
      const { ObsRoom } = await import('./room');
      const { bitReady } = await import('../../gfx/bitfont');
      await bitReady().catch(() => {});
      const frames = this.tape ? this.tape.frames() : [];
      const g = this.g, z = g.zone, px = this.p.tileX(), py = this.p.tileY();
      const still = frames.length > 12 ? frames[2].cv : null;
      const low = (g.pr as any).quality === 'low';
      const room = new ObsRoom(this.stage, frames, this.deathAt, {
        low, cam: 'CAM 07', zone: this.report.zone || 'SECTOR ?', file: this.report.file,
        clock: () => { const s = Math.floor(performance.now() / 1000) % 60; return `D${g.clock.day} ${g.clock.timeString()}:${String(s).padStart(2, '0')}`; },
        daysWithout: 3 + Math.floor(Math.random() * 37),
        still,
        map: (c, W, H, t) => {
          if (!z) return;
          const img = c.getImageData(0, 0, W, H), D = img.data;
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            const tx = px + x - (W >> 1), ty = py + y - (H >> 1);
            if (!z.inb(tx, ty)) continue;
            const k = z.idx(tx, ty);
            if (!z.floor[k]) continue;
            const v = z.explored[k] ? ((tx + ty) % 2 ? 90 : 70) : 18;
            const o = (y * W + x) * 4; D[o] = D[o + 1] = D[o + 2] = v; D[o + 3] = 255;
          }
          c.putImageData(img, 0, 0);
          if (Math.floor(t * 3) % 2) { c.fillStyle = '#fff'; const cx = W >> 1, cy = H >> 1; for (let i = -3; i <= 3; i++) { c.fillRect(cx + i, cy + i, 1, 1); c.fillRect(cx + i, cy - i, 1, 1); } }
        },
      });
      room.feed.onKey = () => sfx('key', 0.5);
      return room;
    } catch (e) { console.warn('observation room', e); return null; }
  }

  // ---------------------------------------------------------------- 2. the cut
  private async cut() {
    if (this.phase !== 'hold' || this.cutting) return;
    this.cutting = true;
    if (this.tape) this.tape.recording = false;
    if (!this.roomP) this.roomP = this.buildRoom();
    this.room = await this.roomP;
    this.phase = 'room';
    this.root.classList.remove('dz-hold');
    this.root.classList.add('dz-live');
    // the world stops drawing (nothing of it is on screen any more) and goes quiet
    const pr: any = this.g.pr;
    this.renderWas = pr.render;
    pr.render = () => {};
    try { (G.audio as any)?.duck?.(0.0, 0.6); } catch { /* audio optional */ }
    if (this.g.role === 'solo') { this.pausedWas = this.g.paused; this.g.paused = true; }
    this.toneOff = roomTone();
    sfx('boot', 0.9);
    G.audio?.ui?.('crt_cut', 0.8);
    this.last = performance.now();
    this.loop();
    if (!this.room) { this.showCase(); return; }
    this.room.shot('feed');
    this.room.feed.snow = 1;
    this.room.hand = 0.4;
    if (this.skipReq) { this.skipReq = false; this.toCase(); return; }
    this.script().catch((e) => { if (e !== 'skip') console.warn('death script', e); });
  }

  private loop = () => {
    if (this.phase === 'done') return;
    this.raf = requestAnimationFrame(this.loop);
    const now = performance.now();
    // slow devices take big steps rather than slowing the whole scene (moves and the report keep their timing)
    const dt = Math.min(0.25, (now - this.last) / 1000);
    this.last = now;
    if (document.hidden) return;
    this.room?.frame(dt);
    this.placeBubbles();
    this.pollPad();
  };

  /** wait (resolves early on a skip) */
  private wait(s: number): Promise<void> {
    return new Promise((res, rej) => {
      if (this.phase !== 'room') { rej('skip'); return; }
      const id = setTimeout(() => { this.waiters = this.waiters.filter((f) => f !== done); res(); }, s * 1000);
      const done = () => { clearTimeout(id); rej('skip'); };
      this.waiters.push(done);
    });
  }

  private async script() {
    const R = this.room!, L = this.scene.lines;
    // the tape plays: the last seconds of the run, the death, the body
    await this.wait(2.6);
    // pull back: it was a monitor all along
    R.hand = 1;
    R.shot('room', 2.4);
    sfx('relay', 0.5);
    await this.wait(1.0);
    await this.line(L[0]);
    await this.line(L[1]);
    // the reverse: their faces in the green light
    R.shot('reverse');
    R.feed.snow = Math.max(R.feed.snow, 0.15);
    await this.wait(0.35);
    await this.line(L[2]);
    if (/sign|zero/i.test(L[3].text)) R.resetSign(() => sfx('tick', 0.7));
    await this.line(L[3]);
    if (!/sign|zero/i.test(L[3].text)) R.resetSign(() => sfx('tick', 0.5));
    // Ortiz types the report: the big tube prints it
    R.shot('type');
    R.setTyping(1, true);
    R.lookAt(null);
    const r = this.report;
    R.feed.typeFile([`INCIDENT ${r.file}`, `UNIT ${r.name.toUpperCase().slice(0, 16)}`, `CAUSE: ${r.cause.text.toUpperCase().slice(0, 22)}`, 'STATUS: DELETED', 'FILING...']);
    await this.wait(0.4);
    await this.line(this.scene.type);
    await this.wait(0.5);
    this.toCase();
  }

  /** a staffer says a line: gesture, everyone turns to look, the words type out over their head */
  private async line(l: Line) {
    const R = this.room!;
    R.gesture(l.who, l.g);
    R.lookAt(R.head(l.who, new THREE.Vector3()), l.who);
    R.talking(l.who, true);
    if (R.shotNow === 'reverse' && this.root.clientHeight > this.root.clientWidth) R.single(l.who);
    if (l.shout) R.bump(0.3);
    const el = this.bubble(l);
    react(l.g);
    const { t, dur } = letterTimes(l.text);
    const txt = el.querySelector('.dz-txt') as HTMLElement;
    const spans: HTMLElement[] = [];
    for (const ch of l.text) { const s = document.createElement('span'); s.textContent = ch; s.className = 'dz-ch'; txt.append(s); spans.push(s); }
    const t0 = performance.now();
    const reveal = () => {
      const e = (performance.now() - t0) / 1000;
      for (let i = 0; i < spans.length; i++) if (t[i] <= e) spans[i].classList.add('on');
      if (e < dur && el.isConnected) requestAnimationFrame(reveal);
    };
    reveal();
    try { await this.wait(dur + Math.max(0.9, Math.min(2.2, l.text.length * 0.03))); }
    finally { R.talking(l.who, false); spans.forEach((s) => s.classList.add('on')); this.dropBubble(el); }
  }

  private bubble(l: Line): HTMLElement {
    const el = document.createElement('div');
    el.className = 'dz-say';
    el.style.setProperty('--c', STAFF[l.who].color);
    el.innerHTML = `<div class="dz-who">${esc(STAFF[l.who].name)}</div><div class="dz-txt"></div><i class="dz-tail"></i>`;
    this.talkLayer.append(el);
    this.bubbles.push({ el, who: l.who, sub: false });
    requestAnimationFrame(() => el.classList.add('on'));
    this.placeBubbles();
    return el;
  }
  private dropBubble(el: HTMLElement) {
    this.bubbles = this.bubbles.filter((b) => b.el !== el);
    el.classList.remove('on'); el.classList.add('off');
    setTimeout(() => el.remove(), 260);
  }

  /** bubbles ride above their speaker's head; off screen they become a subtitle */
  private placeBubbles() {
    const R = this.room; if (!R || !this.bubbles.length) return;
    const W = this.root.clientWidth, H = this.root.clientHeight;
    const v = new THREE.Vector3();
    for (const b of this.bubbles) {
      R.head(b.who, v); v.y += 0.24;
      const s = R.toCss(v);
      const bw = b.el.offsetWidth, bh = b.el.offsetHeight;
      const off = s.behind || s.x < 24 || s.x > W - 24 || s.y < bh * 0.4 || s.y > H - 60;
      b.el.classList.toggle('sub', off);
      if (off) { b.el.style.left = Math.round(W / 2 - bw / 2) + 'px'; b.el.style.top = Math.round(H - bh - 12) + 'px'; continue; }
      const bar = this.root.classList.contains('dz-case-on') ? 0 : (H > W ? 0.07 : 0.1) * H;
      const x = Math.round(Math.max(16, Math.min(W - 16 - bw, s.x - bw / 2)));
      const y = Math.round(Math.max(bar + 8, s.y - bh));
      b.el.style.left = x + 'px'; b.el.style.top = y + 'px';
      // the tail points at the head even when the words are pushed aside
      (b.el.querySelector('.dz-tail') as HTMLElement).style.left = Math.round(Math.max(8, Math.min(bw - 16, s.x - x - 4))) + 'px';
    }
  }

  /** dev: stop the script, frame a shot and (optionally) hold one of the lines on screen */
  dev(shot: string, line = -1) {
    if (this.phase === 'hold' || !this.room) return;
    for (const f of this.waiters.splice(0)) f();
    for (const b of this.bubbles.splice(0)) b.el.remove();
    if (shot === 'case') { this.toCase(); return; }
    const R = this.room;
    R.shot(shot as any);
    if (shot === 'type') R.setTyping(1, true);
    const all = [...this.scene.lines, this.scene.type];
    if (line >= 0 && all[line]) {
      const l = all[line];
      R.gesture(l.who, l.g); R.lookAt(R.head(l.who, new THREE.Vector3()), l.who); R.talking(l.who, true);
      const el = this.bubble(l);
      (el.querySelector('.dz-txt') as HTMLElement).innerHTML = esc(l.text);
    }
  }

  // ---------------------------------------------------------------- skipping
  private skip() {
    if (this.phase === 'hold') { this.skipReq = true; this.cut(); return; }
    if (this.phase === 'room') { this.toCase(); return; }
    if (this.phase === 'case' && !this.tallyDone) this.finishTally?.();
  }

  private toCase() {
    if (this.phase === 'case' || this.phase === 'done') return;
    this.phase = 'case';
    for (const f of this.waiters.splice(0)) f();
    for (const b of this.bubbles.splice(0)) b.el.remove();
    this.root.classList.add('dz-case-on'); sfx('shutter', 0.6); this.showCase();
  }

  // ---------------------------------------------------------------- 4. the drawer
  /** out of the room, down the hall: the unit's own drawer runs out (./drawer.ts), the words float beside it (./after.ts) */
  private showCase() {
    if (this.drawer) return;
    this.phase = 'case'; const r = this.report, b = allBodies().filter((q) => q.name === r.name).pop(), worn = new Set<unknown>(b?.worn ?? []), left = ((b?.inv as { items?: { uid: number; key: string }[] } | undefined)?.items ?? []).filter((it) => !worn.has(it.uid)).map((it) => it.key), seen = new Set<string>();
    if (this.renderWas) { (this.g.pr as any).render = this.renderWas; this.renderWas = null; }
    this.drawer = new DrawerScene({ name: r.name, app: this.p.app, cause: r.cause.text, hours: r.hours, rp: r.rp, left: left.filter((k) => !seen.has(k) && !!seen.add(k)) });
    void this.drawer.ready.catch((e) => console.warn('drawer', e)).then(() => {
      if (this.phase !== 'case') return;
      this.room?.dispose(); this.room = null; document.body.classList.add('dz-lay'); this.root.classList.add('dz-drawer');
      const coop = this.g.role !== 'solo' && this.g.players.size > 1;
      // round 40: the world is still there, and so is the body: a new unit goes straight back in for it
      this.after = new After(r.rp, [coop ? { id: 'on', name: 'Continue', icon: 'play', run: () => this.close() } : { id: 'back', name: 'Go back in', icon: 'door', run: () => this.goBack() }, { id: 'lab', name: 'To the lab', icon: 'flask', run: () => this.toLab() }]);
      this.root.append(this.after.el); if (this.drawer) { this.drawer.onCount = (n) => this.after?.count(n); this.drawer.onDone = () => { this.tallyDone = true; this.after?.done(); }; } this.finishTally = () => this.drawer?.finish(); setTimeout(() => this.after?.done(), 6000);
    });
  }

  // ---------------------------------------------------------------- input
  private key(e: KeyboardEvent) {
    if (this.phase === 'done') return;
    const k = e.key;
    // the choices listen for themselves (src/ui/menus/nav.ts); everything else stays out of the world
    if (this.after?.up && ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Tab', 'Enter', ' '].includes(k)) return;
    // swallow everything while the cinematic is up (no pause menu, no world keys)
    e.stopImmediatePropagation();
    if (k === 'Escape' || k === 'Enter' || k === ' ') { e.preventDefault(); this.skip(); }
  }
  private pollPad() {
    const pads = navigator.getGamepads?.() || [];
    const gp = [...pads].find((x) => x && x.connected);
    if (!gp) return;
    const b = (i: number) => !!gp.buttons[i]?.pressed;
    const now = [b(0), b(1), b(9)];
    const hit = (i: number) => now[i] && !this.padPrev[i];
    if (this.after?.up) { /* its own */ } else if (hit(0) || hit(1) || hit(2)) this.skip();
    this.padPrev = now;
  }

  // ---------------------------------------------------------------- leaving
  /** a new unit into the same world (the save with the body in it has to be down first) */
  private goBack() { this.fadeOut(() => void bodyKept().then((id) => goBackIn(id ?? undefined))); }
  private toLab() { this.fadeOut(() => void bodyKept().then(() => goToLab())); }
  private fadeOut(then: () => void) {
    this.root.classList.add('dz-out');
    this.toneOff?.(); this.toneOff = null;
    setTimeout(then, 420);
  }

  /** co-op: back to watching the world (the survivor stays dead) */
  private close() {
    this.phase = 'done';
    cancelAnimationFrame(this.raf);
    window.removeEventListener('keydown', this.onKey, true);
    if (this.renderWas) (this.g.pr as any).render = this.renderWas;
    if (this.g.role === 'solo') this.g.paused = this.pausedWas;
    try { (G.audio as any)?.duck?.(1, 1); } catch { /* audio optional */ }
    this.toneOff?.();
    this.room?.dispose(); this.room = null; this.drawer?.dispose(); this.drawer = null; this.after?.dispose(); this.after = null; document.body.classList.remove('dz-lay');
    if (this.g.ui && (this.g.ui as any).modal === this.root) (this.g.ui as any).modal = null;
    this.root.classList.add('dz-out');
    setTimeout(() => this.root.remove(), 400);
  }
}
