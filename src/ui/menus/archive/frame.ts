// THE SHOT (round 43): where the camera stands for a scene. The subject is put in the left two thirds by turning a
// little away from it, so the passage on the right runs off behind the web; the lens and the height are the scene's own.
import * as THREE from 'three';
import type { Shot } from './scenes';

export interface Pose { p: THREE.Vector3; yaw: number; pitch: number; roll: number; fov: number; /** the lens slid down, so that the picture stands above the words: in half heights */ rise: number }
/** the lens' slide, as three.js knows it: a window onto the picture, lower by this much */
export function slide(c: THREE.PerspectiveCamera, rise: number) { c.view ??= { enabled: true, fullWidth: 1, fullHeight: 1, offsetX: 0, offsetY: 0, width: 1, height: 1 }; c.view.offsetY = rise / 2; }
/** how far up the picture has been slid now (what hangs from the camera hangs lower by it) */
export const slid = (c: THREE.PerspectiveCamera) => (c.view?.offsetY ?? 0) * 2;
const D = Math.PI / 180;
/** how much stands written at the foot of the picture (0..1): the more, the higher and the smaller the action */
export const words = { k: 0 };
/** the pose for a shot at a scene's origin; `aspect` narrower than the usual 16:9 steps back */
export function pose(s: Shot, o: THREE.Vector3, aspect: number, out: Pose): Pose {
  const fov = s.fov ?? 38, tv = Math.tan((fov / 2) * D), th = tv * aspect, wide = 16 / 9, wk = s.calm ? 0 : words.k, d = (s.d ?? 4.5) * (s.near ?? 0.93) * (1 + 0.1 * wk) * Math.max(1, Math.min(1.7, wide / aspect)), yaw = (s.yaw ?? 14) * D, side = aspect < 1.2 ? 0 : s.side ?? -0.36, up = s.up ?? 0.02, h = s.h ?? 1.42;
  const x = s.x ?? 0, y = s.y ?? 1.02, z = s.z ?? 0;
  // the subject lies `side` across: turned from the way the camera looks by this much
  const rel = Math.atan(side * th), a = -yaw + rel, L = d / Math.cos(rel); // a: from -z, right is positive
  out.p.set(o.x + x - Math.sin(a) * L, o.y + h, o.z + z + Math.cos(a) * L); out.yaw = yaw; out.pitch = Math.atan2(y - h, L) - up * tv; out.roll = (s.roll ?? 0) * D; out.fov = fov; out.rise = aspect < 1.2 ? 0 : (s.rise ?? 0.27) + 0.13 * wk; return out;
}
