// THE BODY (G.hudBody): how the unit is, at a glance, top left (the organ machine, ../bars/lifeBars.ts), and what the body does
// by itself: breathing on the beat (H), the stomach and what comes back up, coughing, the first-person bites (eatFp.ts).
//
//   the bench, the hatches  open the health check, where wounds are treated
//   the heart               the worst wound gets its next sensible treatment; nothing to hand for it: the health check
//   the lungs               a breath: H (or a press) as the float meets the lit end; under water it shows the air left
//   brain, stomach, tank    say how they are
//   the pack                opens the backpack
//
// API: pumpPress(), pumping, canEat(), lungs / jar (sims), eatStart(action) / drinkStart(action), eat (EatFp), vomit(p),
// setHidden(key, on), warm(secs), propScreen(kind), openPack(), why, st (where it stands), layoutInfo().
import './body.css';
import { G } from '../../game/G';
import { bus } from '../../core/events';
import { fpOwner } from '../../fp/fp';

/** first-person scenes that get the whole picture (eating too: its own scene in the room, no floating HUD) */
const FULL_FP = new Set(['pack', 'camera', 'inspect', 'bench', 'cook', 'trade', 'dominion', 'surgery', 'remote', 'eat', 'watch', 'talk']);
import type { Player } from '../../entities/player';
import type { Injury } from '../../survival/body';
import { Lungs, type PumpResult } from './lung';
import { Jar } from './jar';
import { Vitals, type VitalsIn } from './vitals';
import { LifeBars, type Ail, type BarPart } from '../bars/lifeBars';
import { treatOptions, bestTreatment, woundTitle } from './treat';
import { breathHit, breathDone } from '../../survival/mindSystem';
import { ensureMind } from '../../survival/mind';
import { shake } from '../../gfx/juice';
import { fontsReady } from '../../gfx/crt';
import { itemDef } from '../../items/item';
import { EatFp } from './eatFp';
import { healthView, readyExam } from './health3d';

type Kind = 'bag' | 'lung' | 'jar' | 'brain' | 'console' | 'moodle' | 'pack';
interface Hover { kind: Kind | null; part: BarPart | null; key: string }
const NONE: Hover = { kind: null, part: null, key: '' };
const OF: Record<BarPart | 'case', Kind> = { hp: 'bag', st: 'lung', mind: 'brain', food: 'jar', water: 'jar', pack: 'pack', tray: 'console', case: 'console' };
const esc = (s: string) => s.replace(/[&<>]/g, (c) => (c === '&' ? '&amp;' : c === '<' ? '&lt;' : '&gt;'));
const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');

export class BodyHud {
  name = 'hudBody';
  readonly lungs = new Lungs();
  readonly jar = new Jar();
  readonly eat: EatFp;
  readonly vit = new Vitals();
  readonly bars = new LifeBars();
  /** where the bars stand (CSS px) */
  readonly st = { fade: 0, css: { x: 0, y: 0, w: 1, h: 1 } };
  private runT = 0; private lastLidV = 0;
  private say: HTMLDivElement;
  private sayKey = '';
  private pinT = 0;
  private shown = false;
  private hidden = new Set<string>();
  private hover: Hover = NONE;
  private sig = new Map<number, string>();
  private coughCd = 0;
  private pumpAttack = false;
  private lastV = { x: 0, z: 0 };
  private deadT = 0;
  private bodyOf: Player | null = null;
  private touch = false;
  private layoutT = 0;
  private moodT = 0;
  /** what is pressed; check: the health check opens as it is let go (its own page closes on a release outside it) */
  private down: { kind: Kind; id: number; check?: boolean } | null = null;
  private overUI = false;
  private recent: string[] = [];
  private input: VitalsIn = {
    hp: 100, blood: 100, bleed: 0, sick: 0, corrupt: 0, sanity: 100, panic: 0, bpm: 70, stamina: 1, breath: 1,
    running: false, moving: false, dead: false, pumping: false, pumpPos: 0, pumpFlash: 0, pumpEnd: 0, pumpGood: true, showPack: false, hover: null,
  };
  /** why the HUD is hidden right now ('' when shown; for tests) */
  why = '';

  constructor() {
    this.vit.brain3d = true;
    const say = this.say = document.createElement('div');
    say.className = 'bh-say nc-free-text';
    say.setAttribute('role', 'status');
    document.body.appendChild(say);
    this.eat = new EatFp(this);
    this.relayout();
    window.addEventListener('resize', () => this.relayout());
    bus.on('uiScale', () => this.relayout());
    bus.on('touchMode', () => this.relayout());
    // ---- pointer: the world never sees a press that lands on the HUD
    window.addEventListener('pointerdown', (e) => this.onDown(e), true);
    window.addEventListener('pointermove', (e) => this.onMove(e), true);
    window.addEventListener('pointerup', (e) => this.onUp(e), true);
    window.addEventListener('pointercancel', (e) => this.onUp(e), true);
    window.addEventListener('contextmenu', (e) => { if (this.pickAt(e.clientX, e.clientY).kind) e.preventDefault(); }, true);

    // ---- the world reaches the body
    bus.on('playerHit', (p: Player, _part: string, _kind: string, h: any) => {
      if (!p?.isLocal) return;
      const dmg = Number(h?.dmg) || 8, k = Math.min(1, dmg / 22);
      this.vit.hit(dmg);
      this.bars.kick((Math.random() < 0.5 ? -1 : 1) * 14 * (0.4 + k), -(8 + 14 * k));
    });
    bus.on('bloodied', (p: Player, _part: string, amt: number) => { if (p?.isLocal) this.lungs.splash(Math.min(0.2, (Number(amt) || 0.5) * 0.09)); });
    bus.on('creatureKilled', (c: any) => {
      const p = G.local; if (!p || !c || c.zoneKey !== p.zoneKey) return;
      const d = Math.hypot(c.x - p.x, c.z - p.z);
      if (d < 2.6 && (G.sandbox?.gore ?? 1) > 0) this.lungs.splash(0.14 * (1 - d / 2.6) + 0.04);
    });
    bus.on('consumed', (p: Player, key: string) => { if (p?.isLocal && !this.eat.active && key) this.jar.pill(0xe8e0d0); });
    bus.on('death', (p: Player) => { if (p?.isLocal) this.bars.kick(8, -20); });
    bus.on('cough', (p: Player) => { if (p?.isLocal) this.bars.kick((Math.random() - 0.5) * 6, 6); });
    bus.on('vomit', (p: Player) => { if (p?.isLocal) { this.bars.kick(5, -14); this.vit.scare(0.4); } });
    bus.on('panicAttack', (p: Player) => { if (!p || p.isLocal) this.vit.scare(1); });

    setTimeout(() => { readyExam().catch(() => { /* tried again when it is opened */ }); }, 15000);
    G.addSystem({ name: 'hudBody', update: (dt) => this.update(dt) });
    (G as any).hudBody = this;
  }

  // =================================================================== API
  get pumping(): boolean { return this.lungs.pumping; }
  canEat(): boolean { return this.jar.canEat(); }
  setHidden(key: string, on: boolean) {
    if (on) this.hidden.add(key); else this.hidden.delete(key);
    // the pause and the report stop the clock this fades by: it goes at once
    if (on && G.paused) { this.st.fade = 0; this.bars.show(0); }
  }
  /** H, the scanner's breathe button, the PUMP prop, a thumb on the pump or the balloon */
  pumpPress() {
    const p = G.local; if (!p || p.body.dead) return;
    const wasOn = this.lungs.pumping;
    this.onPump(p, this.lungs.press(), wasOn);
  }
  eatStart(a: any): boolean { const ok = this.eat.startEat(a); if (ok && a?.it) this.noteFood(a.it.key); return ok; }
  drinkStart(a: any): boolean { return this.eat.startDrink(a); }
  /** tests / screenshots: run the HUD forward */
  warm(secs = 2) { const p = G.local; if (!p) return; for (let t = 0; t < secs; t += 1 / 30) this.step(1 / 30, p); }
  /** a part's middle on the screen (CSS px) */
  propScreen(kind: 'bag' | 'heart' | 'lung' | 'jar' | 'pack' | 'brain' | 'balloon'): { x: number; y: number } {
    return this.bars.at(kind === 'pack' ? 'pack' : kind === 'brain' ? 'mind' : kind === 'jar' ? 'food' : kind === 'lung' || kind === 'balloon' ? 'st' : 'hp');
  }
  /** open the backpack (the rucksack on the rig) */
  openPack() {
    G.audio?.ui?.('bh_squelch', 0.3);
    const inv: any = (G as any).ui?.inventory;
    if (inv?.toggle) inv.toggle(true);
  }
  /** where everything stands (tests) */
  layoutInfo() { const r = this.bars.rect; return { bars: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) }, touch: this.touch }; }
  private noteFood(key: string) {
    try { this.recent.unshift(itemDef(key).name.toLowerCase()); } catch { this.recent.unshift(key.replace(/_/g, ' ')); }
    this.recent = [...new Set(this.recent)].slice(0, 3);
  }
  // =================================================================== per frame
  private update(dt: number) {
    const p = G.local;
    // full first-person close-ups get the whole picture: the watch at the eye, the cube, the bench,
    // cooking, trading, surgery, eating (the bites still reach the digester)
    const fp = fpOwner();
    this.setHidden('fp', !!fp && FULL_FP.has(fp));
    const intro: any = G.systems.find((s) => s.name === 'intro');
    const introOn = !!intro && intro.phase !== 'done' && !intro.done && !intro.finished;
    const show = !!p && !G.attract && !introOn && !this.hidden.size && !document.body.classList.contains('photo-mode') && this.deadT < 6;
    this.why = !p ? 'nobody' : G.attract ? 'attract' : introOn ? 'intro' : this.hidden.size ? [...this.hidden].join(',') : this.deadT >= 6 ? 'dead' : show ? '' : 'photo';
    if (show !== this.shown) {
      this.shown = show;
      if (!show) { this.setSay(''); this.setOver(false); this.hover = NONE; }
    }
    this.st.fade += ((show ? 1 : 0) - this.st.fade) * Math.min(1, dt * 6);
    const fade = this.st.fade;
    this.bars.show(fade);
    document.documentElement.classList.toggle('bh-on', fade > 0.5);
    if (!p) return;
    this.layoutT -= dt;
    if (this.layoutT <= 0) { this.layoutT = 0.5; this.relayout(); }
    if (p !== this.bodyOf) { this.bodyOf = p; this.deadT = 0; this.sig.clear(); this.bars.reset(); this.bars.setAils(this.ailsOf(p)); }
    if (p.body.dead) this.deadT += dt; else this.deadT = 0;
    this.step(dt, p);
    this.eat.update(dt);
    this.pinT = Math.max(0, this.pinT - dt);
    if (show) this.updateSay(p, dt);
  }
  private ailsOf(p: Player): Ail[] { try { return (p.body.moodles(p.heavyLoad?.() ?? 0) as Ail[]).filter((m) => m.level > 0); } catch { return []; } }

  /** sanity for the brain: lucidity, worn down by chronic anxiety, low mood and trauma, dented by a panic */
  sanity(p: Player): number {
    const b = p.body, m: any = (b as any).mind || {};
    return Math.max(0, Math.min(100, b.lucidity - (m.anxiety ?? 0) * 18 - (m.depression ?? 0) * 14 - (m.trauma ?? 0) * 12 - b.corruption * 0.25 - Math.max(0, b.panic - 50) * 0.3 - ((m.attack ?? 0) > 0 ? 12 : 0)));
  }

  private step(dt: number, p: Player) {
    const b = p.body;
    // it takes a knock now and then while you run; every bite and gulp lands with a bump
    if (p.running && (p.speed ?? 0) > 0.5) { this.runT -= dt; if (this.runT <= 0) { this.runT = 0.42; this.bars.kick((Math.random() - 0.5) * 1.5, -1.6); } }
    if (this.jar.lidV < this.lastLidV - 12) this.bars.kick((Math.random() - 0.5) * 3, -5);
    this.lastLidV = this.jar.lidV;
    // the fluid slops as you start, stop and turn
    const ax = (p.vx ?? 0) - this.lastV.x, az = (p.vz ?? 0) - this.lastV.z;
    this.lastV.x = p.vx ?? 0; this.lastV.z = p.vz ?? 0;
    const yaw = G.pr?.yaw ?? 0;
    const sx = ax * Math.cos(yaw) - az * Math.sin(yaw);
    if (Math.abs(sx) > 0.05) this.bars.slop(-sx * 0.5);
    // the sims and the props
    const exertion = p.running ? 1 : (p.speed ?? 0) > 0.5 ? 0.3 : 0;
    if (p.running && Math.random() < dt * 4) this.lungs.sv += (Math.random() - 0.5) * 0.6;
    const want = this.down?.kind === 'lung' ? 1 : 0;
    this.lungs.squeeze += (want - this.lungs.squeeze) * Math.min(1, dt * 18);
    const ev = this.lungs.update(dt, p, exertion);
    if (ev === 'miss') G.audio?.ui?.('band_tick', 0.25);
    if (ev === 'end') this.pumpEnded(p);
    if (this.jar.update(dt, p) === 'gurgle') G.audio?.ui?.('bh_gurgle', 0.4);
    this.applyBody(dt, p);
    this.watchWounds(p);
    // the vitals overlay: the heartbeat everything shares, the brain, the balloon
    const I = this.input, L = this.lungs;
    I.hp = b.health; I.blood = b.blood; I.bleed = b.bleedRate(); I.dead = b.dead;
    I.sick = Math.max(0, Math.min(1, (b.sickness - 20) / 70 + b.fever() * 0.6));
    I.corrupt = Math.max(0, Math.min(1, b.corruption / 80));
    I.sanity = this.sanity(p); I.panic = b.panic;
    I.bpm = b.dead ? 0 : (G.survival?.mind?.bpm ?? 70 + b.panic * 0.6) + exertion * 18;
    I.stamina = b.endurance; I.breath = L.s; I.air = (p as any).diveAir; I.tank = !!(p as any).diveTank; I.running = !!p.running && (p.speed ?? 0) > 0.5; I.moving = (p.speed ?? 0) > 0.3;
    I.pumping = L.pumping; I.pumpPos = L.pos; I.pumpFlash = L.flashT; I.pumpEnd = L.flashEnd; I.pumpGood = L.flashGood;
    this.vit.update(dt, I);
    this.bars.update(dt, { hp: b.health, st: I.stamina, mind: this.vit.sanityShown, food: 100 - b.hunger, water: 100 - b.thirst, bpm: I.bpm, bleed: I.bleed, panic: b.panic, dead: b.dead, air: I.air, pumping: L.pumping, pumpPos: L.pos, pumpFlash: L.flashT, pumpGood: L.flashGood, hover: this.hover.part });
    this.moodT -= dt; if (this.moodT <= 0) { this.moodT = 0.25; this.bars.setAils(this.ailsOf(p)); }
    for (const e of this.vit.events) G.audio?.ui?.(e === 'pop' ? 'hud_pop' : e === 'stall' ? 'hud_valve' : 'hud_wheeze', e === 'pop' ? 0.5 : 0.25);
    this.vit.events.length = 0;
  }

  /** what the objects do back to the body */
  private applyBody(dt: number, p: Player) {
    const b = p.body;
    if (b.dead) return;
    const L = this.lungs;
    // blood in the lungs leaves less room for air; over-full lungs burn stamina; at the limit you cough
    const cap = 1 - L.stain * 0.45;
    if (b.endurance > cap) b.endurance = Math.max(cap, b.endurance - dt * 0.2);
    if (p.running && L.strain > 0.55) b.endurance = Math.max(0, b.endurance - dt * 0.02 * (L.strain - 0.55) / 0.45);
    this.coughCd = Math.max(0, this.coughCd - dt);
    if (L.strain >= 0.99 && this.coughCd <= 0) { this.coughCd = 4; L.strain = 0.7; this.coughFx(p, L.cough(), 0.06); }
    else if (L.stain > 0.35 && this.coughCd <= 0 && Math.random() < dt * 0.05) { this.coughCd = 6; this.coughFx(p, L.cough(), 0.02); }
    // the stomach: poisoning and overfilling bring it back up
    const J = this.jar;
    if (J.vomitT < 0 && ((b.sickness > 55 && J.fill > 0.55 && Math.random() < dt / 30) || J.fill > 1.06)) this.vomit(p);
  }
  private coughFx(p: Player, blood: boolean, cost: number) {
    p.body.endurance = Math.max(0, p.body.endurance - cost);
    G.audio?.flat?.('cough', 'voice', 0.5, 0.9 + Math.random() * 0.2);
    shake(0.12, 0.2);
    bus.emit('cough', p, blood);
  }
  vomit(p: Player) {
    const b = p.body;
    this.jar.vomit();
    b.hunger = Math.min(100, b.hunger + 12 + this.jar.sed * 30);
    b.stuffed = 0;
    b.thirst = Math.min(100, b.thirst + 10);
    b.sickness = Math.max(0, b.sickness - 18);
    b.unhappy = Math.min(100, b.unhappy + 6);
    b.endurance = Math.max(0, b.endurance - 0.15);
    G.audio?.flat?.('bh_vomit', 'voice', 0.7);
    shake(0.35, 0.5);
    if (this.eat.active) this.eat.abort('retch');
    this.recent.length = 0;
    bus.emit('think', p, ['Hhgk— oh no. Oh no.', 'Everything came back up.', 'That was not food.'][Math.floor(Math.random() * 3)]);
    bus.emit('vomit', p);
  }

  private onPump(p: Player, r: PumpResult, wasOn: boolean) {
    const b = p.body;
    if (!wasOn) { this.pumpAttack = (ensureMind(b).attack ?? 0) > 0; G.audio?.ui?.('band_tick', 0.35); return; }
    if (r === 'cough') { this.coughFx(p, this.lungs.stain > 0, 0.02); b.panic = Math.min(100, b.panic + 2); return; }
    const q = r === 'perfect' ? 2 : 1;
    b.endurance = Math.min(1 - this.lungs.stain * 0.45, b.endurance + (q === 2 ? 0.055 : 0.032));
    breathHit(p, q);
    const combo = this.lungs.combo;
    G.audio?.ui?.(q === 2 ? 'bh_perfect' : 'bh_good', 0.35 + Math.min(0.2, combo * 0.02));
    G.audio?.flat?.(this.lungs.pos > 0.5 ? 'bh_in' : 'bh_out', 'voice', 0.35, 0.95 + Math.random() * 0.1);
  }
  private pumpEnded(p: Player) { breathDone(p, this.lungs.hits, this.pumpAttack); this.pumpAttack = false; }

  /** a treatment landed: sparks on the puncture, a rip of tape, the heart jolts */
  private watchWounds(p: Player) {
    for (const inj of p.body.allInjuries()) {
      const s = `${inj.bandage ? (inj.bandage.clean ? 'B' : 'b') : ''}${inj.stitched ? 'S' : ''}${inj.splinted ? 'P' : ''}${inj.disinfected > 0 ? 'D' : ''}${inj.foreign ? 'F' : ''}${inj.tq != null ? 'T' : ''}${inj.caut ? 'C' : ''}`;
      const prev = this.sig.get(inj.id);
      if (prev !== undefined && prev !== s && s.length >= prev.length - (prev.includes('F') && !s.includes('F') ? 1 : 0)) {
        G.audio?.ui?.(s.includes('B') && !prev.includes('B') ? 'bh_tape' : 'bh_squelch', 0.45);
        this.bars.kick(1.5, -2);
      }
      this.sig.set(inj.id, s);
    }
  }

  // =================================================================== layout
  private relayout() {
    this.touch = document.documentElement.classList.contains('nc-touch'); this.bars.layout(); const r = this.bars.rect; Object.assign(this.st.css, r);
    // what else is written in the top left keeps clear of it
    const S = document.documentElement.style; S.setProperty('--hud-tl-bottom', Math.round(r.y + r.h + (this.touch ? 40 : 8)) + 'px'); S.setProperty('--hud-tl-right', Math.round(r.x + r.w) + 'px');
  }

  // =================================================================== input
  private pickAt(cx: number, cy: number): Hover {
    if (!this.shown || this.st.fade < 0.5) return NONE;
    const a = this.bars.ailAt(cx, cy); if (a) return { kind: 'moodle', part: 'tray', key: `${a.name}|${a.desc}` };
    const k = this.bars.pick(cx, cy); return k ? { kind: OF[k], part: k === 'case' ? null : k, key: k } : NONE;
  }
  private setOver(on: boolean) {
    if (on === this.overUI) return;
    this.overUI = on;
    if (G.input) G.input.pointerOverUI = on;
    document.body.classList.toggle('bh-hover', on);
  }
  private onMove(e: PointerEvent) {
    if (this.down) { e.preventDefault(); e.stopPropagation(); return; }
    if (e.pointerType === 'touch') return;
    const h = this.pickAt(e.clientX, e.clientY);
    if (h.kind !== this.hover.kind || h.key !== this.hover.key) { this.hover = h; if (h.kind) this.pinT = 0; }
    this.setOver(!!h.kind);
  }
  private onDown(e: PointerEvent) {
    const h = this.pickAt(e.clientX, e.clientY); if (!h.kind) return;
    e.preventDefault(); e.stopPropagation();
    const p = G.local; if (!p) return;
    this.hover = h; this.down = { kind: h.kind, id: e.pointerId }; if (e.pointerType === 'touch') this.pinT = 3;
    this.bars.kick((Math.random() - 0.5) * 2, 3);
    if (h.kind === 'lung') this.pumpPress();
    else if (h.kind === 'brain') { this.vit.scare(0.3); G.audio?.ui?.('bh_squelch', 0.2); }
    else if (h.kind === 'jar') { this.jar.poke(); G.audio?.ui?.('bh_plop', 0.25); }
    else if (h.kind === 'console' || h.kind === 'moodle') this.down.check = true;
    else if (h.kind === 'pack') this.openPack();
    else if (h.kind === 'bag') {
      // the worst wound's next sensible treatment; with nothing to hand for it, the health check
      const inj = this.worstWound(p), best = inj && bestTreatment(inj, treatOptions(p, inj));
      if (best?.run) { best.run(); G.audio?.ui?.('bh_wrap', 0.35); } else if (inj) this.down.check = true; else { this.bars.kick(3, 2); G.audio?.ui?.('bh_plop', 0.25); }
    } else G.audio?.ui?.('band_tick', 0.2);
  }
  private worstWound(p: Player): Injury | null {
    const b = p.body;
    return b.allInjuries().filter((i) => i.type !== 'bruise').sort((a, c) => b.injuryBleed(c) - b.injuryBleed(a) || c.infection - a.infection || c.sev - a.sev)[0] ?? null;
  }
  private onUp(e: PointerEvent) {
    const d = this.down;
    if (!d || d.id !== e.pointerId) return;
    this.down = null;
    e.preventDefault(); e.stopPropagation();
    if (e.pointerType === 'touch') this.setOver(false);
    if (d.check && e.type === 'pointerup') healthView().toggle(true);
  }
  // =================================================================== free-floating type (no box), over the bars
  private setSay(html: string) {
    if (html === this.sayKey) return;
    this.sayKey = html;
    this.say.innerHTML = html;
    this.say.classList.toggle('on', !!html);
  }
  private line(title: string, color: number | null, ...rest: string[]) {
    return `<b${color != null ? ` style="color:${hex(color)}"` : ''}>${esc(title)}</b>` + rest.filter(Boolean).map((r) => `<br>${esc(r)}`).join('');
  }
  private updateSay(p: Player, _dt: number) {
    const r = this.bars.rect, left = Math.round(r.x + 6) + 'px', at = Math.round(r.y + r.h + 8) + 'px', S = this.say.style;
    if (S.left !== left) S.left = left; if (S.top !== at) S.top = at;
    const b = p.body, h = this.hover, T = this.touch;
    if (T && this.pinT <= 0 && !this.lungs.pumping) this.hover = NONE;
    let html = '';
    if (h.kind === 'bag') {
      const hp = Math.round(b.health), H = this.vit.heart, all = b.allInjuries().filter((q) => q.type !== 'bruise'), inj = this.worstWound(p), bits: string[] = [];
      const pump = b.dead ? 'stopped' : H.stutter > 0.4 ? 'stuttering' : hp < 35 ? 'weak and racing' : hp < 65 ? 'labouring' : 'strong';
      if (b.fever() > 0.15) bits.push('infected'); if (b.sickness > 20) bits.push('poisoned');
      const best = inj && bestTreatment(inj, treatOptions(p, inj)), r = inj ? b.injuryBleed(inj) : 0, t = inj ? woundTitle(inj).split(' · ') : [];
      html = this.line(`Health ${hp}  ·  heart ${pump}`, hp < 30 || r > 0.15 ? 0xff6a5a : null, `blood ${Math.round(b.blood)}%${bits.length ? '  ·  ' + bits.join(', ') : ''}${all.length > 1 ? `  ·  ${all.length} wounds` : ''}`,
        inj ? `${t[0]}, ${t[1].toLowerCase()}${r > 0.5 ? ', pouring' : r > 0.15 ? ', bleeding' : r > 0.01 ? ', oozing' : inj.infection > 0.15 ? ', infected' : ''}${best?.run ? `  ·  ${best.label.toLowerCase()}` : ''}` : '');
    } else if (h.kind === 'lung') {
      const st = Math.round(b.endurance * 100);
      html = this.lungs.pumping
        ? this.line('Breathe', 0x9ad8ff, 'as the float meets each lit end', this.lungs.combo > 1 ? `${this.lungs.combo} in a row` : '')
        : this.line(`Air ${st}%`, st < 15 ? 0xff8a6a : null, st < 15 ? 'spent: stop running and catch your breath' : p.running ? 'running uses it up' : this.lungs.stain > 0.05 ? 'blood in the lungs: cough it up' : 'it fills back up while you walk or rest', `H${T ? ' or a thumb' : ''}: breathe on the beat`);
    } else if (h.kind === 'jar') {
      const hu = b.hunger, th = b.thirst;
      const bits = [`water ${th < 20 ? 'fine' : th < 45 ? 'low' : th < 70 ? 'thirsty' : 'parched'}`];
      if (b.sickness > 20) bits.push('nauseous');
      if (this.recent.length) bits.push('in it: ' + this.recent.join(', '));
      if (this.jar.acid > 0.32) bits.push('acid rising');
      if (this.jar.poisoned) bits.push('cracked');
      html = this.line(`Food ${Math.round(100 - hu)}  ·  ${hu < 15 ? 'full' : hu < 30 ? 'fed' : hu < 50 ? 'peckish' : hu < 75 ? 'hungry' : 'starving'}${this.jar.canEat() ? '' : '  ·  no room for more'}`, hu > 70 || th > 70 ? 0xffb46a : null, bits.join('  ·  '));
    } else if (h.kind === 'brain') {
      const s = Math.round(this.sanity(p));
      const word = s > 85 ? 'steady' : s > 65 ? 'uneasy' : s > 45 ? 'frayed' : s > 25 ? 'unravelling' : 'breaking';
      const m: any = (b as any).mind || {};
      const pn = b.panic > 75 ? 'terrified' : b.panic > 50 ? 'panicking' : b.panic > 25 ? 'on edge' : 'calm';
      html = this.line(`Mind ${s}  ·  ${word}`, s < 30 ? 0xc8a0ff : null, `${pn}  ·  pulse ${Math.round(this.vit.heart.rate)}${(m.attack ?? 0) > 0 ? '  ·  panic attack' : ''}`, b.panic > 30 || s < 50 ? `light, people and slow breathing help${T ? '' : '  ·  H'}` : '');
    } else if (h.kind === 'moodle') {
      const [name, desc] = h.key.split('|'); html = this.line(name, null, desc);
    }
    if (!html) {
      // nothing hovered: the watch's note types out here, or the pump's beat while you breathe
      // (the watch's notes no longer type out on the HUD: the wrist chimes, Tab reads them)
      if (this.lungs.pumping) html = this.line('Breathe', 0x9ad8ff, `${T ? 'PUMP' : 'H'} as the float meets each lit end`);
    }
    this.setSay(html);
  }
}

let probe: HTMLDivElement | null = null;
/** CSS safe-area inset in px */
function safe(side: 'left' | 'top'): number {
  if (!probe) {
    probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) 0 0 env(safe-area-inset-left,0px)';
    document.body.appendChild(probe);
  }
  const cs = getComputedStyle(probe);
  return parseFloat(side === 'left' ? cs.paddingLeft : cs.paddingTop) || 0;
}
