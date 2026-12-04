// The Halcyon's south wing at play (src/world/gen/z_hotel.ts, src/content/furniture/zk_hotel_wing.ts):
//   the Buffet      "Serve" on a dish: a first-person close-up under the heat lamp. A warm plate in the left hand,
//                   the dish's own tongs / spoon / ladle / cake slice in the right; it goes into the pan, comes up
//                   with a portion and lays it on the plate. The pan's level drops for real (the counter's model
//                   with it, every guest sees it) and the plate goes in the pack (src/content/items/dishes.ts, bf_*).
//                   The cereal tubes give a bowl, the fountain a glass of juice. The hot dishes steam.
//   the Kids' Club  the toys are never quite where they were: one moves while nobody is looking at it.
import * as THREE from 'three';
import { G } from './G';
import { bus } from '../core/events';
import { op } from './ops';
import { createItem } from '../items/factory';
import { TimedAction } from '../actions/action';
import { queueAt } from '../actions/basic';
import { fpGroup, fpClaim, fpRelease, fpOwner, fpCamera, fpBlend } from '../fp/fp';
import { fpArmsFor, type FpArm } from '../fp/hands';
import { holdArm } from '../research/fpKit';
import { ModelBuilder } from '../gfx/modelBuilder';
import { closeMesh, steelMat } from '../fp/closeMesh';
import { FOOD, foodIn, portion, chinaPlate, chinaBowl, sheet, lump, openTray, rimFrame, type FoodKind } from '../content/foodArt';
import { PK } from '../gore/particles';
import { objDef } from '../world/objects';
import { isOpen, rotLocal } from '../world/gen/weird_kit';
import type { Player } from '../entities/player';
import type { TileObject, Zone } from '../world/zone';
import type { MenuOption } from '../ui/ui';

const ZK = 'hotel';
/** one portion off a dish's level (4 = full) */
const STEP = 0.5;
const at = (key: string, x: number, z: number, vol = 1) => { try { G.audio?.at?.(key, x, z, vol); } catch { /* audio optional */ } };
const ui = (key: string, vol = 0.5) => { try { G.audio?.ui?.(key, vol); } catch { /* audio optional */ } };

/** what a buffet object serves: the dish in each slot, its level, the item it gives */
interface Serve { slot: 'la' | 'lb'; kind: FoodKind | 'cereal' | 'juice'; lv: number; item: string; name: string }
function servesOf(o: TileObject): Serve[] {
  const s = o.state as Record<string, any>;
  const dish = (slot: 'la' | 'lb', k: FoodKind): Serve => ({ slot, kind: k, lv: s[slot] ?? 4, item: FOOD[k].item, name: FOOD[k].name });
  switch (o.key) {
    case 'bf_counter': return [dish('la', (s.a ?? 'rice') as FoodKind), dish('lb', (s.b ?? 'roast') as FoodKind)];
    case 'bf_carving': return [dish('la', 'roast')];
    case 'bf_dessert': return [dish('la', 'cake')];
    case 'bf_cereal': return [{ slot: 'la', kind: 'cereal', lv: s.la ?? 4, item: 'bf_cereal', name: 'Bowl of Cereal' }];
    case 'bf_drinks': return [{ slot: 'la', kind: 'juice', lv: 4, item: 'bf_juice', name: 'Orange Juice' }];
    default: return [];
  }
}
/** the world centre of an object's footprint and of one of its dishes (model x of the slot) */
function centreOf(o: TileObject): [number, number] {
  const d = objDef(o.key), w = d?.w ?? 1, dd = d?.d ?? 1, rw = o.rot % 2 === 0 ? w : dd, rd = o.rot % 2 === 0 ? dd : w;
  return [o.x + rw / 2, o.y + rd / 2];
}
function dishAt(o: TileObject, slot: 'la' | 'lb'): [number, number] {
  const [cx, cz] = centreOf(o);
  const lx = o.key === 'bf_counter' ? (slot === 'la' ? -0.48 : 0.48) : 0;
  const [dx, dz] = rotLocal(o.rot, lx, 0);
  return [cx + dx, cz + dz];
}

// ================================================================== the menu
bus.on('objectMenu', (p: Player, o: TileObject, out: MenuOption[]) => {
  if (!o || !/^bf_(counter|carving|dessert|cereal|drinks)$/.test(o.key)) return;
  for (const sv of servesOf(o)) {
    const verb = sv.kind === 'juice' ? 'Pour' : sv.kind === 'cereal' ? 'Fill a bowl' : sv.kind === 'roast' && o.key === 'bf_carving' ? 'Carve' : 'Serve';
    out.unshift({
      label: sv.kind === 'cereal' ? verb : `${verb}: ${sv.name}`,
      disabled: sv.lv <= 0.001 ? 'empty' : false,
      action: () => { const [x, z] = dishAt(o, sv.slot); queueAt(p, x, z, new ServeAction(p, o, sv), 1.6, false); },
    });
  }
});

// ================================================================== the action
export class ServeAction extends TimedAction {
  fp = false;
  constructor(p: Player, public o: TileObject, public sv: Serve) { super(p); this.name = 'Serve'; this.duration = 2.6; this.anim = 'loot'; }
  start() { if (this.p.isLocal && scene.start(this)) { this.fp = true; this.duration = 1e9; this.fixedTime = true; this.showBar = false; } }
  stop() { if (this.fp) scene.end(this); }
  /** no close-up (a remote guest, no overlay): a plain timed serve */
  perform() { if (!this.fp) served(this.p, this.o, this.sv); }
}

/** the portion is on the plate: the dish's level drops for everyone, the plate goes in the pack */
function served(p: Player, o: TileObject, sv: Serve) {
  const z = G.getZone(p.zoneKey) as Zone | undefined;
  if (z && sv.kind !== 'juice') op('objState', { z: z.key, uid: o.uid, patch: { [sv.slot]: Math.max(0, (sv.lv ?? 4) - STEP) } });
  const it = createItem(sv.item);
  p.inv.add(it);
  bus.emit('inventoryChanged', p);
}

// ================================================================== the close-up
const _n = new THREE.Vector3(), _f = new THREE.Vector3(), _g = new THREE.Vector3(), _v = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3();
/** the serving tools, along -z from the grip at the origin (the business end at z -0.26) */
function toolModel(kind: 'tongs' | 'ladle' | 'spoon' | 'slice'): { g: THREE.Group; jaw: THREE.Group[] } {
  const g = new THREE.Group(), m = steelMat(), jaw: THREE.Group[] = [];
  if (kind === 'tongs') {
    for (const s of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(0, 0, 0.03); g.add(arm); jaw.push(arm);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.004, 0.27), m); bar.position.set(s * 0.009, s * 0.004, -0.135); arm.add(bar);
      const cup = new THREE.Mesh(new THREE.SphereGeometry(0.018, 14, 8), m); cup.scale.set(1.1, 0.35, 1.5); cup.position.set(s * 0.009, s * 0.006, -0.27); arm.add(cup);
      for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.004, 0.004), m); t.position.set(s * 0.009 + (i - 2) * 0.006, s * 0.011, -0.285); arm.add(t); }
    }
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.026, 12), m); hinge.rotation.z = Math.PI / 2; hinge.position.z = 0.035; g.add(hinge);
  } else {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.008, kind === 'slice' ? 0.24 : 0.32, 10), m);
    handle.rotation.x = Math.PI / 2; handle.position.z = kind === 'slice' ? -0.09 : -0.13; g.add(handle);
    const tip = new THREE.Group(); tip.position.z = kind === 'slice' ? -0.22 : -0.3; g.add(tip); jaw.push(tip);
    if (kind === 'ladle') { const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), m); b.material.side = THREE.DoubleSide; b.position.y = 0.0; tip.add(b); tip.rotation.x = -0.4; }
    else if (kind === 'spoon') { const b = new THREE.Mesh(new THREE.SphereGeometry(0.036, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), m); b.material.side = THREE.DoubleSide; b.scale.set(0.95, 0.35, 1.35); tip.add(b); }
    else { const s2 = new THREE.Shape(); s2.moveTo(-0.03, 0.02); s2.lineTo(0.03, 0.02); s2.lineTo(0.0, -0.07); s2.lineTo(-0.03, 0.02); const b = new THREE.Mesh(new THREE.ExtrudeGeometry(s2, { depth: 0.002, bevelEnabled: false }), m); b.rotation.x = -Math.PI / 2; tip.add(b); }
  }
  return { g, jaw };
}
/** the hotel pan of a dish at a level (centre at origin, its rim at y 0) on the marble, and the next pan beside it */
function panModel(mb: ModelBuilder, kind: FoodKind, level: number, seed: number) {
  const w = PAN_W, d = PAN_D, dp = 0.065;
  openTray(mb, 0, -dp, 0, w, dp, d, { color: 0x9aa0a8 });
  rimFrame(mb, 0, -0.004, 0, w + 0.04, d + 0.04, 0.026, 0.008, { color: 0xf2f6fa });
  foodIn(mb, kind, 0, -dp + 0.004, 0, w - 0.012, d - 0.012, dp - 0.012, level, seed);
}
const PAN_W = 0.5, PAN_D = 0.3;
/** the counter top round the pans (marble), with the openings the pans drop into: x0..x1 along, the pans at xs */
function counterTop(mb: ModelBuilder, xs: number[], x0: number, x1: number) {
  const y = -0.03, h = 0.03, zf = 0.36, zb = -0.3, ow = PAN_W + 0.02, od = PAN_D + 0.02;
  // in front of and behind the openings, then the strips between them
  // (the marble at three times its world grain: at arm's length its veins are fine, not tiles)
  const M = { bevel: false as const, uvScale: 3 };
  mb.box((x0 + x1) / 2, y, (zf + od / 2) / 2, x1 - x0, h, zf - od / 2, 'ht_marble_w', M);
  mb.box((x0 + x1) / 2, y, (zb - od / 2) / 2, x1 - x0, h, -od / 2 - zb, 'ht_marble_w', M);
  const edges = [x0, ...xs.flatMap((x) => [x - ow / 2, x + ow / 2]), x1];
  for (let i = 0; i < edges.length; i += 2) if (edges[i + 1] - edges[i] > 0.001) mb.box((edges[i] + edges[i + 1]) / 2, y, 0, edges[i + 1] - edges[i], h, od, 'ht_marble_w', M);
  // the rounded front edge and a brass rail along it
  mb.box((x0 + x1) / 2, y - 0.004, zf, x1 - x0, h + 0.004, 0.012, 'ht_marble_w', { bevel: 0.004, uvScale: 3 });
  mb.cylinderX((x0 + x1) / 2, y - 0.03, zf + 0.06, 0.012, x1 - x0, 14, 'ht_brass', { caps: true });
  // the dark hot well under the pans
  for (const x of xs) mb.box(x, -0.1, 0, ow, 0.004, od, 'metal_dark', { bevel: false });
}

class ServeFp {
  active = false;
  private a: ServeAction | null = null;
  private root: THREE.Group | null = null;
  private arms: { right: FpArm; left: FpArm } | null = null;
  private panG = new THREE.Group();
  private panA: THREE.Mesh | null = null; private panB: THREE.Mesh | null = null;
  private side: THREE.Mesh | null = null;
  private counter: THREE.Mesh | null = null;
  private plateG = new THREE.Group();
  private plate: THREE.Mesh | null = null; private heap: THREE.Mesh | null = null;
  private toolG = new THREE.Group();
  private tool: { g: THREE.Group; jaw: THREE.Group[] } | null = null;
  private load: THREE.Mesh | null = null;
  private steam: { s: THREE.Sprite; t: number; x: number; z: number }[] = [];
  private lamp: THREE.PointLight | null = null;
  private t = 0; private hot = false; private landed = false; private scooped = false; private clank = false; private ending = -1;
  private sysAdded = false;
  /** dev: hold the timeline on one moment (window.__wing.hold) */
  frozen = false;
  /** the hands' holds: the point held (object space), the elbow (camera space; the left's an offset from where the plate
   *  puts it), the palm's facing; the lens */
  hold = { r: [0, 0, 0.03, 0.36, -0.6, -0.08, -0.7, 0.4, 0.5], l: [0.0, -0.008, 0.115, -0.12, -0.02, 0.02, 1], fov: 50 };
  private key = (e: KeyboardEvent) => { if (this.active && e.code === 'Escape' && e.type === 'keydown') { e.preventDefault(); e.stopImmediatePropagation(); this.leave(); } };

  start(a: ServeAction): boolean {
    if (this.active || !G.pr?.overlayScene) return false;
    if (!fpClaim('serve', 5, { cinematic: 'full', eyePitch: 40 })) return false;
    if (!this.sysAdded) { this.sysAdded = true; G.addSystem({ name: 'serveFp', update: (dt: number) => this.update(dt) }); }
    this.ensure();
    this.a = a; this.active = true; this.t = 0; this.landed = false; this.scooped = false; this.clank = false; this.ending = -1; this.frozen = false;
    this.build(a);
    if (this.arms) { const look = { skin: a.p.app?.skin ?? 0xe8b98f, sleeve: 0xeeb415 }; this.arms.right.setLook(look); this.arms.left.setLook(look); }
    this.root!.visible = true;
    window.addEventListener('keydown', this.key, true);
    ui('mn_plate', 0.4);
    return true;
  }
  end(a?: ServeAction) { if (!this.active || (a && a !== this.a)) return; this.finish(); }
  private leave() { const a = this.a; if (a?.p) a.p.actions.clear(); else this.finish(); }
  private finish() {
    this.active = false;
    const a = this.a; this.a = null;
    if (a && !a.done) a.done = true;
    window.removeEventListener('keydown', this.key, true);
    if (fpOwner() === 'serve') { const cam = fpCamera(); cam.position.set(0, 0, 0); cam.rotation.set(0, 0, 0); if (cam.fov !== 30) { cam.fov = 30; cam.updateProjectionMatrix(); } fpRelease('serve'); }
    if (this.root) this.root.visible = false;
  }

  private ensure() {
    if (this.root) return;
    const g = this.root = fpGroup('serve');
    // a soft room fill, a warm key from over the shoulder and the heat lamp's glow on the pans
    g.add(new THREE.HemisphereLight(0xfff0e0, 0x3a2c24, 0.62));
    const key = new THREE.DirectionalLight(0xffe8d0, 1.05); key.position.set(-0.4, 0.9, 0.35); g.add(key);
    const rim = new THREE.DirectionalLight(0xd0dcff, 0.45); rim.position.set(0.5, 0.3, -0.9); g.add(rim);
    const lamp = this.lamp = new THREE.PointLight(0xffa860, 0.9, 1.4, 1.6); lamp.position.set(0.0, -0.08, -0.7); g.add(lamp);
    this.arms = fpArmsFor(G.local);
    g.add(this.arms.right.root, this.arms.left.root, this.panG, this.plateG, this.toolG);
    // steam: soft wisps off the hot food
    const cv = document.createElement('canvas'); cv.width = cv.height = 32;
    const cx = cv.getContext('2d')!, gr = cx.createRadialGradient(16, 16, 1, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    cx.fillStyle = gr; cx.fillRect(0, 0, 32, 32);
    const tex = new THREE.CanvasTexture(cv);
    for (let i = 0; i < 14; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 }));
      this.panG.add(sp); this.steam.push({ s: sp, t: Math.random(), x: (Math.random() - 0.5) * 0.4, z: (Math.random() - 0.5) * 0.22 });
    }
  }
  private drop(m: THREE.Mesh | null) { if (!m) return; m.removeFromParent(); m.geometry.dispose(); }
  /** the scene for this dish: the pan sunk in the counter at its level (and the level after this portion), the
   *  neighbouring dishes, the plate, the tool */
  private build(a: ServeAction) {
    const sv = a.sv, seed = (a.o.uid * 7 + (sv.slot === 'la' ? 1 : 2)) | 0;
    for (const m of [this.panA, this.panB, this.side, this.counter, this.plate, this.heap, this.load]) this.drop(m);
    this.panA = this.panB = this.side = this.counter = this.plate = this.heap = this.load = null;
    this.tool?.g.removeFromParent();
    const lv = Math.max(0, sv.lv) / 4, after = Math.max(0, sv.lv - STEP) / 4;
    const food = sv.kind === 'cereal' || sv.kind === 'juice' ? null : sv.kind;
    this.hot = !!food && FOOD[food].hot;
    if (food) {
      // this dish in the middle, the other dish of the counter to its right, the next counter's to its left
      const other = a.o.key === 'bf_counter' ? ((sv.slot === 'la' ? a.o.state.b : a.o.state.a) ?? 'roast') as FoodKind : food === 'roast' ? 'potato' : 'fruit';
      const ol = ((sv.slot === 'la' ? a.o.state.lb : a.o.state.la) ?? 4) / 4;
      const left: FoodKind = food === 'rice' ? 'curry' : food === 'egg' ? 'bacon' : food === 'sausage' ? 'egg' : 'rice';
      const gap = PAN_W + 0.08;
      this.counter = closeMesh('bf_rice', (mb) => counterTop(mb, [-gap, 0, gap], -gap * 1.6, gap * 1.6));
      this.panA = closeMesh(sv.item, (mb) => panModel(mb, food, lv, seed)); this.panG.add(this.panA);
      this.panB = closeMesh(sv.item, (mb) => panModel(mb, food, after, seed)); this.panB.visible = false; this.panG.add(this.panB);
      this.side = closeMesh(FOOD[other].item, (mb) => {
        mb.push(); mb.translate(gap, 0, 0); panModel(mb, other, ol, seed + 5); mb.pop();
        mb.push(); mb.translate(-gap, 0, 0); panModel(mb, left, 0.7, seed + 9); mb.pop();
      });
      this.panG.add(this.side);
    } else if (sv.kind === 'cereal') {
      this.counter = closeMesh('bf_cereal', (mb) => counterTop(mb, [], -0.6, 0.6));
      this.panA = closeMesh('bf_cereal', (mb) => { for (const [x, t] of [[-0.14, 'fd_flakes'], [0.0, 'fd_puffs'], [0.14, 'fd_rings']] as const) { mb.cylinder(x, -0.0, -0.06, 0.05, 0.26 * Math.max(0.2, lv), 18, t, { caps: true }); mb.cylinder(x, 0, -0.06, 0.054, 0.3, 18, 'bf_glass', { caps: false }); mb.cylinder(x, 0.3, -0.06, 0.056, 0.02, 18, 'fd_steel', { caps: true }); } });
      this.panG.add(this.panA);
    } else {
      this.counter = closeMesh('bf_juice', (mb) => counterTop(mb, [], -0.6, 0.6));
      this.panA = closeMesh('bf_juice', (mb) => { for (const [x, t] of [[-0.13, 'fd_juice_o'], [0.13, 'fd_juice_r']] as const) { mb.cylinder(x, 0, -0.08, 0.09, 0.22, 24, t, { caps: true }); mb.cylinder(x, 0, -0.08, 0.094, 0.27, 24, 'bf_glass', { caps: false }); mb.box(x, 0.03, 0.02, 0.026, 0.026, 0.05, 'fd_steel', { color: 0xf4f6f8 }); } });
      this.panG.add(this.panA);
    }
    this.panG.add(this.counter!);
    // the plate (a bowl for soup, curry and cereal; a glass for juice), its portion to come
    const bowl = sv.kind === 'soup' || sv.kind === 'curry' || sv.kind === 'cereal';
    let floor = 0;
    this.plate = closeMesh(sv.item, (mb) => {
      if (sv.kind === 'juice') { mb.cylinder(0, 0, 0, 0.034, 0.12, 20, 'bf_glass', { rTop: 0.039, caps: false }); mb.cylinder(0, 0, 0, 0.034, 0.006, 20, 'bf_glass'); }
      else floor = bowl ? chinaBowl(mb, 0, 0, 0, 0.075, 0.055) : chinaPlate(mb, 0, 0, 0, 0.12);
    });
    this.plateG.add(this.plate);
    this.heap = closeMesh(sv.item, (mb) => {
      if (sv.kind === 'juice') mb.cylinder(0, 0.006, 0, 0.032, 0.1, 20, 'fd_juice_o', { rTop: 0.036, caps: true });
      else if (sv.kind === 'cereal') { sheet(mb, 0, 0.034, 0, 0.06, 0.06, 'fd_cream', { segs: 10 }); for (let i = 0; i < 16; i++) { const q = Math.sqrt((i + 0.5) / 16) * 0.05, an = i * 2.4; lump(mb, Math.cos(an) * q, 0.037, Math.sin(an) * q, 0.011, 0.0035, 0.009, i % 4 ? 'fd_flakes' : 'fd_rings', { segs: 8, rings: 4 }); } }
      else if (bowl) portion(mb, food!, 0, 0.04, 0, 0.062, seed, 1);
      else portion(mb, food!, 0, floor, 0, 0.072, seed, 1);
    });
    this.heap.scale.setScalar(0.001); this.plateG.add(this.heap);
    // the tool, and what it carries
    const tk = food ? FOOD[food].tool : 'ladle';
    this.toolKind = tk;
    this.tool = toolModel(tk);
    this.toolG.add(this.tool.g);
    this.tool.g.visible = sv.kind !== 'juice' && sv.kind !== 'cereal';
    this.load = closeMesh(sv.item, (mb) => { if (food) portion(mb, food, 0, 0, 0, tk === 'tongs' ? 0.026 : 0.03, seed + 2, 0.8); });
    this.load.visible = false;
    (this.tool.jaw[0] ?? this.tool.g).add(this.load);
    if (tk === 'tongs') this.load.position.set(0, -0.004, -0.27);
  }
  private toolKind: 'tongs' | 'ladle' | 'spoon' | 'slice' = 'spoon';

  update(dt: number) {
    if (!this.active || !this.a || !this.root) return;
    const a = this.a, sv = a.sv;
    if (a.p.body?.dead) { this.finish(); return; }
    const up = fpBlend();
    if (up > 0.8 && !this.frozen) this.t += dt;
    const t = this.t, cam = fpCamera();
    if (Math.abs(cam.fov - this.hold.fov) > 0.01) { cam.fov = this.hold.fov; cam.updateProjectionMatrix(); }
    cam.position.set(0, 0, 0);
    cam.rotation.set(-0.52 + Math.sin(t * 0.7) * 0.004, Math.sin(t * 0.5) * 0.006, 0);
    const yOff = (1 - up) * -0.25;
    const pour = sv.kind === 'juice' || sv.kind === 'cereal';
    // the counter and the pan straight ahead and below; the heat lamp's glow on it
    this.panG.position.set(0.0, -0.4 + yOff * 0.2, -0.66);
    this.lamp!.intensity = 0.9 + Math.sin(t * 3) * 0.03;
    // the timeline: reach (0.4-1.1), scoop (1.1-1.5), lift and carry (1.5-2.3), lay it down (2.3-2.7), present (2.7-3.5)
    const s = (a0: number, a1: number) => Math.max(0, Math.min(1, (t - a0) / (a1 - a0)));
    const e = (x: number) => x * x * (3 - 2 * x);
    const dip = e(s(0.4, 1.1)) * (1 - e(s(1.5, 2.0)));
    const carry = e(s(1.5, 2.3));
    const back = e(s(2.75, 3.4));
    const present = e(s(2.7, 3.3));
    // the plate in the left hand, low left; lifted a touch toward you when the portion is on it
    this.plateG.position.set(-0.25 + present * 0.05, -0.35 + yOff + present * 0.04, -0.5 + present * 0.05);
    this.plateG.rotation.set(0.25 + present * 0.16, 0.2, 0.05);
    // the tool's working end: above the dish -> into it -> up and over the plate -> back; the tool points along the
    // line from the hand toward it
    const P = this.panG.position, pan = _a.set(P.x + 0.03, P.y - 0.03, P.z + 0.02);
    const over = _b.copy(this.plateG.position).add(_c.set(0.0, 0.05, 0.0)), rest = _c.set(0.13, -0.28, -0.55);
    const tip = _v.copy(rest).lerp(pan, dip).lerp(over, carry * (1 - back)).lerp(rest, back);
    if (pour) tip.copy(rest);
    // (held low at the right, the handle running down into the dish)
    const L = this.toolKind === 'ladle' ? 0.3 : this.toolKind === 'tongs' ? 0.29 : 0.3;
    const dir = _d.set(tip.x - 0.34, tip.y + 0.3, tip.z + 0.12).normalize();
    this.toolG.quaternion.setFromUnitVectors(_e.set(0, 0, -1), dir);
    // a scooping roll: the bowl tips up as it lifts out
    this.toolG.rotateZ(0.15); this.toolG.rotateX(dip * 0.35 - carry * 0.15);
    this.toolG.position.copy(tip).addScaledVector(dir, -L);
    // tongs close on the food, open to let it go
    if (this.tool && this.tool.jaw.length === 2) { const open = 0.12 - 0.1 * e(s(1.05, 1.35)) + 0.14 * e(s(2.3, 2.5)); this.tool.jaw[0].rotation.y = open * 0.5; this.tool.jaw[1].rotation.y = -open * 0.5; }
    else if (this.tool && this.tool.jaw[0]) this.tool.jaw[0].rotation.z = -1.2 * e(s(2.3, 2.6));
    // the moments: the steel touches the pan; the portion comes up and the pan is a portion lower; it lands
    if (!this.clank && t > 1.0) { this.clank = true; ui(pour ? 'pour' : 'metal_clank', pour ? 0.5 : 0.35); }
    if (!this.scooped && t > 1.35) {
      this.scooped = true;
      if (this.panB) { this.panA!.visible = false; this.panB.visible = true; }
      if (!pour) { this.load!.visible = true; ui('bh_squelch', 0.25); }
    }
    if (pour) { const k = e(s(1.0, 2.4)); this.heap!.scale.set(1, Math.max(0.001, k), 1); }
    else if (t > 2.45) {
      if (!this.landed) { this.landed = true; this.load!.visible = false; ui('bh_plop', 0.45); ui('mn_plate', 0.2); }
      const k = s(2.45, 2.75), sq = Math.sin(k * Math.PI) * 0.15;
      this.heap!.scale.set(1 + sq * 0.5, Math.max(0.001, e(k) * (1 - sq)), 1 + sq * 0.5);
    }
    // the steam off the pan
    for (const st of this.steam) {
      st.t += dt * (0.45 + Math.random() * 0.05);
      if (st.t > 1) { st.t -= 1; st.x = (Math.random() - 0.5) * 0.42; st.z = (Math.random() - 0.5) * 0.24; }
      const k = st.t;
      st.s.position.set(st.x + Math.sin(k * 5 + st.z * 30) * 0.02, 0.0 + k * 0.2, st.z);
      st.s.scale.setScalar(0.05 + k * 0.12);
      (st.s.material as THREE.SpriteMaterial).opacity = this.hot ? Math.sin(k * Math.PI) * 0.28 : 0;
    }
    // the hands: the right on the tool's handle (or resting on the counter edge), the left flat under the plate
    const ar = this.arms!;
    const hr = this.hold.r, hl = this.hold.l;
    if (this.tool && this.tool.g.visible) holdArm(ar.right, this.root, this.toolKind === 'tongs' ? 'tongs' : 'ladle', this.toolG, [hr[0], hr[1], hr[2]], [hr[3], hr[4], hr[5]], [hr[6], hr[7], hr[8]]);
    else holdArm(ar.right, this.root, 'relaxed', this.panG, [0.2, 0.0, 0.34], [0.34, -0.55, -0.12], [-0.4, 0.6, 0.6]);
    // the left hand flat under the plate: the elbow a forearm's length back along the plate's own slope and off the
    // bottom of the frame, so the fingers lie along its foot instead of poking up through the china
    this.root.updateMatrixWorld(true);
    _n.set(0, 1, 0).applyQuaternion(this.plateG.quaternion).multiplyScalar(hl[6]);
    const tl = this.plateG.localToWorld(_f.set(hl[0], hl[1], hl[2])), fw = _g.set(0, 0, 1).applyQuaternion(this.plateG.quaternion);
    holdArm(ar.left, this.root, 'plate', this.plateG, [hl[0], hl[1], hl[2]], [tl.x + fw.x * 0.26 + hl[3], tl.y + fw.y * 0.26 + hl[4], tl.z + fw.z * 0.26 + hl[5]], [_n.x, _n.y, _n.z]);
    ar.right.update(dt); ar.left.update(dt);
    // done: the plate is served
    if (t > 3.5 && this.ending < 0) { this.ending = 0; served(a.p, a.o, sv); }
    if (this.ending >= 0) { this.ending += dt; if (this.ending > 0.35) this.leave(); }
  }
}
const scene = new ServeFp();

// ================================================================== the wing, alive
let tToy = 3, tSteam = 0;
function wingTick(dt: number) {
  const p = G.local, z = G.view?.zone as Zone | undefined;
  if (!p || !z || z.key !== ZK || p.zoneKey !== ZK) return;
  const w = (z.meta as { hotelWing?: { kids: number[]; buffet: number[] } }).hotelWing;
  if (!w) return;
  // steam off the hot dishes, when the unit is near enough to see it
  const [bx0, by0, bx1] = w.buffet;
  if (p.x > bx0 - 12 && p.x < bx1 + 4 && p.z > by0 - 4 && p.z < by0 + 30 && (tSteam -= dt) <= 0) {
    tSteam = 0.12;
    const parts = (G as unknown as { gore?: { parts?: { add: (...a: number[]) => boolean } } }).gore?.parts;
    if (parts) for (const o of z.objects.values()) {
      if (o.key !== 'bf_counter' && o.key !== 'bf_carving') continue;
      for (const sv of servesOf(o)) {
        if (sv.kind === 'cereal' || sv.kind === 'juice' || !FOOD[sv.kind].hot || sv.lv <= 0 || Math.random() > 0.45) continue;
        const [x, zz] = dishAt(o, sv.slot);
        parts.add(PK.Mist, x + (Math.random() - 0.5) * 0.4, o.key === 'bf_carving' ? 1.1 : 1.12, zz + (Math.random() - 0.5) * 0.25, (Math.random() - 0.5) * 0.05, 0.32 + Math.random() * 0.12, (Math.random() - 0.5) * 0.05, 0.07, 1.5, 0xf4f2ee);
      }
    }
  }
  // the toys: while the unit is in the club, now and then one that nobody can see is somewhere else
  const [kx0, ky0, kx1, ky1] = w.kids;
  if (p.x < kx0 - 1 || p.x > kx1 + 2 || p.z < ky0 - 1 || p.z > ky1 + 2) return;
  if ((tToy -= dt) > 0) return;
  tToy = 4 + Math.random() * 5;
  const vis = G.view?.vis as { isVisible?: (x: number, y: number) => boolean } | undefined;
  const toys = [...z.objects.values()].filter((o) => o.key === 'kc_toy' && !(vis?.isVisible?.(o.x, o.y) ?? true));
  if (!toys.length) return;
  const o = toys[(Math.random() * toys.length) | 0];
  const dirs: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  // toward the unit, if it can
  dirs.sort((d1, d2) => Math.hypot(o.x + d1[0] - p.x, o.y + d1[1] - p.z) - Math.hypot(o.x + d2[0] - p.x, o.y + d2[1] - p.z));
  const go = dirs.find(([dx, dy]) => { const x = o.x + dx, y = o.y + dy; return x >= kx0 && x <= kx1 && y >= ky0 && y <= ky1 && isOpen(z, x, y) && !(vis?.isVisible?.(x, y) ?? true) && Math.hypot(x - p.x, y - p.z) > 1.6; });
  const rot = ((o.rot + (Math.random() < 0.5 ? 1 : 3)) % 4) as 0 | 1 | 2 | 3;
  op('objMove', { z: z.key, uid: o.uid, x: go ? o.x + go[0] : o.x, y: go ? o.y + go[1] : o.y, rot });
  at((o.state as { v?: number }).v === 1 || (o.state as { v?: number }).v === 5 ? 'plush_squeak' : 'woodsqk', o.x + 0.5, o.y + 0.5, 0.18);
}
let sys = false;
bus.on('enterZone', (z: Zone) => {
  if (sys || z?.key !== ZK) return;
  const g = G as unknown as { addSystem?: (s: { name: string; update: (dt: number) => void }) => void };
  if (!g.addSystem) return;
  sys = true;
  g.addSystem({ name: 'hotelWing', update: (dt: number) => { try { wingTick(dt); } catch (e) { console.warn('hotelWing', e); } } });
});

// dev: serve from the nearest dish in a close-up, hold the moment, tune the hands, move a toy now
if (typeof window !== 'undefined' && import.meta.env?.DEV) (window as unknown as { __wing?: unknown }).__wing = {
  serve(key = 'bf_counter', slot: 'la' | 'lb' = 'la') {
    const p = G.local, z = G.getZone(p?.zoneKey ?? '') as Zone | undefined; if (!p || !z) return false;
    let best: TileObject | null = null, bd = 1e9;
    for (const o of z.objects.values()) if (o.key === key) { const [x, y] = centreOf(o), d = Math.hypot(x - p.x, y - p.z); if (d < bd) { bd = d; best = o; } }
    if (!best) return false;
    const sv = servesOf(best).find((q) => q.slot === slot) ?? servesOf(best)[0];
    p.actions.clear(); p.actions.add(new ServeAction(p, best, sv));
    return { uid: best.uid, kind: sv.kind, lv: sv.lv, at: dishAt(best, sv.slot) };
  },
  hold(t = 2.0) { (scene as unknown as { t: number }).t = t; scene.frozen = true; return true; },
  go() { scene.frozen = false; return true; },
  tune(h: Partial<ServeFp['hold']>) { Object.assign(scene.hold, h); return scene.hold; },
  toy() { tToy = 0; return true; },
};
