// THE SHOT (round 43, 49): where the camera stands for a scene that plays on the viewer's tube. The subject stands in the
// middle of the picture; the lens, the height and the side it is seen from are the scene's own.
import * as THREE from 'three';
import type { Shot } from './scenes';

export interface Pose { p: THREE.Vector3; yaw: number; pitch: number; roll: number; fov: number }
const D = Math.PI / 180;
/** the pose for a shot at a scene's origin */
export function pose(s: Shot, o: THREE.Vector3, aspect: number, out: Pose): Pose {
  const fov = s.fov ?? 38, tv = Math.tan((fov / 2) * D), d = (s.d ?? 4.5) * (s.near ?? 0.93) * 0.92, yaw = (s.yaw ?? 14) * D, up = s.up ?? 0.02, h = s.h ?? 1.42, x = s.x ?? 0, y = s.y ?? 1.02, z = s.z ?? 0, a = -yaw; // a: from -z, right is positive
  out.p.set(o.x + x - Math.sin(a) * d, o.y + h, o.z + z + Math.cos(a) * d); out.yaw = yaw; out.pitch = Math.atan2(y - h, d) - up * tv; out.roll = (s.roll ?? 0) * D; out.fov = fov; return out;
}
