// The menus' sound kit: switches, keys, latches, the unit room's machinery and the creator's tools.
// Every kind plays a recording (src/audio: key 'mn_<kind>', loops 'mn_loop_<kind>', the room's air
// from the game's beds). Uses the game's AudioContext when one exists (so it follows the UI/master
// volume) and its own otherwise (the title before a game exists).
import { G } from '../../game/G';
import { sampleInfo, sampleBuffer, sampleReady, sampleFailed, preloadSamples } from '../../audio/samples';

export type Sfx = 'hover' | 'click' | 'confirm' | 'back' | 'type' | 'error' | 'boot' | 'tab' | 'toggle' | 'unlock' | 'open' | 'tick' | 'stamp' | 'shutter' | 'hum' | 'freeze'
  // the unit room (title / creator / press)
  | 'servo' | 'clamp' | 'slam' | 'squelch' | 'grind' | 'spark' | 'breaker' | 'press' | 'gear' | 'klaxon' | 'hiss' | 'buzz'
  // the pixel-art switchgear (btnKit / terminal): plate keys, rocker keys, the big levers, a keyboard clack
  | 'plate' | 'rocker' | 'lever' | 'key' | 'relay'
  // hanging signs and the gear works
  | 'creak' | 'chain' | 'ratchet'
  // the aluminium signs: a steel cable ticking in its clamp, a light panel knock
  | 'cable' | 'tink'
  // the operating tools and the creator's mini-games
  | 'saw' | 'slice' | 'zap' | 'thunk' | 'clip' | 'spray' | 'inject' | 'squeeze' | 'weld' | 'scan' | 'swap' | 'whoosh'
  | 'ding' | 'perfect' | 'flub' | 'scream' | 'crack' | 'beat' | 'hit' | 'miss' | 'boing' | 'gasp';

let own: AudioContext | null = null;
let gestureHooked = false;
const last: Record<string, number> = {};

function context(): AudioContext | null {
  const gc = (G as any)?.audio?.ctx as AudioContext | null | undefined;
  hookGestures();
  if (gc) return gc;
  if (!own) {
    try {
      const AC: typeof AudioContext = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!AC) return null;
      own = new AC({ latencyHint: 'interactive' });
    } catch { return null; }
  }
  return own;
}

/** resume suspended audio (ours and the game's) on real user gestures; mobile browsers only count touchend / pointerup / click / keydown, not pointerdown */
function hookGestures() {
  if (gestureHooked) return;
  gestureHooked = true;
  const run = () => {
    for (const c of [own, (G as any)?.audio?.ctx as AudioContext | null]) if (c && c.state !== 'running') c.resume().catch(() => {});
  };
  for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(ev, run, { capture: true });
}
hookGestures();

/** play a recorded sample (a random variant) into `dest`; false when the key has none or its file failed.
 *  A variant still decoding plays as soon as it is ready (if that is within 350 ms) */
function playSample(ctx: AudioContext, key: string, vol: number, o: { rate?: number; loop?: boolean; dest?: AudioNode; onSrc?: (s: AudioBufferSourceNode) => void } = {}): boolean {
  const s = sampleInfo(key);
  if (!s) return false;
  const v = Math.floor(Math.random() * s.files.length);
  if (sampleFailed(key, v)) return false;
  preloadSamples(ctx);
  const go = (buf: AudioBuffer | null) => {
    if (!buf) return;
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = !!o.loop;
    src.playbackRate.value = s.rate * (o.rate ?? 1) * (o.loop ? 1 : 1 + (Math.random() - 0.5) * (s.pv ?? 0.06));
    const g = ctx.createGain(); g.gain.value = vol * s.gain;
    src.connect(g); g.connect(o.dest ?? ctx.destination);
    src.start();
    o.onSrc?.(src);
  };
  const b = sampleBuffer(ctx, key, v);
  if (b) go(b);
  else { const t0 = performance.now(); void sampleReady(ctx, key, v).then((buf) => { if (o.loop || performance.now() - t0 < 350) go(buf); }); }
  return true;
}

function volume(): number {
  const v = (G as any)?.audio?.vol;
  if (v) return v.ui * v.master;
  try { const s = JSON.parse(localStorage.getItem('noclip.audio') || '{}'); return (s.ui ?? 0.6) * (s.master ?? 0.85); } catch { return 0.5; }
}

/** play a UI sound; cheap and throttled so hover sweeps never machine-gun */
export function sfx(kind: Sfx, vol = 1) {
  const now = performance.now();
  const gap = kind === 'hover' ? 45 : kind === 'type' || kind === 'tick' ? 28 : 20;
  if (now - (last[kind] || 0) < gap) return;
  last[kind] = now;
  const ctx = context();
  if (!ctx || ctx.state !== 'running') return;
  playSample(ctx, 'mn_' + kind, volume() * vol * 0.9);
}

// ---------------------------------------------------------------- held sounds (a saw running, a spray held down)
export type LoopKind = 'saw' | 'spray' | 'clipper' | 'laser' | 'weld' | 'scan' | 'motor';
export interface LoopSfx { set(level: number, pitch?: number): void; stop(): void }
/** a continuous tool sound; set(level 0..1, pitch ×) each frame, stop() when done */
const NO_LOOP: LoopSfx = { set() {}, stop() {} };
export function loopSfx(kind: LoopKind): LoopSfx {
  // the recorded loop: its gain follows the level, its rate the pitch
  const ctx = context();
  if (!ctx || ctx.state !== 'running') return NO_LOOP;
  const out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
  let src: AudioBufferSourceNode | null = null, dead = false;
  if (!playSample(ctx, 'mn_loop_' + kind, 1, { loop: true, dest: out, onSrc: (s) => { if (dead) { try { s.stop(); } catch { /* gone */ } } else src = s; } })) { out.disconnect(); return NO_LOOP; }
  return {
    set(l: number, pitch = 1) {
      const t = ctx.currentTime;
      out.gain.setTargetAtTime(volume() * Math.min(1, Math.max(0, l)) * 0.8, t, 0.04);
      if (src) src.playbackRate.setTargetAtTime(Math.max(0.3, pitch), t, 0.05);
    },
    stop() { dead = true; out.gain.setTargetAtTime(0, ctx.currentTime, 0.05); const s = src; setTimeout(() => { try { s?.stop(); out.disconnect(); } catch { /* gone */ } }, 400); },
  };
}

// ---------------------------------------------------------------- the unit room's air: the tubes' hum, distant drips
let amb: { nodes: AudioNode[]; timer: number; out: GainNode } | null = null;
/** start ('room') or stop (null) the menu ambience */
/** round 26: a recorded sample by its engine key (src/audio/sampleManifest.ts) at the UI volume; false when it has none */
export function sample(key: string, vol = 1, rate = 1): boolean {
  const ctx = context();
  if (!ctx || ctx.state !== 'running') return false;
  return playSample(ctx, key, volume() * vol * 0.9, { rate });
}
/** start ('room': the booth; 'hall': the title's derelict hall in the rain; 'map': the facility at night) or stop (null) the menu ambience */
export function ambience(kind: 'room' | 'hall' | 'map' | null) {
  if (amb) { clearTimeout(amb.timer); try { amb.out.gain.setTargetAtTime(0, amb.out.context.currentTime, 0.3); } catch { /* closed */ } const a = amb; setTimeout(() => a.nodes.forEach((n) => { try { (n as any).stop?.(); n.disconnect(); } catch { /* gone */ } }), 1500); amb = null; }
  if (!kind) return;
  const ctx = context();
  if (!ctx) return;
  const out = ctx.createGain();
  out.gain.value = 0;
  out.gain.setTargetAtTime(volume() * 0.9, ctx.currentTime + 0.1, 1.5);
  out.connect(ctx.destination);
  const nodes: AudioNode[] = [out];
  // the recorded air: the tubes' hum and the room's tone; drips somewhere behind the walls
  amb = { nodes, timer: 0, out };
  // a loop that finishes decoding after this ambience was stopped is stopped at once
  const keep = (src: AudioBufferSourceNode) => { if (amb?.out === out) nodes.push(src); else { try { src.stop(); } catch { /* gone */ } } };
  // round 26: the title's hall and the facility map: rain on tall windows, the tubes' hum, a low score, far thunder
  if (kind !== 'room' && playSample(ctx, kind === 'hall' ? 'intro_drops' : 'rain', kind === 'hall' ? 0.55 : 0.32, { loop: true, dest: out, onSrc: keep })) {
    playSample(ctx, 'hum_fluoro', kind === 'hall' ? 0.22 : 0.16, { loop: true, dest: out, onSrc: keep });
    playSample(ctx, kind === 'hall' ? 'mus_drone' : 'mus_pads', kind === 'hall' ? 0.34 : 0.22, { loop: true, dest: out, onSrc: keep });
    const far = () => { if (amb?.out !== out) return; playSample(ctx, Math.random() < 0.5 ? 'leviathan_rumble' : 'drip', 0.12 + Math.random() * 0.12, { dest: out, rate: 0.8 + Math.random() * 0.2 }); amb.timer = window.setTimeout(far, 7000 + Math.random() * 9000); };
    amb.timer = window.setTimeout(far, 4000);
    return;
  }
  if (playSample(ctx, 'hum_fluoro', 0.55, { loop: true, dest: out, onSrc: keep })) {
    playSample(ctx, 'obs_room_hum', 0.45, { loop: true, dest: out, onSrc: keep });
    const drip = () => { if (amb?.out !== out) return; playSample(ctx, 'drip', 0.25 + Math.random() * 0.2, { dest: out }); amb.timer = window.setTimeout(drip, 1800 + Math.random() * 5200); };
    amb.timer = window.setTimeout(drip, 2500);
  }
}
/** several recorded loops running together, each at its own loudness: mix() sets them (call it as the scene runs: a second and a
 *  half without a call and they fade, so nothing hums on behind a closed scene) */
export function bed(keys: string[]): { mix(v: number[]): void; stop(): void } {
  const ctx = context(); if (!ctx) return { mix: () => { /* no sound here */ }, stop: () => { /* nor here */ } };
  const out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination); const src: AudioBufferSourceNode[] = []; let dead = false, timer = 0, last = -1;
  const g = keys.map((k) => { const n = ctx.createGain(); n.gain.value = 0; n.connect(out); playSample(ctx, k, 1, { loop: true, dest: n, onSrc: (s) => { if (dead) { try { s.stop(); } catch { /* gone */ } } else src.push(s); } }); return n; });
  return {
    mix(v) { const t = ctx.currentTime; clearTimeout(timer); timer = window.setTimeout(() => { out.gain.setTargetAtTime(0, ctx.currentTime, 0.4); last = -1; }, 1500); if (last >= 0 && t - last < 0.25) return; last = t; out.gain.setTargetAtTime(volume(), t, 0.8); v.forEach((q, i) => g[i]?.gain.setTargetAtTime(q, t, 0.9)); },
    stop() { dead = true; clearTimeout(timer); out.gain.setTargetAtTime(0, ctx.currentTime, 0.3); setTimeout(() => { src.forEach((s) => { try { s.stop(); } catch { /* gone */ } }); out.disconnect(); }, 1500); },
  };
}
