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
import { CLIPS, IDLE_CLIPS, type ClipDef, type ClipKey } from './handClips';
import { fpClaim, fpGroup, fpRelease } from './fp';
import { makeItemMesh } from '../items/itemMeshes';
import { handPack, whenHands, handMat } from './handSkin';
export { HAND_POSES, gripFor, type HandPose, type PoseDef } from './handRig';
export { CLIPS, type ClipDef, type HandClip } from './handClips';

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
  /** gloves put on for a job over whatever the hands wear (null: off again) */
  wear(l: HandLook | null): void;
  setLook(o: { skin?: number; sleeve?: number | null; sleeveStyle?: 'long' | 'rolled' | 'none' }): void;
  /** fear tremor 0..1 */
  tremor: number;
  /** play a move (src/fp/handClips.ts): the arm leaves its owner's hold for it and eases back after.
   *  phase starts it that far in (a negative phase waits); speed scales its time */
  play(clip: string | ClipDef, o?: { loop?: boolean; speed?: number; phase?: number }): boolean;
  /** end the move now (it eases back to its owner) */
  stop(): void;
  /** the move playing (null when none) */
  readonly playing: string | null;
  /** dev: hold the move at a time (null runs it on) */
  freeze(t: number | null): void;
  /** the arm's own fidgets when it rests (on by default; scripted scenes turn them off) */
  idle: boolean;
  /** the hand itself (its look can be set apart from the unit's, e.g. a bare hand for a close-up) */
  readonly hand: HandRig;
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
  const suitCol = () => { const o = outfit(), t = (o.torsoOuter ?? o.torso) as { color?: number } | undefined; return t?.color ?? 0xeeb415; };
  const lookOf = (): HandLook => {
    let h: { kind: string; col: number[] } | undefined;
    try { h = dressOf(cosmeticOutfit(outfit(), app), app, 0).hands; } catch { h = undefined; }
    if (h) return { kind: h.kind === 'hazmat' ? 'hazmat' : h.kind === 'rubber' ? 'rubber' : 'work', color: (h.col[0] << 16) | (h.col[1] << 8) | h.col[2], suit: h.kind === 'hazmat' ? suitCol() : undefined };
    // (a near-black "skin" is a glove: the intro's guard)
    return lum(app.skin as number) < 0.13 ? { kind: 'leather', color: app.skin as number } : { kind: 'bare', color: app.skin as number };
  };
  const hand = new HandRig(lookOf());
  palm.add(hand.group);
  ha.scale.setScalar(TINY);
  let tremT = Math.random() * 10;
  /** the suit's sleeve (or the bare forearm) as it is modelled, in place of the rig's: only for a plain suit or no sleeve at all */
  const cloth = new THREE.Mesh(); cloth.name = 'fpSleeve'; cloth.visible = false; cloth.frustumCulled = false; root.add(cloth); let gloves: HandLook | null = null, dead = false;
  function dressArm() {
    const p = handPack(); if (!p) return; const o = outfit(), t = (o.torsoOuter ?? o.torso) as { tex?: string; sleeve?: string } | undefined, long = t?.sleeve === 'long' && /uniform|hazmat|suit|coverall|jump/.test(t.tex ?? ''), bare = t?.sleeve === 'none' || t?.sleeve === 'short';
    cloth.visible = long || bare; fa.scale.set(cloth.visible ? TINY : 1, cloth.visible ? TINY : FOREARM / handLen, cloth.visible ? TINY : 1); if (!cloth.visible) return;
    cloth.geometry = long ? p.geo.sleeve : p.geo.arm; cloth.material = long ? handMat(p, 'sleeve', suitCol()) : handMat(p, 'arm', app.skin as number);
  }
  if (handPack()) dressArm(); else void whenHands().then(() => { if (!dead) dressArm(); });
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

  // ---------------------------------------------------------------- moves (clips)
  const resolve = (pd: HandPose | PoseDef) => (typeof pd === 'string' ? HAND_POSES[pd] ?? HAND_POSES.relaxed : pd);
  const mx = side === 'left' ? -1 : 1;
  let want: HandPose | PoseDef = 'relaxed', idleClock = 0, idleNext = 6 + Math.random() * 8;
  const C = {
    def: null as ClipDef | null, name: null as string | null, t: 0, prevT: -1, mix: 0, out: false, loop: false, speed: 1,
    frz: null as number | null, sh: new THREE.Vector3(), sv: new THREE.Vector3(), sa: new THREE.Vector3(), sn: new THREE.Vector3(), w: [0, 0] as [number, number],
  };
  const baseP = new THREE.Vector3(), baseQ = new THREE.Quaternion(), outP = new THREE.Vector3(), outQ = new THREE.Quaternion();
  const bh = new THREE.Vector3(), ba = new THREE.Vector3(), bn = new THREE.Vector3();
  const _p = new THREE.Vector3(), _a = new THREE.Vector3(), _n = new THREE.Vector3(), _x = new THREE.Vector3(), _w = new THREE.Vector3(), _w2 = new THREE.Vector3();
  const _qc = new THREE.Quaternion(), _qp = new THREE.Quaternion(), _mb = new THREE.Matrix4();
  let outSet = false, breathT = Math.random() * 10;
  function camFor(): THREE.Camera | null {
    if (arm.reach !== undefined) return arm.reach;
    let top: THREE.Object3D = root;
    while (top.parent) top = top.parent;
    return G.pr && top === G.pr.overlayScene ? G.pr.overlayCamera : null;
  }
  const toCanon = (v: THREE.Vector3) => { v.x *= mx; return v; };
  /** where the owner holds the arm this frame, in the eye's space (a right arm's) */
  function readBase(cam: THREE.Camera) {
    root.updateMatrixWorld(true);
    cam.updateMatrixWorld();
    toCanon(cam.worldToLocal(grip.getWorldPosition(bh)));
    _qc.copy(cam.getWorldQuaternion(_qp)).invert().multiply(root.getWorldQuaternion(_qp));
    toCanon(ba.set(0, 1, 0).applyQuaternion(_qc));
    toCanon(bn.set(0, 0, 1).applyQuaternion(_qc));
  }
  const EASE: Record<string, (u: number) => number> = {
    io: (u) => u * u * (3 - 2 * u), in: (u) => Math.pow(u, 2.2), out: (u) => 1 - (1 - u) * (1 - u), lin: (u) => u,
  };
  /** one channel of the clip at time t: the keys that set it, from the base value at 0 */
  function track(def: ClipDef, ch: 'h' | 'n' | 'a' | 'w', base: number[], t: number, out: number[]) {
    const ks = def.keys.filter((k) => k[ch] !== undefined);
    const pts: { t: number; v: number[]; e?: string }[] = [];
    if (!ks.length || ks[0].t > 0) pts.push({ t: 0, v: base });
    for (const k of ks) pts.push({ t: k.t, v: k[ch] as number[], e: k.e });
    const n = base.length;
    if (t <= pts[0].t || pts.length === 1) { for (let i = 0; i < n; i++) out[i] = pts[0].v[i]; return out; }
    let i = 0;
    while (i < pts.length - 2 && t >= pts[i + 1].t) i++;
    const A = pts[i], B = pts[i + 1];
    if (t >= B.t) { for (let j = 0; j < n; j++) out[j] = B.v[j]; return out; }
    const u = (EASE[B.e ?? 'io'] ?? EASE.io)((t - A.t) / Math.max(1e-4, B.t - A.t));
    if (ch === 'h') {
      // a Catmull-Rom curve through the hand's points
      const P0 = (pts[i - 1] ?? A).v, P3 = (pts[i + 2] ?? B).v, u2 = u * u, u3 = u2 * u;
      for (let j = 0; j < n; j++) out[j] = 0.5 * (2 * A.v[j] + (-P0[j] + B.v[j]) * u + (2 * P0[j] - 5 * A.v[j] + 4 * B.v[j] - P3[j]) * u2 + (-P0[j] + 3 * A.v[j] - 3 * B.v[j] + P3[j]) * u3);
    } else for (let j = 0; j < n; j++) out[j] = A.v[j] + (B.v[j] - A.v[j]) * u;
    return out;
  }
  function fire(def: ClipDef, k: ClipKey) {
    if (k.pose) hand.pose(resolve(k.pose), false, k.pd);
    if (k.sfx) G.audio?.flat?.(k.sfx, 'sfx', k.vol ?? 0.6, 0.94 + Math.random() * 0.12);
  }
  function fireRange(def: ClipDef, t0: number, t1: number) {
    for (const k of def.keys) if (k.t > t0 && k.t <= t1) fire(def, k);
  }
  const _hv: number[] = [0, 0, 0], _nv: number[] = [0, 0, 0], _av: number[] = [0, 0, 0], _wv: number[] = [0, 0];
  /** the clip's hold on the arm, eased in over the owner's own (runs before the hand's update) */
  function drive(dt: number) {
    const cam = camFor();
    // the owner's hold this frame (an owner that set it once and left it: the last hold it set)
    if (outSet && root.position.equals(outP) && root.quaternion.equals(outQ)) { root.position.copy(baseP); root.quaternion.copy(baseQ); }
    else { baseP.copy(root.position); baseQ.copy(root.quaternion); }
    outSet = false;
    const def = C.def;
    if (!def || !cam) { hand.wristAdd[0] = hand.wristAdd[1] = 0; if (def && !cam) { C.def = null; C.name = null; } return; }
    readBase(cam);
    // time
    if (C.frz === null) {
      const nt = C.t + dt * C.speed;
      if (C.loop) {
        const a = ((C.t % def.dur) + def.dur) % def.dur, b = ((nt % def.dur) + def.dur) % def.dur;
        if (C.t < 0) { if (nt >= 0) fireRange(def, -1, b); }
        else if (b >= a) fireRange(def, a, b);
        else { fireRange(def, a, def.dur); fireRange(def, -1, b); }
      } else if (nt >= 0) fireRange(def, C.t < 0 ? -1 : C.t, nt);
      C.t = nt;
      if (!C.loop && C.t >= def.dur && !C.out) { C.out = true; hand.pose(resolve(want)); }
    }
    const tt = C.frz ?? (C.loop ? ((C.t % def.dur) + def.dur) % def.dur : Math.max(0, Math.min(def.dur, C.t)));
    C.mix = C.out ? Math.max(0, C.mix - dt / 0.32) : C.t < 0 ? C.mix : Math.min(1, C.mix + dt / 0.26);
    if (C.out && C.mix <= 0) { C.def = null; C.name = null; hand.wristAdd[0] = hand.wristAdd[1] = 0; return; }
    // the clip's hand, facing and forearm (a rel clip from where the owner holds it)
    if (def.rel) { track(def, 'h', [0, 0, 0], tt, _hv); _p.set(bh.x + _hv[0], bh.y + _hv[1], bh.z + _hv[2]); }
    else { track(def, 'h', [bh.x, bh.y, bh.z], tt, _hv); _p.set(_hv[0], _hv[1], _hv[2]); }
    track(def, 'n', [bn.x, bn.y, bn.z], tt, _nv); _n.set(_nv[0], _nv[1], _nv[2]).normalize();
    track(def, 'a', [ba.x, ba.y, ba.z], tt, _av); _a.set(_av[0], _av[1], _av[2]).normalize();
    track(def, 'w', [0, 0], tt, _wv);
    // the hand has weight: a spring after the clip's point (it lags a fast move and swings a touch past a stop)
    if (C.sh.lengthSq() === 0 && C.sv.lengthSq() === 0) { C.sh.copy(bh); C.sa.copy(ba); C.sn.copy(bn); }
    if (C.frz !== null) { C.sh.copy(_p); C.sv.set(0, 0, 0); }
    else {
      const w = 24, z = 0.58, h = Math.min(dt, 1 / 30);
      _w.copy(_p).sub(C.sh).multiplyScalar(w * w).addScaledVector(C.sv, -2 * z * w);
      C.sv.addScaledVector(_w, h); C.sh.addScaledVector(C.sv, h);
    }
    const kd = C.frz !== null ? 1 : 1 - Math.exp(-dt * 15);
    C.sa.lerp(_a, kd).normalize(); C.sn.lerp(_n, kd).normalize();
    // breath on a free hand
    breathT += dt;
    _w2.copy(C.sh);
    if (!def.rel) _w2.add(_w.set(0.0012 * Math.sin(breathT * 1.1), 0.0024 * Math.sin(breathT * 0.83), 0.001 * Math.sin(breathT * 0.7)));
    // into the eye's space (the left mirrored back), the arm's basis, its elbow, then onto the owner's parent
    const hc = _w2.clone(); hc.x *= mx;
    const ac = _a.copy(C.sa); ac.x *= mx;
    const nc = _n.copy(C.sn); nc.x *= mx;
    nc.addScaledVector(ac, -nc.dot(ac)).normalize();
    _x.crossVectors(ac, nc).normalize();
    _mb.makeBasis(_x, ac, nc);
    _qc.setFromRotationMatrix(_mb);
    const parent = root.parent;
    if (!parent) return;
    parent.updateWorldMatrix(true, false);
    _qp.copy(parent.getWorldQuaternion(new THREE.Quaternion())).invert().multiply(cam.getWorldQuaternion(new THREE.Quaternion())).multiply(_qc);
    const elbowCam = hc.clone().addScaledVector(ac, -0.33);
    const cp = parent.worldToLocal(cam.localToWorld(elbowCam));
    root.position.copy(cp); root.quaternion.copy(_qp);
    root.updateMatrixWorld(true);
    const g = parent.worldToLocal(grip.getWorldPosition(new THREE.Vector3()));
    const tg = parent.worldToLocal(cam.localToWorld(hc.clone()));
    root.position.add(tg.sub(g));
    const m = C.mix * C.mix * (3 - 2 * C.mix);
    root.position.lerpVectors(baseP, root.position.clone(), m);
    root.quaternion.slerpQuaternions(baseQ, root.quaternion.clone(), m);
    outP.copy(root.position); outQ.copy(root.quaternion); outSet = true;
    hand.wristAdd[0] = _wv[0] * m; hand.wristAdd[1] = _wv[1] * m;
  }
  function idleTick(dt: number) {
    if (C.def || !arm.idle || want !== 'relaxed' || arm.tremor > 0.3 || !camFor()) { idleClock = 0; return; }
    if ((idleClock += dt) < idleNext) return;
    idleClock = 0; idleNext = 7 + Math.random() * 10;
    arm.play(IDLE_CLIPS[Math.floor(Math.random() * IDLE_CLIPS.length)]);
  }

  const arm: FpArm = {
    root, wrist, palm, grip, tip, thumbTip, hand, tremor: 0, reach: undefined, idle: true,
    get playing() { return C.def && !C.out ? C.name : null; },
    pose(pd, instant) {
      if (pd !== want) idleClock = 0;
      want = pd;
      // an idle fidget gives way the moment the owner wants the hand for something
      if (C.def?.idle && !C.out && pd !== 'relaxed') arm.stop();
      // (a move in play keeps its own poses; the owner's comes back as it ends)
      if (C.def && !C.out) return;
      hand.pose(resolve(pd), instant);
      if (instant) sync();
    },
    play(clip, o = {}) {
      const def = typeof clip === 'string' ? CLIPS[clip] : clip;
      if (!def) return false;
      const fresh = !C.def;
      C.def = def; C.name = typeof clip === 'string' ? clip : 'clip'; C.out = false; C.frz = null;
      C.loop = o.loop ?? !!def.loop; C.speed = o.speed ?? 1;
      C.t = o.phase ?? 0; if (C.loop && C.t < 0) C.t = def.dur + C.t;
      if (fresh) { C.mix = 0; C.sh.set(0, 0, 0); C.sv.set(0, 0, 0); }
      if (C.t >= 0) { for (const k of def.keys) if (k.t <= 0) fire(def, k); fireRange(def, 0, C.t); }
      idleClock = 0;
      return true;
    },
    stop() { if (C.def && !C.out) { C.out = true; C.frz = null; hand.pose(resolve(want)); } },
    freeze(t) {
      if (t !== null && C.def) { hand.pose(resolve(want)); fireRange(C.def, -1, t); C.t = t; C.mix = 1; }
      C.frz = t;
    },
    update(dt) {
      tremT += dt;
      hand.tremor = arm.tremor;
      drive(dt);
      idleTick(dt);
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
      hand.setLook(gloves ?? lookOf()); dressArm();
    },
    wear(l) { gloves = l; hand.setLook(l ?? lookOf()); },
    dispose() { dead = true; hand.dispose(); rig.dispose(); root.removeFromParent(); },
  };
  arm.pose('relaxed', true);
  return arm;
}

/** a move on a pair of arms: both (mirrored, a ladder's left a beat behind), or the one it belongs to */
export function playClip(arms: { left?: FpArm | null; right?: FpArm | null }, name: string, o: { loop?: boolean; speed?: number } = {}) {
  const d = CLIPS[name]; if (!d) return false;
  if (d.both) { arms.right?.play(name, o); arms.left?.play(name, { ...o, phase: -(d.lag ?? 0) }); return true; }
  const a = d.side === 'left' ? arms.left ?? arms.right : arms.right ?? arms.left;
  return a ? a.play(name, o) : false;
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

// dev: a stage for the hands alone (window.__hands): both arms at rest before the eyes, a move played, held at a
// moment, a prop put in a hand
if (typeof window !== 'undefined' && import.meta.env?.DEV) {
  let lab: { arms: { left: FpArm; right: FpArm }; g: THREE.Group; props: THREE.Object3D[]; rest: boolean } | null = null;
  const tick = (dt: number) => {
    if (!lab) return;
    dt = Math.min(0.05, dt || 0.016);
    for (const [s, a] of [[1, lab.arms.right], [-1, lab.arms.left]] as [number, FpArm][]) {
      if (lab.rest) { a.root.position.set(s * 0.17, -0.42, -0.3); a.root.rotation.set(-0.35, 0, -s * 0.35); }
      a.update(dt);
    }
  };
  (window as unknown as { __hands?: unknown }).__hands = {
    stage(pitch = 8) {
      if (lab) return true;
      if (!fpClaim('handlab', 60, { cinematic: 'full', eyePitch: pitch })) return false;
      const g = fpGroup('handlab');
      g.add(fpLightRig());
      const arms = fpArmsFor(G.local as never);
      g.add(arms.right.root, arms.left.root);
      lab = { arms, g, props: [], rest: true };
      G.pr.beforeRender.push(tick);
      return true;
    },
    clips() { return Object.keys(CLIPS); },
    play(name: string, side: 'auto' | 'left' | 'right' = 'auto', loop = false) {
      if (!lab) return false;
      if (side === 'auto') return playClip(lab.arms, name, { loop });
      return lab.arms[side].play(name, { loop });
    },
    hold(t: number | null) { if (!lab) return false; lab.arms.right.freeze(t); lab.arms.left.freeze(t); return true; },
    pose(p: HandPose, side: 'left' | 'right' | 'both' = 'right') { if (!lab) return false; for (const s of side === 'both' ? ['left', 'right'] as const : [side]) lab.arms[s].pose(p); return true; },
    idle(on: boolean) { if (!lab) return false; lab.arms.left.idle = lab.arms.right.idle = on; return true; },
    /** the hands' look for the stage (bare skin, a work or rubber glove...) */
    look(kind: HandLook['kind'], color: number) { if (!lab) return false; lab.arms.left.hand.setLook({ kind, color }); lab.arms.right.hand.setLook({ kind, color }); return true; },
    /** an item's model in a hand's grip (rx, ry, rz turn it there; s scales it) */
    prop(key: string, side: 'left' | 'right' = 'right', s = 1, rx = 0, ry = 0, rz = Math.PI / 2) {
      if (!lab) return false;
      const m = makeItemMesh(key); if (!m) return false;
      m.geometry.computeBoundingBox();
      const c = m.geometry.boundingBox!.getCenter(new THREE.Vector3());
      const holder = new THREE.Group(); holder.rotation.set(rx, ry, rz); holder.scale.setScalar(s);
      m.position.copy(c).multiplyScalar(-1); holder.add(m);
      lab.arms[side].grip.add(holder); lab.props.push(holder);
      return true;
    },
    clear() { if (!lab) return false; for (const p of lab.props) p.removeFromParent(); lab.props.length = 0; return true; },
    end() {
      if (!lab) return false;
      const i = G.pr.beforeRender.indexOf(tick); if (i >= 0) G.pr.beforeRender.splice(i, 1);
      lab.arms.left.dispose(); lab.arms.right.dispose(); lab.g.clear(); lab = null;
      fpRelease('handlab');
      return true;
    },
    arms() { return lab?.arms ?? null; },
  };
}
