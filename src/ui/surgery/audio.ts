// Sound for the operating table: the cyber keys (cy_*) and this theatre's own
// (straps, body thuds, turret clunks, relays, keys, rockers, the lever's
// ratchet, bone) through the game's AudioContext when one exists, or a private
// one in the menus. All of them are recordings (src/audio/samples.ts).
// Loops (servo whine, drill, saw, torch, room hum) are seamless voices whose
// volume and pitch follow the machines frame by frame (csfxVoice).
import { G } from '../../game/G';
import { sampleInfo, sampleBuffer, sampleReady } from '../../audio/samples';

/** every sampled key the theatre plays: decoded as soon as it has a context */
const THEATRE = ['sg_strap', 'sg_thud', 'sg_clunk', 'sg_lamp', 'sg_key', 'sg_rocker', 'sg_lever', 'sg_bone', 'sg_buzzer', 'sg_squelch',
  'cy_clank', 'cy_squeal', 'cy_servo', 'cy_saw', 'cy_splat', 'cy_spark', 'cy_bolt', 'cy_hiss', 'cy_beep', 'cy_rip', 'cy_powerdown', 'cy_powerup', 'cy_thunk',
  'sg_loop_whine', 'sg_loop_drill', 'sg_loop_saw', 'sg_loop_weld', 'sg_loop_hum'];
let warmed: BaseAudioContext | null = null;
function warm(c: BaseAudioContext) {
  if (warmed === c) return;
  warmed = c;
  for (const k of THEATRE) for (let v = 0; v < (sampleInfo(k)?.files.length ?? 0); v++) void sampleReady(c, k, v);
}
function playBuf(c: AudioContext, b: AudioBuffer, vol: number, rate: number) {
  const src = c.createBufferSource(); src.buffer = b; src.playbackRate.value = rate * (0.97 + Math.random() * 0.06);
  const g = c.createGain(); g.gain.value = vol;
  src.connect(g); g.connect(c.destination);
  src.start();
  src.onended = () => { src.disconnect(); g.disconnect(); };
  return src;
}

let own: AudioContext | null = null;
function ctx(): AudioContext | null {
  const gc = (G as any)?.audio?.ctx as AudioContext | undefined;
  if (gc) { warm(gc); return gc; }
  if (!own) {
    try { const AC: typeof AudioContext = (window as any).AudioContext || (window as any).webkitAudioContext; own = AC ? new AC() : null; } catch { own = null; }
  }
  if (own && own.state === 'suspended') own.resume().catch(() => { /* needs a gesture */ });
  if (own) warm(own);
  return own;
}
/** call from a user gesture so a private context can start */
export function audioKick() { ctx(); }

/** one-shot */
export function csfx(key: string, vol = 0.7, rate = 1) {
  const c = ctx(); if (!c) return null;
  const si = sampleInfo(key); if (!si) return null;
  const v = Math.floor(Math.random() * si.files.length);
  const sb = sampleBuffer(c, key, v);
  if (sb) return playBuf(c, sb, vol * si.gain, rate * si.rate);
  const t0 = performance.now();
  void sampleReady(c, key, v).then((b) => { if (b && performance.now() - t0 < 300) playBuf(c, b, vol * si.gain, rate * si.rate); });
  return null;
}

// ------------------------------------------------------------------ seamless loops
export type LoopName = 'whine' | 'drill' | 'saw' | 'weld' | 'hum';
export interface Voice { ok: boolean; set(vol: number, rate?: number): void; stop(): void }
/** a running loop whose level and pitch can be steered every frame */
export function csfxVoice(name: LoopName): Voice {
  const dead: Voice = { ok: false, set() {}, stop() {} };
  const c = ctx(), sk = 'sg_loop_' + name, si = sampleInfo(sk); if (!c || !si) return dead;
  const g = c.createGain(); g.gain.value = 0; g.connect(c.destination);
  let src: AudioBufferSourceNode | null = null, stopped = false, pitch = 1;
  const start = (b: AudioBuffer | null) => {
    if (!b || stopped) return;
    src = c.createBufferSource(); src.buffer = b; src.loop = true; src.playbackRate.value = pitch * si.rate;
    src.connect(g); src.start(0, Math.random() * b.duration * 0.9);
  };
  const have = sampleBuffer(c, sk, 0); if (have) start(have); else void sampleReady(c, sk, 0).then(start);
  return {
    ok: true,
    set(vol: number, rate = 1) {
      if (stopped) return;
      const t = c.currentTime;
      pitch = Math.max(0.25, rate);
      g.gain.setTargetAtTime(Math.max(0, vol) * si.gain, t, 0.04);
      src?.playbackRate.setTargetAtTime(pitch * si.rate, t, 0.05);
    },
    stop() {
      if (stopped) return; stopped = true;
      try { g.gain.setTargetAtTime(0, c.currentTime, 0.05); src?.stop(c.currentTime + 0.3); } catch { /* stopped */ }
      setTimeout(() => { try { src?.disconnect(); g.disconnect(); } catch { /* gone */ } }, 500);
    },
  };
}
