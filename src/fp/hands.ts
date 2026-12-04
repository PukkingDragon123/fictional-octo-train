// First-person arms and hands, shared by every close-up (backpack, eating, inspection, bench, cooking,
// surgery, the intro, the wrist terminal). They are the unit's OWN arm: a HumanRig
// (src/entities/humanRig.ts) dressed in the unit's outfit and painted by its paint pipeline at the
// finest level (the hd page: the sleeve and its cuff, the glove's seams, skin, fingers), of which
// only the forearm, the hand and the upper arm are kept: every other bone folds to a point at the
// shoulder, out of the frame. The rig's own bones are posed by the same API the close-ups call.
//
// The hand itself is src/fp/handRig.ts: five gloved (or bare) fingers of three phalanges, an opposable
// thumb, grip poses fitted to what they hold, eased blends, idle life and fingers that trail the hand.
// The rig's own mitten hand folds away; the rig keeps the sleeve, the forearm and the glove's cuff.
//
// Space: the elbow is the root's origin and the forearm runs up local +Y to the
// wrist (0.26 m); fingers continue along +Y; the palm faces +Z, the thumb is at +X. A left arm is a
// mirrored right arm. Fingers curl toward +Z. `grip` follows the pose (the centre of a fist round a
// handle, between the pads in a pinch, on the fingertip when pointing): aim it at the held point.
// The upper arm runs from the elbow back to a shoulder below and beside the
// camera, so an arm always leaves the frame at the bottom edge: no hand floats.
import * as THREE from 'three';
import { G } from '../game/G';
import { HumanRig, normalizeAppearance, type Appearance, type Outfit } from '../entities/humanRig';
import { worldMaterial } from '../gfx/materials';
import { dressOf } from '../entities/gg/spec';
import { cosmeticOutfit } from '../entities/cosmetics3d';
import { HandRig, HAND_POSES, type HandLook, type HandPose, type PoseDef } from './handRig';
export { HAND_POSES, gripFor, type HandPose, type PoseDef } from './handRig';

const FOREARM = 0.26;
/** where the shoulder sits in the camera's own space (x is mirrored for the left arm): well outside the frame */
const SHOULDER = new THREE.Vector3(0.17, -0.25, -0.2);
/** the rig's hanging left arm turned into this space: forearm up +Y, palm (the rig's -X) to +Z, thumb (+Z) to -X */
const ALIGN = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, -1, 0), new THREE.Vector3(-1, 0, 0)));
const TINY = 1e-4;

// ---------------------------------------------------------------- the arm
export interface FpArm {
  root: THREE.Group;
  /** the wrist joint: rotate it to bend the hand; devices strap on here */
  wrist: THREE.Group;
  palm: THREE.Group;
  /** where a held item sits (centre of a closed grip) */
  grip: THREE.Object3D;
  /** the index fingertip (for pressing buttons and scanners) */
  tip: THREE.Object3D;
  /** the thumb tip (fingerprint readers) */
  thumbTip: THREE.Object3D;
  /** ease toward a pose (instant snaps) */
  pose(p: HandPose | PoseDef, instant?: boolean): void;
  update(dt: number): void;
  setLook(o: { skin?: number; sleeve?: number | null; sleeveStyle?: 'long' | 'rolled' | 'none' }): void;
  /** fear tremor 0..1 */
  tremor: number;
  /** the camera the upper arm runs back toward (to a shoulder off-screen). undefined = the
   *  first-person overlay camera when the arm sits in the overlay scene; null = no upper arm */
  reach: THREE.Camera | null | undefined;
  dispose(): void;
}

export interface FpArmOpts { skin?: number; sleeve?: number | null; sleeveStyle?: 'long' | 'rolled' | 'none'; scale?: number }

export function fpArm(side: 'right' | 'left' = 'right', o: FpArmOpts = {}): FpArm {
  const p = G?.local as unknown as { app?: Partial<Appearance>; computeOutfit?: () => Outfit; worn?: Map<string, { key: string }> } | null;
  let app = normalizeAppearance({ ...(p?.app ?? {}), ...(o.skin != null ? { skin: o.skin } : {}) });
  let sleeve = o.sleeve === undefined ? 0xeeb415 : o.sleeve;
  let sleeveStyle: 'long' | 'rolled' | 'none' = o.sleeveStyle ?? (sleeve === null ? 'none' : 'long');
  /** the unit's clothes as they are (its suit, its gloves); a plain jumpsuit sleeve when there is no unit */
  const outfit = (): Outfit => {
    let out: Outfit = {};
    try { out = p?.computeOutfit?.() ?? {}; } catch { out = {}; }
    out = { ...out };
    if (sleeveStyle === 'none') { out.torso = { tex: 'c_bare', color: app.skin, sleeve: 'none' } as Outfit['torso']; out.torsoOuter = undefined; }
    else if (!out.torso) out.torso = { tex: 'c_uniform', color: sleeve ?? 0xeeb415, sleeve: sleeveStyle === 'rolled' ? 'short' : 'long' } as Outfit['torso'];
    // the debt band on the left wrist (the rig draws it when the hand is bare)
    if (side === 'left' && p?.worn && [...p.worn.values()].some((it) => /band/.test(it.key))) out.wrist = { tex: 'c_gloves', color: 0x8a8e94 } as Outfit['wrist'];
    return out;
  };
  // painted at four times the world's density (the weave, the seams, the cuff, the glove's grip at arm's length),
  // shaded smooth so the arm reads round; the screen's pixel filter stays as it is
  const rig = new HumanRig(app, worldMaterial({ noVis: true, noFog: true, noGrid: true }), { paint: 4 });
  rig.setOutfit(outfit());
  const rm = rig.material as THREE.MeshLambertMaterial;
  if ('flatShading' in rm) { rm.flatShading = false; rm.needsUpdate = true; }
  rig.root.traverse((ob) => { ob.castShadow = false; ob.frustumCulled = false; });

  const root = new THREE.Group(); root.name = 'fpArm:' + side;
  if (side === 'left') root.scale.x = -1;
  if (o.scale) root.scale.multiplyScalar(o.scale);
  // the rig's left arm (a mirrored root makes it the left hand again): its bones lifted out of the body
  const ua = rig.j.uarmL, fa = rig.j.farmL, ha = rig.j.handL;
  const handLen = ha.position.length() || 0.25, uaLen = fa.position.length() || 0.285;
  root.add(rig.root);
  root.add(fa); fa.position.set(0, 0, 0); fa.quaternion.copy(ALIGN);
  const wrist = new THREE.Group(); wrist.position.y = FOREARM; root.add(wrist);
  wrist.add(ha); ha.position.set(0, 0, 0); ha.quaternion.copy(ALIGN);
  // (the forearm is stretched a touch to the close-ups' 0.26 m)
  fa.scale.set(1, FOREARM / handLen, 1);
  root.add(ua);
  // the rest of the body folds to nothing where the rig's root is (kept at the shoulder, off the frame)
  rig.j.hips.scale.setScalar(TINY); rig.j.hips.position.set(0, 0, 0);
  const palm = new THREE.Group(); wrist.add(palm);
  const grip = new THREE.Object3D(); grip.position.set(0.002, 0.075, 0.032); palm.add(grip);
  const tip = new THREE.Object3D(); tip.position.set(0.028, 0.17, 0.004); palm.add(tip);
  const thumbTip = new THREE.Object3D(); thumbTip.position.set(0.05, 0.085, 0.03); palm.add(thumbTip);

  // the hand: the unit's glove (the suit's rubber, a rubber or work glove) or its bare skin; the rig's mitten folds away
  const lum = (c: number) => (((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) / 255;
  const lookOf = (): HandLook => {
    let h: { kind: string; col: number[] } | undefined;
    try { h = dressOf(cosmeticOutfit(outfit(), app), app, 0).hands; } catch { h = undefined; }
    if (h) return { kind: h.kind === 'hazmat' ? 'hazmat' : h.kind === 'rubber' ? 'rubber' : 'work', color: (h.col[0] << 16) | (h.col[1] << 8) | h.col[2] };
    // (a near-black "skin" is a glove: the intro's guard)
    return lum(app.skin as number) < 0.13 ? { kind: 'leather', color: app.skin as number } : { kind: 'bare', color: app.skin as number };
  };
  const hand = new HandRig(lookOf());
  palm.add(hand.group);
  ha.scale.setScalar(TINY);
  let tremT = Math.random() * 10;
  const sync = () => { grip.position.copy(hand.at); tip.position.copy(hand.tipPos); thumbTip.position.copy(hand.thumbPos); };

  const shoulder = new THREE.Vector3(), dir = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
  /** the upper arm from the elbow back to a shoulder just outside the camera's frame; the folded body sits there */
  function reachBack() {
    let cam = arm.reach;
    if (cam === undefined) {
      let top: THREE.Object3D = root;
      while (top.parent) top = top.parent;
      cam = G.pr && top === G.pr.overlayScene ? G.pr.overlayCamera : null;
    }
    if (!cam) {
      // no upper arm: it folds into the elbow, the body with it
      ua.position.set(0, 0, 0); ua.scale.setScalar(TINY); rig.root.position.set(0, 0, 0);
      return;
    }
    cam.updateMatrixWorld();
    root.updateWorldMatrix(true, false);
    shoulder.copy(SHOULDER);
    if (side === 'left') shoulder.x = -shoulder.x;
    root.worldToLocal(cam.localToWorld(shoulder));
    const len = shoulder.length();
    if (len < 1e-4) return;
    dir.copy(shoulder).divideScalar(len);
    // the upper arm bone runs down its -Y from the shoulder to the elbow (ALIGN turns that to +Y, q to the elbow)
    q.setFromUnitVectors(up, dir.negate());
    ua.quaternion.copy(q).multiply(ALIGN);
    ua.scale.setScalar(1);
    ua.scale.y = len / uaLen;
    ua.position.copy(shoulder);
    rig.root.position.copy(shoulder);
  }

  const arm: FpArm = {
    root, wrist, palm, grip, tip, thumbTip, tremor: 0, reach: undefined,
    pose(pd, instant) {
      hand.pose(typeof pd === 'string' ? HAND_POSES[pd] ?? HAND_POSES.relaxed : pd, instant);
      if (instant) sync();
    },
    update(dt) {
      tremT += dt;
      hand.tremor = arm.tremor;
      palm.updateWorldMatrix(true, false);
      hand.update(dt, palm.matrixWorld);
      sync();
      const tz = arm.tremor > 0.01 ? Math.sin(tremT * 23) * arm.tremor * 0.014 : 0;
      wrist.rotation.set(hand.wristFlex, 0, -hand.wristDev + tz);
      // (a new outfit or appearance puts the rig's bones back: keep its mitten folded)
      ha.scale.setScalar(TINY);
      reachBack();
    },
    setLook(l) {
      if (l.skin != null) app = normalizeAppearance({ ...app, skin: l.skin });
      if (l.sleeve !== undefined) { sleeve = l.sleeve; if (l.sleeve === null) sleeveStyle = 'none'; }
      if (l.sleeveStyle) sleeveStyle = l.sleeveStyle;
      // (a new appearance puts every bone back at its rest offset: fold the body and seat the lifted arm bones again,
      // or the hand drifts off the wrist and out of the shot)
      if (l.skin != null) { rig.setAppearance(app); fa.position.set(0, 0, 0); ha.position.set(0, 0, 0); rig.j.hips.position.set(0, 0, 0); }
      rig.setOutfit(outfit());
      hand.setLook(lookOf());
    },
    dispose() { hand.dispose(); rig.dispose(); root.removeFromParent(); },
  };
  arm.pose('relaxed', true);
  return arm;
}

/** both arms dressed for a survivor (skin tone, the jumpsuit's sleeves) */
export function fpArmsFor(p: { app?: { skin?: number; suit?: { sleeves?: string } } } | null | undefined, sleeveColor: number | null = 0xeeb415) {
  const skin = p?.app?.skin ?? 0xe8b98f;
  const sleeveStyle = sleeveColor === null ? 'none' : p?.app?.suit?.sleeves === 'rolled' ? 'rolled' : 'long';
  return { right: fpArm('right', { skin, sleeve: sleeveColor, sleeveStyle }), left: fpArm('left', { skin, sleeve: sleeveColor, sleeveStyle }) };
}

/** a soft three-point rig for close-ups whose owner has no lights of its own (warm key, cool fill, rim) */
export function fpLightRig(key = 0xffe2c0, fill = 0x6c7a8c): THREE.Group {
  const g = new THREE.Group(); g.name = 'fpLights';
  g.add(new THREE.HemisphereLight(0xe8e0d0, 0x2a2420, 0.7));
  const k = new THREE.DirectionalLight(key, 1.6); k.position.set(0.6, 0.8, 0.5); g.add(k);
  const f = new THREE.DirectionalLight(fill, 0.5); f.position.set(-0.8, 0.1, 0.3); g.add(f);
  const r = new THREE.DirectionalLight(0xfff4e0, 0.9); r.position.set(-0.2, 0.6, -1); g.add(r);
  return g;
}
