// THE LEDGER EYE (round 50, the skill tree's OPTICS): with it fitted a price hangs over every valuable lying in sight. It
// prices what the press would pay (src/game/debt/values.ts). Drawn as the same floating numbers building uses.
import * as THREE from 'three';
import { G } from '../G';
import { itemValue } from '../debt/values';
import { itemDef } from '../../items/item';
import { floorItemsNear } from '../../items/worldItems';
import { lineOfSight } from '../../world/collision';
import { limbDoes } from '../../survival/limbDo';
import { fpBlend } from '../../fp/fp';
import { doing } from '../research';
import type { Player } from '../../entities/player';
import '../../build/bp/tray.css';

doing('optics');
const R = 9, MAX = 14, _v = new THREE.Vector3();
let host: HTMLDivElement | null = null, t = 0; const tags = new Map<number, { el: HTMLDivElement; x: number; y: number; z: number; v: number; on: boolean }>();
/** what the eye has a price for, from where the unit stands */
export function priced(p: Player): { uid: number; x: number; y: number; z: number; v: number }[] {
  if (!limbDoes(p, 'ledger_optic')) return [];
  const z = G.getZone(p.zoneKey);
  return floorItemsNear(z, p.x, p.z, R).filter((w) => (itemDef(w.item.key).tags || []).includes('valuable') && lineOfSight(z, p.x, p.z, w.x, w.z))
    .map((w) => ({ uid: w.item.uid, x: w.x, y: (w.y ?? 0) + 0.55, z: w.z, v: itemValue(w.item) })).sort((a, b) => b.v - a.v).slice(0, MAX);
}
export function opticStep(p: Player, dt: number) {
  if ((t -= dt) <= 0) {
    t = 0.35; const l = fpBlend() < 0.05 && !p.body.dead ? priced(p) : []; for (const q of tags.values()) q.on = false;
    for (const q of l) {
      let e = tags.get(q.uid);
      if (!e) { if (!host) { host = document.createElement('div'); host.className = 'bp-world'; document.body.appendChild(host); } const el = document.createElement('div'); el.className = 'bp-n gold'; host.appendChild(el); tags.set(q.uid, (e = { el, ...q, on: true })); }
      Object.assign(e, q, { on: true }); const s = '$' + q.v; if (e.el.textContent !== s) e.el.textContent = s;
    }
    for (const [k, e] of tags) if (!e.on) { e.el.remove(); tags.delete(k); }
  }
  for (const e of tags.values()) { const s = G.pr.worldToScreen(_v.set(e.x, e.y + Math.sin(G.time * 2 + e.x) * 0.03, e.z)); e.el.style.transform = `translate(${Math.round(s.x)}px, ${Math.round(s.y)}px) translate(-50%, -100%)`; }
}
