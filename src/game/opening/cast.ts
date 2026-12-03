// The inhabitants on the opening's sets (./film.ts, ./reel.ts): each built from its species module the first time a
// shot wants it (a dynamic import: the title never pays for them otherwise), its shaders compiled at once, and posed by
// the shot's own clock. Their gallery posers walk circles round where they first stood, so the ones that do stand
// inside a holder the shot moves; the Worm Train's head follows the shot's own path (poseWormTrainAt).
import * as THREE from 'three';
import { G } from '../G';

export interface Actor { root: THREE.Object3D; pose: (t: number, dt: number, ...a: (string | number)[]) => void }
export type CastKey = 'stalker' | 'unclaimed' | 'worm' | 'wolf' | 'lifeguard';
const cast = new Map<string, Actor>();
const building = new Map<string, Promise<Actor | null>>();

export function actor(k: CastKey): Actor | null { return cast.get(k) ?? null; }
export function castReady(k: CastKey) { return cast.has(k); }
/** build it (once); resolves with it, or null when it could not be made */
export function summon(k: CastKey, cam: THREE.Camera): Promise<Actor | null> {
  const have = cast.get(k);
  if (have) return Promise.resolve(have);
  let p = building.get(k);
  if (!p) { p = make(k, cam); building.set(k, p); }
  return p;
}
async function make(k: CastKey, cam: THREE.Camera): Promise<Actor | null> {
  const pr = G.pr;
  try {
    let a: Actor | null = null;
    if (k === 'stalker') {
      const m = await import('../../creatures/species/stalker');
      const r = m.buildStalker();
      a = { root: r.root, pose: (t, dt, p = 'still', sp = 0) => m.poseStalker(r, t, dt, p as never, { speed: sp as number }) };
    } else if (k === 'unclaimed') {
      const m = await import('../../creatures/species/unclaimed');
      const r = m.buildUnclaimed();
      const hold = new THREE.Group(); hold.add(r.root);
      a = { root: hold, pose: (t, dt, p = 'idle') => m.poseUnclaimed(r, t, dt, p as never) };
    } else if (k === 'worm') {
      const m = await import('../../creatures/species/worm_train');
      const r = m.buildWormTrain(false);
      // the head's path is the shot's: x along the track, running east
      a = { root: r.root, pose: (t, dt, x = 0, z = 0, sp = 0) => m.poseWormTrainAt(r, t, dt, x as number, z as number, 0, sp as number) };
    } else if (k === 'wolf') {
      const m = await import('../../creatures/species/gaunt_wolf');
      const r = m.buildGauntWolf();
      a = { root: r.root, pose: (t, dt, p = 'idle', sp = 0) => m.poseGauntWolf(r, t, dt, p as never, { speed: sp as number }) };
    } else if (k === 'lifeguard') {
      await import('../../creatures/species/lifeguard');
      const R = await import('../../creatures/registry');
      const s = R.species('lifeguard') as { build: () => { root: THREE.Object3D }; animateGallery?: (r: unknown, t: number) => void } | undefined;
      if (s) { const r = s.build(); const hold = new THREE.Group(); hold.add(r.root); a = { root: hold, pose: (t) => s.animateGallery?.(r, t) }; }
    }
    if (!a) return null;
    // skinned and posed far from their bind pose: never culled on a stale bound
    a.root.traverse((o) => { o.frustumCulled = false; });
    pr.scene.add(a.root);
    try { a.pose(0, 0.016); pr.renderer.compile(a.root, cam); } catch { /* compiled when it draws */ }
    a.root.visible = false;
    cast.set(k, a);
    return a;
  } catch (e) { console.warn('opening: inhabitant', k, e); return null; }
}
/** every one of them out of sight (each shot shows its own) */
export function hideCast() { for (const a of cast.values()) a.root.visible = false; }
/** gone with the sets */
export function disposeCast() {
  for (const a of cast.values()) { a.root.removeFromParent(); }
  cast.clear(); building.clear();
}
export const castList = () => [...cast.keys()];
