// WHAT A MOVE IS (round 43, close up since round 47): one physical thing done with the mouse at a table. The table hands it
// the pointer, the hands, the camera and the sounds each frame; it keeps how well it went in `marks`.
import * as THREE from 'three';
import type { HandPose } from '../../fp/handRig';
import type { Move } from './kinds';
import type { SetUp } from './sets';
import type { Work } from './work';

/** where the eye goes: what it looks at (table space), from how far, tipped down and turned by so much; sx, sy put that
 *  point off the middle of the screen (in metres at that distance) */
export interface View { at: THREE.Vector3; d: number; pitch: number; yaw: number; sx?: number; sy?: number }
export interface Ctx {
  top: THREE.Group; set: SetUp; at: THREE.Vector3; t: number; dt: number; work: Work; main: string; out: string;
  /** the pointer on the plane the work lies in (table space), its speed, the button */
  p: THREE.Vector3; vx: number; vz: number; down: boolean; hit: boolean; up: boolean;
  /** has the player taken the tool up yet? until then it shows its own motion */
  taken: boolean;
  /** things that hang before the eye (the gauges): metres on a plane one metre away */
  hud: THREE.Group;
  /** the pointer on the plane through `at` (table space) that faces the eye; on the gauges' own plane */
  face(at: THREE.Vector3): THREE.Vector3; over(): THREE.Vector3;
  /** and on a level plane at this height */
  on(y: number): THREE.Vector3;
  /** 1, or more with the slower timing of the settings */
  ease: number;
  spark(p: THREE.Vector3, n: number, color: number, speed?: number): void; dust(p: THREE.Vector3, n: number, color: number, speed?: number): void;
  snd(k: string, v?: number): void; kick(v: number): void;
  /** the eye goes in on a blow and comes back; a clean hit: gold sparks and a glint at a point (table space) */
  punch(v: number): void; flash(p: THREE.Vector3, k?: number): void;
  hand(side: 1 | -1, p: THREE.Vector3, pose: HandPose, roll?: number): void;
  /** the hand closes exactly on `p` (table space): its grip, or its fingertips in a pinch; the arm comes from `from` (eye space) */
  hold(side: 1 | -1, p: THREE.Vector3, pose: HandPose, roll?: number, from?: [number, number, number]): void;
}
export abstract class Act {
  k = 0; done = false; marks: number[] = []; g = new THREE.Group(); protected t = 0;
  /** where a sure hand would have the pointer now, and whether it presses (what plays the moves in the checks) */
  sure: { p: THREE.Vector3; over?: boolean; down: boolean } | null = null;
  constructor(public move: Move) {}
  /** how well it went, 0..1 */
  get good() { return this.marks.length ? this.marks.reduce((a, b) => a + b, 0) / this.marks.length : 0.8; }
  abstract begin(c: Ctx): void;
  abstract step(c: Ctx): void;
  /** the eye for this move (none: the table's own) */
  view(_c: Ctx): View | null { return null; }
  /** put the table's own tools back */
  end(_c: Ctx) {}
}
