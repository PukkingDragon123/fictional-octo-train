// AN INHABITANT AT HOME (round 43): its own level, and it, alive in it. It wanders, stops, listens, and now and then it
// notices who is looking: turns, comes nearer, looms, and goes back to its business. One nobody has met is only a shape
// against the light at the back, breathing. Its photographs and pages are the screen's (./files.ts).
import * as THREE from 'three';
import { creatureFile, type CreatureCell } from '../../../game/archive';
import { file } from '../../../game/meridian';
import type { Beast, Kit } from './kit';
import { hash } from './live';
import { homeOf } from './habitats';
import { glow } from './stuff';
import type { Scene } from './scenes';

const P = Math.PI;
/** the one wild cell shows whichever of its animals was met */
export const liveKey = (c: CreatureCell) => (c.species === 'wild' ? Object.keys(file().seen).find((q) => q.startsWith('wild_')) ?? 'wild_halls_0' : c.species);
/** what grows out of the floor stands in it */
const SINK: Record<string, number> = { ht_manager: -1.25 };
/** what keeps off the ground, and how high */
const AIR: Record<string, number> = { lumenmoth: 1.1, bumble_bee: 1.0, queen_bee: 0.8, moon_wisp: 1.1, land_jelly: 0.7, balloon_puffer: 0.9, dp_fish_school: 0.9, dp_dolphin: 0.7, dp_angler: 0.8, tallow_pigeon: 0, yk_chochin: 0.9, yk_momen: 1.0, yk_tsurube: 1.0, bubble_mite: 0.6 };
/** what lies along the air is tipped up to be seen */
const TIP: Record<string, number> = { yk_momen: 0.8 };
/** what does not walk about: it turns, sways, reaches */
const STILL = /^(seated|still_life|chess_clock|chess_case|bacteria_mass|fungus_mind|mold_sponge|ht_manager|yk_mokumoku|yk_tsurube|yk_momen|carpet_grub|token_whelk|hollow|paper_grazer|dp_fish_school)$/;

function make(k: Kit, c: CreatureCell, sc: Scene) {
  const f = creatureFile(c.id)!, s = hash(c.id), key = liveKey(c), lift = AIR[c.species] ?? 0, R = (a: number, b: number) => a + (b - a) * Math.random();
  k.prac(-1.5, 2.3, 1.1, 0xffe6c4, f.met ? (c.species in TIP ? 0.4 : 1.5) : 0.02, 4.5);
  k.beast(key, { at: [0, -0.3], y: (SINK[c.species] ?? 0) + lift, hmax: c.threat >= 5 ? 3.3 : 2.5, wmax: 3.3 }, (b: Beast) => {
    // how near it is shot: a small thing from the floor, a great one from below, so that everything looms
    const h = Math.max(0.12, b.size.y), long = Math.max(b.size.x, b.size.z), m = Math.max(h, long * 0.8), sh = sc.shot!; const d = Math.max(1.5, Math.min(5.0, 0.9 + m * 1.95)); sh.d = d; sh.near = 1; sh.fov = 40; sh.y = lift + h * 0.55; sh.h = Math.max(0.22, lift + h * (h > 1.6 ? 0.3 : 0.62)); sh.z = -0.2; sh.yaw = 13; sh.side = -0.2; sh.up = 0.12; const y0 = b.g.position.y;
    if (!f.met) {
      // only its shape, and that it breathes
      const hz = glow(k, 0.05, Math.max(0.7, lift + h * 0.6), -1.35, Math.max(3.2, long * 2.4), Math.max(2.4, h * 2.2), 0x9ab4b8, 0.5), hm = hz.material as THREE.MeshBasicMaterial; k.tick((_d, t) => { hm.opacity = 0.42 + 0.08 * Math.sin(t * 0.7 + s * 9) + (Math.sin(t * 13 + s) > 0.985 ? -0.2 : 0); }); const dark = new THREE.MeshBasicMaterial({ color: 0x030405 }); dark.userData.own = true; b.g.traverse((q) => { const e = q as THREE.Mesh; if (e.isMesh) { e.material = dark; e.castShadow = false; } }); b.g.position.z = -0.7; b.g.rotation.y = 0.35; k.tick((_d, t) => { const u = Math.sin(t * 1.5) * 0.5 + 0.5; b.g.scale.set(1 + 0.012 * u, 1 + 0.03 * u, 1 + 0.02 * u); b.g.rotation.y = 0.35 + 0.05 * Math.sin(t * 0.23); }); return;
    }
    const still = STILL.test(c.species), near = Math.min(0.9, d * 0.24), span = still ? 0 : Math.min(1.25, d * 0.32), cam = (): number => Math.atan2(Math.sin(13 * P / 180) * d + 0.7 * d * 0.36 - b.g.position.x, d - b.g.position.z); let mode = 'look', left = 2.2, yaw = cam(), go = { x: 0, z: 0 }, lean = 0, seen = 0, cry = 0;
    /* it walks between the pinned pages and the tree, never behind either */ const xa = -span * (f.shots ? 0.5 : 1), xb = span * 0.42; const next = () => { if (seen >= 2 + (s > 0.5 ? 1 : 0)) { mode = 'come'; seen = 0; } else if (mode === 'walk' || still) { mode = 'stand'; left = R(1.2, 2.8); seen++; if (still) go = { x: R(-1, 1), z: 1 }; } else { mode = 'walk'; go = { x: R(xa, xb), z: R(-0.95, near * 0.4) }; if (Math.hypot(go.x - b.g.position.x, go.z - b.g.position.z) < (xb - xa) * 0.35) go.x = b.g.position.x > (xa + xb) / 2 ? xa : xb; } };
    k.tick((dt, t) => {
      const p = b.g.position; let want = yaw, v = 0; left -= dt;
      if (mode === 'walk' || mode === 'come') { const gx = mode === 'come' ? 0.1 : go.x, gz = mode === 'come' ? near : go.z, dx = gx - p.x, dz = gz - p.z, q = Math.hypot(dx, dz); if (q < 0.06 || (still && mode === 'come')) { if (mode === 'come') { mode = 'look'; left = R(2.6, 4); cry = 1; } else next(); } else { want = Math.atan2(dx, dz); v = Math.min(q / dt, Math.max(b.gait(true), 0.3 + Math.min(0.5, m * 0.16)) * (mode === 'come' ? 0.8 : 1)); const off = Math.abs(((want - yaw + P * 3) % (P * 2)) - P); if (off > 0.7) v *= 0.15; p.x += (dx / q) * v * dt; p.z += (dz / q) * v * dt; } }
      else if (mode === 'stand') { b.gait(false); want = yaw + Math.sin(t * 0.7 + s * 9) * 0.02; if (still) want = 0.3 + Math.sin(t * 0.4 + s * 9) * 0.5; if (left < 0) next(); }
      else { b.gait(false); want = cam(); if (cry && left < 2.4) { cry = 0; k.snd('mn_creak', 0.12, 0.6 + s * 0.5); } if (left < 0) next(); }
      const dy = ((want - yaw + P * 3) % (P * 2)) - P; yaw += Math.sign(dy) * Math.min(Math.abs(dy), dt * (mode === 'look' ? 2.4 : 3.2)); b.g.rotation.y = yaw; lean += ((mode === 'look' ? 1 : 0) - lean) * (1 - Math.exp(-2.2 * dt));
      // it leans in; what flies bobs, what stands breathes
      b.g.rotation.x = (TIP[c.species] ?? 0) * (1 + 0.12 * Math.sin(t * 0.6)) + lean * 0.09; b.g.scale.setScalar(1 + lean * 0.05); p.y = y0 + (lift ? Math.sin(t * 1.6 + s * 9) * 0.07 : 0); if (still && !lift) b.g.scale.y *= 1 + 0.015 * Math.sin(t * 1.4);
    });
  });
}
const memo = new Map<string, Scene>();
export function creatureScene(c: CreatureCell): Scene { let s = memo.get(c.id); if (s) return s; const n: Scene = (s = { place: homeOf(c.species), shot: { side: -0.2, rise: 0, calm: true }, make: (k) => make(k, c, n) }); memo.set(c.id, s); return s; }
