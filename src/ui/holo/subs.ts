// Every line a character speaks, in the one subtitle strip at the foot of the picture (never in the world, never in a
// bubble), with an 8-bit voice (src/social: chipVoice, floatText). It sits over whatever is down there: the hotbar, the
// prompt over it, a notice, the answers to a question. Bus event 'subtitle' ({ who, text, dur?, style?, x?, y?, z?,
// voiced?, pid? }); a position only places the voice:
//   voss     Dr. Calder, in her own recorded voice
//   bailiff  the band, voiced here (cold, clipped; glitching when `leak`)
//   guard    condensed sign capitals
//   radio    a voice with no body
//   self     the survivor, out loud, in their own voice
//   pid      any other survivor by player id (co-op), in their voice
// Also the shared builders ui.ts uses for thoughts, speech and shouts.
import * as THREE from 'three';
import { G } from '../../game/G';
import { bus } from '../../core/events';
import { floatText } from '../../social/floatText';
import { playLine, voiceForStyle, voiceFromApp } from '../../social/chipVoice';
import { calderHas, calderSay, calderSpeaking } from '../../audio/calderVoice';

interface UiLike { bubbles: any[]; root: HTMLElement }
let uiRef: UiLike | null = null;

/** world position of the handler's projection, if the handler module exposes one */
function handlerPos(out: THREE.Vector3): boolean {
  const h: any = (G as any).handler;
  if (!h) return false;
  try {
    const p = h.worldPos?.() ?? h.pos ?? h.position ?? h.root?.position ?? h.group?.position ?? h.obj?.position ?? h.mesh?.position ?? h.rig?.root?.position;
    if (p && typeof p.x === 'number' && typeof p.z === 'number') {
      if (h.visible === false || h.active === false) return false;
      out.set(p.x, (typeof p.y === 'number' ? p.y : 0) + 2.15, p.z);
      return true;
    }
  } catch { /* ignore */ }
  return false;
}

// ------------------------------------------------------------------ builders (ui.ts)
/** a thought: soft slanted letters fading in */
export function scrawl(text: string, _cls = 'think'): HTMLDivElement { return floatText(text, { kind: 'think' }); }
/** speech: letters popping in on the voice's clock */
export function speech(text: string, _cls: string): HTMLDivElement { return floatText(text, { kind: 'say' }); }
/** shouting: big shaking letters */
export function shout(text: string): HTMLDivElement { return floatText(text, { kind: 'shout' }); }

/** a line from the radio, in a crackly voice */
export function radioLine(who: string, text: string, secs = 5) {
  // a voice with no body in the scene: low in the picture, like a film subtitle
  playLine(text, voiceForStyle('radio', who), null, { vol: 0.75 });
  G.audio?.ui?.('static_burst', 0.12);
  offscreen(floatText(text, { kind: 'radio', name: who || 'RADIO', life: secs }), secs);
}

let subHost: HTMLDivElement | null = null, seatT = 0;
/** what can stand at the foot of the picture, and has to stay clear */
const FOOT = '#hot12, .kh, .ntc.on, .cr-ask, .hm-opts, .hm-talk';
/** the strip over the highest of them that is under the middle of the picture */
function seat() {
  if (!subHost?.childElementCount) { clearInterval(seatT); seatT = 0; return; }
  const H = innerHeight, half = Math.min(380, innerWidth * 0.46), mid = innerWidth / 2, cine = document.body.classList.contains('noclip-cine'); let top = H - H * (cine ? 0.14 : 0.03);
  if (!cine) for (const e of document.querySelectorAll<HTMLElement>(FOOT)) { const r = e.getBoundingClientRect(); if (!r.height || r.top < H * 0.5 || r.right < mid - half || r.left > mid + half) continue; const s = getComputedStyle(e); if (s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05) top = Math.min(top, r.top - 8); }
  subHost.style.bottom = Math.round(H - top) + 'px';
}
/** a line in the strip, newest at the bottom: two at most, one while the drafting catalogue is under the picture */
export function offscreen(el: HTMLDivElement, secs: number) {
  if (!subHost || !subHost.isConnected) { subHost = document.createElement('div'); subHost.className = 'ft-subs'; subHost.setAttribute('aria-live', 'polite'); document.body.appendChild(subHost); }
  el.classList.add('offscreen'); subHost.appendChild(el); while (subHost.children.length > (document.body.classList.contains('bld-on') ? 1 : 2)) subHost.firstElementChild!.remove();
  seat(); seatT ||= window.setInterval(seat, 180); setTimeout(() => el.classList.add('out'), secs * 1000); setTimeout(() => el.remove(), secs * 1000 + 700);
}

// ------------------------------------------------------------------ the event
export function initSubtitles(ui: UiLike) {
  uiRef = ui;
  bus.on('subtitle', (s: any) => {
    if (!s || !s.text) return;
    const text = String(s.text);
    const who = String(s.who || '');
    let style: string = s.style || '';
    const speaker = s.pid ? G.players.get(String(s.pid)) : null;
    if (!style) style = speaker ? (speaker.isLocal ? 'self' : 'player') : /bailiff|band/i.test(who) ? 'bailiff' : /voss|sergeant|handler/i.test(who) ? 'voss' : /guard|officer|custody/i.test(who) ? 'guard' : who && G.local && who === G.local.name ? 'self' : 'radio';
    const secs = Number(s.dur) > 0 ? Number(s.dur) : 2.2 + text.length * 0.055;
    // a speaker position: feet (the handler) or already a head height (officers); text hangs just above the head
    let at: { x: number; y: number; z: number } | null = null;
    if (typeof s.x === 'number' && typeof s.z === 'number') {
      let ground = 0;
      try { ground = Number(G.zone?.heightAt?.(Math.floor(s.x), Math.floor(s.z))) || 0; } catch { /* no zone */ }
      const y = typeof s.y === 'number' ? s.y : ground;
      at = { x: s.x, y: y - ground > 1.2 ? y + 0.15 : y + 2.15, z: s.z };
    }
    const push = (el: HTMLDivElement) => { if (!el.classList.contains('ft-mute')) offscreen(el, secs); };   // (the display rules, floatText.ts)
    switch (style) {
      case 'bailiff': {
        // the band on the wrist: a cold, clipped synthetic voice (glitching when it leaks)
        const p = G.local; if (!p) return;
        const leak = !!s.leak || s.voice === 'leak';
        if (!s.voiced) playLine(text, voiceForStyle(leak ? 'bailiff_leak' : 'bailiff'), null, { glitch: leak });
        for (const b of ui.bubbles) if (b.kind === 'bailiff') b.until = 0;
        push(floatText(text, { kind: 'bailiff', name: 'BAILIFF', life: secs }));
        break;
      }
      case 'radio':
        radioLine(who, text, secs);
        break;
      case 'tribe': {
        // a person of the rooms (src/tribes): their own voice from their face, their name on the line
        playLine(text, voiceFromApp(s.app || null, String(s.vid || who)), at ? { x: at.x, z: at.z } : null, { vol: 0.9 });
        push(floatText(text, { kind: 'say', name: who || undefined, tint: String(s.vid || who), life: secs }));
        break;
      }
      case 'self': case 'player': {
        const p = speaker || G.local;
        if (!p) return;
        for (const b of ui.bubbles) if (b.target === p && (b.kind === 'think' || b.kind === 'say')) b.until = 0;
        playLine(text, voiceFromApp(p.app, p.id), p.isLocal ? null : { x: p.x, z: p.z });
        push(floatText(text, { kind: 'say', name: p.isLocal ? undefined : p.name, tint: p.isLocal ? undefined : p.id, life: secs }));
        break;
      }
      case 'voss': case 'guard': default: {
        const isGuard = style === 'guard';
        const el = floatText(text, { kind: isGuard ? 'guard' : 'voss', name: isGuard ? (who && !/guard/i.test(who) ? who : '') || undefined : (who || 'DR. CALDER'), life: secs });
        // where is the speaker? given position, the handler's projection, or the band (the sergeant projects from it too)
        let target: any = at;
        if (!target && !isGuard) {
          const v = new THREE.Vector3();
          if (handlerPos(v)) target = { x: v.x, y: v.y, z: v.z };
        }
        // Dr. Calder speaks in her own recorded voice (src/audio/calderVoice.ts): already playing when her
        // line came through her radio, said here when it came straight down the bus; the grains otherwise
        const calder = !isGuard && /calder|^$/i.test(who);
        if (calder && calderSpeaking(text)) { /* her radio has it */ }
        else if (calder && calderHas(text)) calderSay(text, { vol: 0.95 });
        else playLine(text, voiceForStyle(isGuard ? 'guard' : 'voss', who), target ? { x: target.x, z: target.z } : null, { vol: isGuard ? 1 : 0.28 });
        push(el);
      }
    }
  });
}
