// First-person eating and drinking, seen from the survivor's own eyes: a full
// close-up (src/fp/fp.ts) puts the room you are standing in behind your hands,
// and you hold the food over its floor. The food is a faceted model with a
// dense pixel-art skin (foodMesh.ts, fpTex.ts); every bite dents it for real
// and shows the inside (crumb, flesh, filling). Tins, bottles, soda, canteen
// and mug carry printed labels, condensation and scuffs. A plate from the Halcyon's
// buffet (src/game/hotelWing.ts) is eaten off its own china: the portion on it
// shrinks spoonful by spoonful, a soup or a cereal sinks in its bowl. Click / tap / Space to
// bite: the food lunges, CHOMP, crumbs fly and fall to the floor, the view bobs
// as you chew; wrappers tear off and drop, cores and bones fall when you are
// done. No floating UI: the body HUD steps aside while you eat (the bites still
// reach the stomach). Drinking tilts the bottle up for gulps. Leave it alone and
// you keep eating slowly; move or press Esc to stop.
// Round 19: a bag of chips (crisps, pretzels, popcorn) is eaten from the bag: both hands tear it open, the right
// one dips in, comes out with a chip and brings it up; Esc folds the top over and puts the bag back (what is left
// stays in it); the last chip crumples the empty bag and drops it.
import * as THREE from 'three';
import { fring } from '../touch/facet';
import { G } from '../../game/G';
import { bus } from '../../core/events';
import { fpGroup, fpClaim, fpRelease, fpOwner, fpCamera, fpBlendLinear } from '../../fp/fp';
import { fpArmsFor, gripFor, type FpArm, type HandPose, type PoseDef } from '../../fp/hands';
import { itemDef, freshness, type Item, type FluidType } from '../../items/item';
import { punch, shake } from '../../gfx/juice';
import { mix, shade } from './pix';
import type { BodyHud } from './bodyHud';
import { FoodModel, formFor, type Kind, type Recipe } from './foodMesh';
import { propTex } from './fpTex';
import { gem, fbox, jitter, fcapsule } from '../touch/facet';
import { closeMesh, steelMat } from '../../fp/closeMesh';
import { metalEnv } from '../../craft/metal';
import { FOOD, servedKind, chinaPlate, chinaBowl, portion, sheet, lump as foodLump, type FoodKind } from '../../content/foodArt';

interface Debris { m: THREE.Mesh; v: THREE.Vector3; w: THREE.Vector3; life: number }
/** the word printed on a tin or a bottle: the last word of its name */
const labelWord = (name: string) => (name.replace(/[^A-Za-z ]/g, ' ').trim().split(/\s+/).pop() || '').toUpperCase().slice(0, 7);

const MAXC = 120;
/** crumb size (m) */
const CS = 0.006;
const AUTO_BITE = 2.4, AUTO_GULP = 1.8;

interface Crumb { p: THREE.Vector3; v: THREE.Vector3; life: number; s: number; c: THREE.Color; g: number; on: boolean }

/** keyword → [kind, skin, flesh] */
const LOOKS: [RegExp, Kind, number, number][] = [
  [/apple/, 'fruit', 0xc8202a, 0xf2e2b0], [/orange|tangerine|mandarin/, 'fruit', 0xf08a1a, 0xf8b448], [/pear|lime/, 'fruit', 0x9ac040, 0xf0eab8],
  [/peach|apricot/, 'fruit', 0xf09a6a, 0xf8c070], [/tomato/, 'fruit', 0xd82818, 0xf05a40], [/onion/, 'fruit', 0xc8a070, 0xf0e8d8], [/potato/, 'fruit', 0xa8804a, 0xf0e0a0],
  [/banana/, 'long', 0xf0d040, 0xf8f0c8], [/carrot/, 'long', 0xf07a18, 0xf89a3a], [/cucumber|zucchini/, 'long', 0x3a7a2a, 0xd8f0b0], [/corn/, 'long', 0xf0d040, 0xf8e070],
  [/sandwich|burger|sub\b/, 'sandwich', 0xd8a050, 0xf4e8c8],
  [/bread|loaf|bun\b|toast|baguette|roll\b|bagel/, 'loaf', 0xb87a3a, 0xf2e2c2],
  [/cookie|biscuit|cracker|wafer|muffin|cake|pie|brownie|donut|doughnut|pastry/, 'cookie', 0xc8904a, 0xe8c080],
  [/chocolate|candy|ration|granola|protein|energy bar|nougat|toffee|fudge|\bbar\b/, 'bar', 0x6a3a1a, 0x8a5028],
  [/cheese/, 'cheese', 0xf0c040, 0xf8d860], [/egg/, 'egg', 0xf6f2e6, 0xf0b020],
  [/fish|salmon|trout|carp|eel/, 'fish', 0xa8b4bc, 0xf0a888],
  [/steak|meat|jerky|sausage|bacon|ham\b|chicken|rat\b|flesh|leg|rib|chop|patty|liver|heart|mutton|venison|drumstick/, 'meat', 0x7a3a18, 0xc8785a],
  [/cereal|rice|porridge|oat|noodle|pasta|salad|stew|soup|chili/, 'bowl', 0xd8b070, 0xf0d898],
];
const ING: Record<string, [Kind, number, number]> = {
  meat: ['meat', 0x7a3a18, 0xc8785a], fish: ['fish', 0xa8b4bc, 0xf0a888], fruit: ['fruit', 0xd84a2a, 0xf2d8a0], grain: ['loaf', 0xc89048, 0xf0dcb0],
  sweet: ['bar', 0x6a3a1a, 0x8a5028], dairy: ['cheese', 0xf0e0b0, 0xf8f0d8], veg: ['fruit', 0x4a9a3a, 0xc8e8a0], egg: ['egg', 0xf6f2e6, 0xf0b020],
  sauce: ['bowl', 0xb83a1a, 0xd85a2a], spice: ['blob', 0xa8582a, 0xc87a3a], weird: ['weird', 0x6a2aff, 0x3af2ff],
};
/** a buffet dish's surface and inside colours (the spoonful carries the first) */
const SERVED: Record<string, [number, number]> = {
  rice: [0xf4efe2, 0xfaf6ec], egg: [0xf6e27a, 0xfff4c8], noodle: [0xf0d088, 0xf8e4a8], roast: [0x9a5a3a, 0xc88a6a], sausage: [0x8a4a2a, 0xd8a080],
  bacon: [0xc8604a, 0xf0b0a0], potato: [0xe0b050, 0xf4e0a0], beans: [0xc8602a, 0xe08040], salad: [0x6aa83a, 0xc8e890], fruit: [0xf0a040, 0xf8d080],
  soup: [0xd88a3a, 0xf0b060], curry: [0xc8801a, 0xe8a040], roll: [0xc88a48, 0xf4e4c4], cake: [0x6a3a1a, 0xf0d8b0], cereal: [0xe8c070, 0xfaf6ec],
};
const FLUID: Record<string, number> = {
  water: 0x8ac8f0, tainted: 0x8a9a6a, almond: 0xe8dcc0, gasoline: 0xd0b840, bleach: 0xeef4e4, juice: 0xf0a020,
  soda: 0x5a2a10, alcohol: 0xd8a040, milk: 0xf8f8f0, coolant: 0x40e040, static: 0x9a6aff,
};

function recipe(it: Item): Recipe {
  const d = itemDef(it.key);
  const f = d.food!;
  const s = (d.key + ' ' + d.name).toLowerCase().replace(/_/g, ' ');
  let kind: Kind = 'blob', skin = 0xb08a5a, flesh = 0xd8b888;
  const hit = LOOKS.find((l) => l[0].test(s));
  if (f.canned || f.leaves === 'empty_can' || /\bcan\b|canned|tin\b|beans|ravioli|spaghetti/.test(s)) { kind = 'can'; skin = 0xa84a2a; flesh = 0xc86a3a; if (hit) { skin = hit[2]; flesh = hit[3]; } if (/bean/.test(s)) { skin = 0xa8502a; flesh = 0xc87040; } }
  else if (hit) { kind = hit[1]; skin = hit[2]; flesh = hit[3]; }
  else if (f.ingredient && ING[f.ingredient]) [kind, skin, flesh] = ING[f.ingredient];
  if (f.ingredient === 'weird' || /static|glitch|void|anomal|almond water/.test(s)) kind = 'weird';
  const fr = freshness(it);
  const cooked = (it.cooked ?? 0) >= 1 && (it.cooked ?? 0) < 1.6;
  const burnt = (it.cooked ?? 0) >= 1.6;
  const raw = !!f.raw && !cooked && !burnt;
  if (raw && (kind === 'meat' || kind === 'fish')) { skin = kind === 'fish' ? 0xb8c0c8 : 0xb83040; flesh = kind === 'fish' ? 0xf09080 : 0xd85060; }
  if (burnt) { skin = mix(skin, 0x1e140c, 0.7); flesh = mix(flesh, 0x5a3a20, 0.4); }
  if (fr === 'stale') { skin = mix(skin, 0x8a8a6a, 0.2); flesh = mix(flesh, 0x9a9a7a, 0.15); }
  if (fr === 'rotten') { skin = mix(skin, 0x6a7a3a, 0.45); flesh = mix(flesh, 0x8a8a4a, 0.4); }
  const wrap = d.tint ?? (kind === 'bar' ? 0x7a7a3a : 0xc8c0b0);
  const bad: Recipe['bad'] = fr === 'rotten' ? 'rotten' : raw ? 'raw' : (f.poison ?? 0) > 0.2 ? 'poison' : '';
  // a plate from the buffet: eaten off its china with the spoon
  const served = servedKind(d.key) ?? (d.key === 'bf_cereal' ? 'cereal' : null);
  if (served) {
    const [sk, fl] = SERVED[served] ?? [skin, flesh];
    return { kind: 'bowl', skin: fr === 'rotten' ? mix(sk, 0x6a7a3a, 0.45) : sk, flesh: fl, wrap, extra: 0x3a1a0a, crunchy: /roll|cereal|bacon|salad/.test(served), juicy: /fruit|roast|sausage|curry|soup/.test(served),
      hot: served !== 'cereal' && !!FOOD[served as FoodKind]?.hot && fr !== 'rotten', bad, label: d.name, served };
  }
  return {
    kind, skin, flesh, wrap, extra: kind === 'sandwich' ? 0x6ac040 : kind === 'cheese' ? 0xd8a020 : 0x3a1a0a,
    crunchy: /apple|carrot|cracker|biscuit|cookie|chip|toast|granola|bar\b|ration|cucumber|corn|nut/.test(s) || burnt || kind === 'bar' || kind === 'cookie',
    juicy: kind === 'fruit' || kind === 'meat' || kind === 'fish' || kind === 'long',
    hot: cooked && (it.age ?? 99) < 1.5, bad, label: d.name,
    // the real food it is, from its key and its name together
    form: formFor(s, kind, cooked),
  };
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3();
const _hd = new THREE.Vector3(0.04, 0.03, 0.04);
const _t = new THREE.Vector3(), _d = new THREE.Vector3(), _z = new THREE.Vector3(), _x = new THREE.Vector3(), _g = new THREE.Vector3(), _mb = new THREE.Matrix4();
/** long foods are held by the far end */
const LONG = new Set<Kind>(['bar', 'long', 'meat', 'fish', 'loaf', 'sandwich']);
/** the buffet china in the hand: a dinner plate, a soup bowl */
const _pt = new THREE.Vector3(), _pf = new THREE.Vector3(), _pn = new THREE.Vector3();
const PLATE_R = 0.092, BOWL_R = 0.066, BOWL_H = 0.05;
const _c = new THREE.Color();
/** eaten piece by piece out of the bag */
const BAGGED = /chips|crisps|pretzel|popcorn|nuts\b|trail mix/;
const _bm = new THREE.Vector3(), _mo = new THREE.Vector3();

export class EatFp {
  static hints = 0;
  active = false;
  private mode: 'eat' | 'drink' = 'eat';
  private act: any = null;
  private root: THREE.Group | null = null;
  private grip = new THREE.Group();
  private food = new THREE.Group();
  private cMesh: THREE.InstancedMesh | null = null;
  private model: FoodModel | null = null;
  /** how much of the item is left (0..1) */
  private left = 1;
  private crumbs: Crumb[] = [];
  /** the shared smooth first-person arms (src/fp/hands.ts) */
  private arms: { right: FpArm; left: FpArm } | null = null;
  private props = new Map<string, THREE.Object3D>();
  private prop: THREE.Object3D | null = null;
  private liquid: THREE.Mesh | null = null;
  private spoon: THREE.Group | null = null;
  private lump: THREE.Mesh | null = null;
  private rec: Recipe | null = null;
  private t = 0; private raise = 0; private lunge = -1; private chew = -1; private refuse = -1; private lowerT = -1;
  private idle = 0; private combo = 0; private lastBite = -9; private bites = 0;
  private pendingJar: { t: number; c: number; s: number; bad: boolean }[] = [];
  private drunk = 0; private gulpT = -1; private fluidC = 0x8ac8f0; private fluidType: FluidType = 'water';
  private catcher: HTMLDivElement | null = null;
  private debris: Debris[] = [];
  private item: Item | null = null;
  private key = (e: KeyboardEvent) => this.onKey(e);
  // the bag of chips
  private bagMode = false;
  private bag: THREE.Group | null = null;
  private bagMouth: THREE.Group | null = null;
  private chip: THREE.Mesh | null = null;
  private bagOpen = 0; private dip = -1; private dipBy = false;

  constructor(private hud: BodyHud) {
    bus.on('fpLost', (name: string) => { if (name === 'eat' && this.active) this.finish(true); });
  }

  // =================================================================== start / end
  startEat(a: any): boolean {
    const it: Item = a.it;
    const d = itemDef(it.key);
    if (!d.food || d.food.pills || !G.pr?.overlayScene || this.active) return false;
    if (!this.hud.canEat()) { bus.emit('think', a.p, ['I can\'t. Not another bite.', 'My stomach says no.', 'Too full.'][Math.floor(Math.random() * 3)]); G.audio?.flat?.('bh_swallow', 'voice', 0.4, 0.7); a.done = true; return true; }
    if (!fpClaim('eat', 5, { cinematic: 'full' })) return false;
    this.ensure();
    this.mode = 'eat'; this.act = a; this.rec = recipe(it);
    this.begin();
    this.buildFood(it);
    this.item = it;
    this.openDom();
    this.bagMode = BAGGED.test((it.key + ' ' + d.name).toLowerCase().replace(/_/g, ' '));
    this.setupBag(it);
    // a wrapped thing: the torn-off end of the wrapper drops to the floor
    if (this.rec.kind === 'bar' && !this.bagMode) setTimeout(() => { if (this.active && this.mode === 'eat') this.drop('wrapper', 0.6); }, 450);
    if (this.rec.bad === 'rotten') bus.emit('think', a.p, ['It smells wrong.', 'Is that... fuzz?', 'Don\'t look at it. Just eat.'][Math.floor(Math.random() * 3)]);
    G.audio?.ui?.('bh_wrap', 0.4);
    return true;
  }
  startDrink(a: any): boolean {
    const it: Item = a.it;
    if (!it?.fluid || !G.pr?.overlayScene || this.active) return false;
    if (!fpClaim('eat', 5, { cinematic: 'full' })) return false;
    this.ensure();
    this.mode = 'drink'; this.act = a; this.rec = null;
    this.bagMode = false; this.setupBag(null);
    this.fluidType = it.fluid.type; this.fluidC = FLUID[it.fluid.type] ?? 0x8ac8f0;
    this.begin();
    this.buildDrink(it);
    this.item = it;
    this.openDom();
    // the cap comes off and falls (not a canteen's: that one's on a chain)
    setTimeout(() => { if (this.active && this.mode === 'drink' && this.liquidKind !== 'canteen' && this.liquidKind !== 'mug') this.drop('cap', 0.4); }, 380);
    G.audio?.ui?.('band_tick', 0.2);
    return true;
  }
  private begin() {
    this.active = true; this.t = 0; this.raise = 0; this.lunge = -1; this.chew = -1; this.refuse = -1; this.lowerT = -1;
    this.idle = 0; this.combo = 0; this.lastBite = -9; this.bites = 0; this.drunk = 0; this.gulpT = -1;
    this.pendingJar.length = 0;
    for (const c of this.crumbs) c.on = false;
    for (const d of this.debris) { d.m.removeFromParent(); d.m.geometry.dispose(); (d.m.material as THREE.Material).dispose(); }
    this.debris.length = 0;
    const p = G.local;
    if (p && this.arms) { const look = { skin: p.app?.skin ?? 0xe8b98f, sleeve: 0xeeb415 }; this.arms.right.setLook(look); this.arms.left.setLook(look); }
    this.root!.visible = true;
  }
  /** the action ended (moved away, Esc, item gone) */
  end(a?: any) { if (!this.active || (a && a !== this.act)) return; this.finish(false); }
  abort(_why: string) { if (!this.active) return; const a = this.act; this.finish(false); if (a) { a.done = true; } }
  private finish(lost: boolean) {
    // throw whatever was mid-swallow into the jar now
    for (const j of this.pendingJar) this.hud.jar.bite(j.c, j.s, j.bad);
    this.pendingJar.length = 0;
    this.active = false;
    const a = this.act; this.act = null;
    if (a && !a.done) a.done = true;
    if (this.catcher) { const c = this.catcher; this.catcher = null; c.classList.add('out'); setTimeout(() => c.remove(), 400); }
    window.removeEventListener('keydown', this.key, true);
    if (G.input) G.input.pointerOverUI = false;
    if (!lost && fpOwner() === 'eat') { const cam = fpCamera(); cam.position.set(0, 0, 0); cam.rotation.set(0, 0, 0); if (cam.fov !== 30) { cam.fov = 30; cam.updateProjectionMatrix(); } fpRelease('eat'); }
    if (this.root) this.root.visible = false;
  }

  // =================================================================== scene
  private ensure() {
    if (this.root) return;
    const g = this.root = fpGroup('eat');
    // a warm key from above left, a soft room fill, a cool rim that picks out the edges, and a low glint light so the
    // wet and waxy surfaces (fruit skin, a glaze, meat juices, china) catch a real highlight
    g.add(new THREE.HemisphereLight(0xfff2dc, 0x4a3428, 1.05));
    const key = new THREE.DirectionalLight(0xfff0dc, 1.9); key.position.set(-0.5, 0.8, 0.6); g.add(key);
    const rim = new THREE.DirectionalLight(0xc8d8ff, 0.85); rim.position.set(0.6, 0.35, -0.8); g.add(rim);
    const glint = new THREE.PointLight(0xfff8f0, 0.5, 1.4, 1.6); glint.position.set(0.14, 0.08, 0.02); g.add(glint);
    // crumbs: small soft lumps
    const lumpGeo = new THREE.IcosahedronGeometry(0.5, 0);
    const cm = this.cMesh = new THREE.InstancedMesh(lumpGeo, new THREE.MeshLambertMaterial({ flatShading: true, color: 0xffffff }), MAXC);
    cm.instanceMatrix.setUsage(THREE.DynamicDrawUsage); cm.count = 0; cm.frustumCulled = false;
    cm.setColorAt(0, _c.setHex(0xffffff));
    for (let i = 0; i < MAXC; i++) this.crumbs.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, s: 1, c: new THREE.Color(), g: 1, on: false });
    this.grip.add(this.food);
    g.add(this.grip, cm);
    this.arms = fpArmsFor(G.local);
    g.add(this.arms.right.root, this.arms.left.root);
    // spoon for cans and bowls
    const sp = this.spoon = new THREE.Group();
    // a polished spoon: a flattened tapering handle and a deep oval bowl, mirror steel
    const steel = steelMat(); steel.side = THREE.DoubleSide;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0032, 0.13, 18), steel); handle.scale.set(1.5, 1, 0.45); handle.rotation.x = Math.PI / 2; handle.position.z = 0.07; sp.add(handle);
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.018, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), steel); bowl.scale.set(1, 0.5, 1.4); bowl.rotation.x = Math.PI; sp.add(bowl);
    // the spoonful: a soft, glistening heap
    const lumpGeo2 = new THREE.SphereGeometry(0.013, 20, 12); { const pa = lumpGeo2.attributes.position as THREE.BufferAttribute; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i); const k = 1 + 0.12 * Math.sin(x * 900) * Math.sin(z * 700) + 0.08 * Math.sin(y * 1100); pa.setXYZ(i, x * k, y * k, z * k); } lumpGeo2.computeVertexNormals(); }
    const lump = this.lump = new THREE.Mesh(lumpGeo2, new THREE.MeshPhysicalMaterial({ color: 0xc86a3a, roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.3, envMap: metalEnv(), envMapIntensity: 0.3 })); lump.scale.set(1, 0.55, 1.2); lump.position.y = 0.004; sp.add(lump);
    g.add(sp);
  }
  private propFor(kind: string, word = ''): THREE.Object3D {
    const key = kind + ':' + word;
    let o = this.props.get(key);
    if (o) return o;
    const g = new THREE.Group();
    // smooth, physically lit packaging: printed paper and enamel are satin, tinplate is real metal
    const L = (o2: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0, ...o2 });
    const metal = new THREE.MeshStandardMaterial({ color: 0xc8ccd2, metalness: 0.85, roughness: 0.28, envMap: metalEnv(), envMapIntensity: 1 });
    if (kind === 'can') {
      // a printed tin: the label wraps the body, rolled rims and pressed ribs, the lid peeled back on its hinge
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.09, 32, 1, true), L({ map: propTex('can', word, 0xb83a1a), side: THREE.DoubleSide })); c.position.y = 0.03; c.rotation.y = Math.PI; g.add(c);
      const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.004, 32), metal); bot.position.y = -0.014; g.add(bot);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.002, 32), metal); lid.position.set(0.02, 0.09, -0.03); lid.rotation.x = -1.1; g.add(lid);
      const rimG = fring(0.0425, 0.0025, 32, 8).rotateX(Math.PI / 2);
      for (const y of [0.075, -0.012]) { const rm = new THREE.Mesh(rimG, metal); rm.position.y = y; g.add(rm); }
      // a jagged opened edge where the opener went round
      for (let i = 0; i < 8; i++) { const a2 = (i / 8) * Math.PI * 2; const t2 = new THREE.Mesh(new THREE.ConeGeometry(0.004, 0.007, 3), metal); t2.position.set(Math.cos(a2) * 0.04, 0.078, Math.sin(a2) * 0.04); t2.rotation.z = (i % 2 ? 0.3 : -0.3); g.add(t2); }
    } else if (kind === 'bowl') {
      // a deep white china bowl with a blue band (the same china as the Halcyon's buffet)
      g.add(closeMesh('bf_soup', (mb) => { chinaBowl(mb, 0, -0.0175, 0, 0.075, 0.0525); }));
    } else if (kind === 'bottle' || kind === 'canteen') {
      const can = kind === 'canteen';
      const glass = L({ color: can ? 0x5a6a3a : 0xd8f0f8, transparent: !can, opacity: can ? 1 : 0.35, depthWrite: can });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.16, 32, 1, true), can ? L({ map: propTex('canteen') }) : glass); g.add(body);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.03, 0.05, 32, 1, true), glass); neck.position.y = 0.105; g.add(neck);
      // the canteen's cap hangs on its chain; a bottle's has come off and dropped
      if (can) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.016, 32), L({ color: 0x2a2a2a })); cap.position.set(0.03, 0.118, 0.01); cap.rotation.z = 1.4; g.add(cap); }
      // a threaded neck ring
      const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.0145, 0.0145, 0.012, 32), glass); thread.position.y = 0.134; g.add(thread);
      if (!can) {
        const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.0345, 0.0345, 0.05, 32, 1, true), L({ map: propTex('bottle', word, 0x2a6ab0) })); lab.rotation.y = Math.PI; lab.position.y = 0.035; g.add(lab);
        // condensation beads on the cold glass
        const dew = new THREE.Mesh(new THREE.CylinderGeometry(0.0352, 0.0352, 0.15, 32, 1, true), L({ map: propTex('drops'), transparent: true, alphaTest: 0.5 })); dew.position.y = 0.003; g.add(dew);
      } else {
        const strap = new THREE.Mesh(fring(0.0355, 0.003, 32, 8).rotateX(Math.PI / 2), L({ color: 0x3a3020 })); strap.position.y = 0.05; g.add(strap);
      }
    } else if (kind === 'dcan') {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.12, 32), L({ map: propTex('dcan', word) })); c.rotation.y = Math.PI; g.add(c);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.033, 0.01, 32), metal); top.position.y = 0.064; g.add(top);
      const tab = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.002, 0.02), metal); tab.position.set(0, 0.07, 0.008); tab.rotation.x = 0.5; g.add(tab);
      const dew = new THREE.Mesh(new THREE.CylinderGeometry(0.0338, 0.0338, 0.11, 32, 1, true), L({ map: propTex('drops'), transparent: true, alphaTest: 0.5 })); g.add(dew);
    } else if (kind === 'mug') {
      const mat = L({ map: propTex('mug'), side: THREE.DoubleSide });
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.09, 32, 1, true), mat); m.rotation.y = Math.PI; g.add(m);
      const plain = L({ color: 0xe8e4dc });
      const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.004, 32), plain); bot.position.y = -0.044; g.add(bot);
      const h = new THREE.Mesh(fring(0.022, 0.006, 20, 8, Math.PI), plain); h.position.x = 0.04; h.rotation.z = -Math.PI / 2; g.add(h);
      const lip = new THREE.Mesh(fring(0.04, 0.003, 32, 8).rotateX(Math.PI / 2), L({ color: 0x2a4a7a })); lip.position.y = 0.045; g.add(lip);
    }
    g.visible = false;
    this.root!.add(g);
    this.props.set(key, g);
    return g;
  }

  private clearModel() { if (this.model) { this.model.dispose(); this.model = null; } }
  private buildFood(it: Item) {
    const r = this.rec!;
    this.clearModel();
    const m = this.model = new FoodModel(r, (Math.random() * 1e6) | 0);
    this.food.add(m.group);
    m.group.position.set(0, r.kind === 'can' ? 0.07 - m.half.y : r.kind === 'bowl' ? 0.032 : 0, 0);
    // a half-eaten thing comes back half-eaten
    const eaten = Math.max(0, Math.min(0.95, it.eaten ?? 0));
    this.left = 1 - eaten;
    for (let i = 0; i < Math.round(eaten * 8); i++) m.bite(this.mouthFor(m), 1, () => {});
    m.setLevel(this.left);
    this.food.rotation.set(0, 0, 0); this.food.position.set(0, 0, 0); this.food.scale.setScalar(1);
    for (const p of this.props.values()) p.visible = false;
    this.prop = null; this.liquid = null;
    const cont = r.kind === 'can' || r.kind === 'bowl';
    this.spoon!.visible = cont;
    this.clearServed();
    if (r.served) {
      // a buffet plate: its own china and the portion on it; the hidden model still takes the bites
      m.mesh.visible = false;
      this.buildServed(r.served, it.key, (Math.random() * 1e4) | 0);
      (this.lump!.material as THREE.MeshLambertMaterial).color.setHex(r.skin);
      this.lump!.visible = false;
    } else if (cont) {
      this.prop = this.propFor(r.kind, labelWord(r.label)); this.prop.visible = true;
      this.food.add(this.prop);
      (this.lump!.material as THREE.MeshLambertMaterial).color.setHex(r.skin);
      this.lump!.visible = false;
    }
  }
  // ---- a served plate or bowl from the buffet
  private served: { g: THREE.Group; heap: THREE.Mesh | null; kind: string; key: string; seed: number; floor: number; bowl: boolean } | null = null;
  private clearServed() {
    const s = this.served; if (!s) return;
    s.g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); });
    s.g.removeFromParent(); this.served = null;
  }
  private buildServed(kind: string, key: string, seed: number) {
    const g = new THREE.Group(), bowl = kind === 'soup' || kind === 'curry' || kind === 'cereal';
    let floor = 0;
    g.add(closeMesh(key, (mb) => { floor = bowl ? chinaBowl(mb, 0, 0, 0, BOWL_R, BOWL_H) : chinaPlate(mb, 0, 0, 0, PLATE_R); }));
    g.position.y = bowl ? -0.012 : -0.004;
    this.food.add(g);
    this.served = { g, heap: null, kind, key, seed, floor, bowl };
    this.setServed(this.left);
  }
  /** the portion as it is now (k of it left): a smaller heap with fewer pieces, a lower soup */
  private setServed(k: number) {
    const s = this.served; if (!s) return;
    if (s.heap) { s.heap.removeFromParent(); s.heap.geometry.dispose(); s.heap = null; }
    if (k <= 0.02) return;
    s.heap = closeMesh(s.key, (mb) => {
      if (s.bowl) {
        // the surface sits at a height in the bowl; its edge tucks under the china wall there
        const y = s.floor + (BOWL_H * 0.8 - (s.floor)) * Math.max(0.1, k), t = y / BOWL_H;
        const wall = BOWL_R * (t > 0.4 ? 0.74 + ((t - 0.4) / 0.57) * 0.21 : 0.4 + ((t - 0.12) / 0.28) * 0.34);
        if (s.kind === 'cereal') {
          sheet(mb, 0, y, 0, wall, wall, 'fd_cream', { segs: 12, bump: (x, z) => 0.0008 * Math.sin(x * 90) * Math.sin(z * 80) });
          const n = Math.round(10 + 14 * k);
          for (let i = 0; i < n; i++) { const q = Math.sqrt((i + 0.5) / n) * wall * 0.8, an = i * 2.4 + s.seed; foodLump(mb, Math.cos(an) * q, y + 0.002, Math.sin(an) * q, 0.011, 0.0035, 0.009, i % 4 ? 'fd_flakes' : 'fd_rings', { segs: 8, rings: 4 }); }
        } else portion(mb, s.kind as FoodKind, 0, y, 0, wall, s.seed, 1);
      } else portion(mb, s.kind as FoodKind, 0, s.floor, 0, PLATE_R * 0.62, s.seed, k);
    });
    s.g.add(s.heap);
  }

  private buildDrink(it: Item) {
    const s = (it.key + ' ' + itemDef(it.key).name).toLowerCase();
    const kind = /mug|cup|thermos|kettle/.test(s) ? 'mug' : /soda|cola|beer|\bcan\b/.test(s) ? 'dcan' : /canteen|flask/.test(s) ? 'canteen' : 'bottle';
    this.clearModel(); this.clearServed(); this.left = 1;
    for (const p of this.props.values()) p.visible = false;
    this.spoon!.visible = false;
    const fw: Record<string, string> = { water: 'WATER', juice: 'JUICE', milk: 'MILK', soda: 'FIZZ', alcohol: 'GIN', tainted: 'WATER', almond: 'ALMOND' };
    this.prop = this.propFor(kind, fw[it.fluid?.type ?? 'water'] ?? labelWord(itemDef(it.key).name)); this.prop.visible = true;
    this.food.add(this.prop);
    this.food.rotation.set(0, 0, 0); this.food.position.set(0, 0, 0);
    if (!this.liquid) {
      this.liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 1, 32), new THREE.MeshPhysicalMaterial({ color: 0x8ac8f0, transparent: true, opacity: 0.85, roughness: 0.08, clearcoat: 1, envMap: metalEnv(), envMapIntensity: 0.6 }));
      this.food.add(this.liquid);
    }
    this.liquid.visible = kind === 'bottle' || kind === 'mug';
    (this.liquid.material as THREE.MeshLambertMaterial).color.setHex(this.fluidC);
    const cap = itemDef(it.key).fluidCap ?? 1;
    this.liquidFrac = Math.max(0.05, Math.min(1, (it.fluid?.amount ?? 0) / cap));
    this.liquidKind = kind;
  }
  private liquidFrac = 1; private liquidKind = 'bottle';

  /** where the bite comes from, in the model's space: the mouth, or a spoon above the bowl */
  private mouthFor(m: FoodModel): THREE.Vector3 {
    const k = m.r.kind;
    if (k === 'can' || k === 'bowl') return _w.set((Math.random() - 0.5) * m.half.x, m.half.y + 0.05, (Math.random() - 0.5) * m.half.z);
    this.root!.updateMatrixWorld(true);
    return m.mesh.worldToLocal(_w.set(0, -0.02, 0.05));
  }
  private crumbFrom(m: FoodModel) {
    return (x: number, y: number, z: number, c: number) => {
      _v.set(x, y, z); m.mesh.localToWorld(_v); this.root!.worldToLocal(_v);
      this.spawnCrumb(_v, c, 1);
    };
  }
  private spawnCrumb(at: THREE.Vector3, col: number, g: number, sc = 0.6, vel?: THREE.Vector3) {
    for (const c of this.crumbs) if (!c.on) {
      c.on = true; c.p.copy(at); c.c.setHex(col); c.life = 0.7 + Math.random() * 0.6; c.s = CS * sc * (0.6 + Math.random() * 0.7); c.g = g;
      if (vel) c.v.copy(vel); else c.v.set((Math.random() - 0.5) * 0.4, Math.random() * 0.3 - 0.05, 0.02 + Math.random() * 0.12);
      return;
    }
  }

  // =================================================================== input
  /** an invisible catcher takes the clicks and taps (no panel, no hint on screen) */
  private openDom() {
    const c = this.catcher = document.createElement('div');
    c.className = 'bh-eat';
    c.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (e.button === 2) { this.stopByUser(); return; } this.click(); });
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    c.addEventListener('pointerenter', () => { if (G.input) G.input.pointerOverUI = true; });
    document.body.appendChild(c);
    if (G.input) G.input.pointerOverUI = true;
    window.addEventListener('keydown', this.key, true);
  }
  private onKey(e: KeyboardEvent) {
    if (!this.active) return;
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (this.bagMode && this.lowerT < 0 && this.left > 0) { G.audio?.ui?.('bh_wrap', 0.4); this.lowerFinish(); } else this.stopByUser(); }
    else if ((e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); this.click(); }
  }
  private stopByUser() { const a = this.act; if (a?.p) a.p.actions.clear(); else this.finish(false); }

  private click() {
    if (!this.active || this.lowerT >= 0 || this.raise < 0.6) return;
    if (this.mode === 'drink') this.gulp(true); else if (this.bagMode) this.startDip(true); else this.bite(true);
  }
  /** a hand into the bag for the next chip */
  private startDip(byClick: boolean) {
    if (this.dip >= 0 || this.bagOpen < 0.95 || this.lowerT >= 0) return;
    if (!this.hud.canEat()) { this.bite(byClick); return; }
    this.dip = 0; this.dipBy = byClick; this.idle = 0;
    G.audio?.ui?.('bh_wrap', 0.18);
  }
  /** the bag: crinkled foil, torn open along the top, chips showing at the mouth */
  private setupBag(it: Item | null) {
    if (!this.bagMode || !it) { if (this.bag) this.bag.visible = false; if (this.chip) this.chip.visible = false; return; }
    if (!this.bag) {
      const g = this.bag = new THREE.Group();
      const d = itemDef(it.key);
      const tint = d.tint ?? 0xd8402e;
      const cv = document.createElement('canvas'); cv.width = 64; cv.height = 80;
      const c = cv.getContext('2d')!;
      // printed foil: the brand colour, a sunburst oval with chips on it, crinkle highlights
      c.fillStyle = '#' + tint.toString(16).padStart(6, '0'); c.fillRect(0, 0, 64, 80);
      for (let y = 0; y < 80; y += 2) { c.fillStyle = `rgba(255,255,255,${0.04 + 0.05 * Math.abs(Math.sin(y * 0.37))})`; c.fillRect(0, y, 64, 1); }
      c.fillStyle = '#f2c840'; c.beginPath(); c.ellipse(32, 42, 22, 15, -0.2, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#c8721a'; c.beginPath(); c.ellipse(32, 42, 22, 15, -0.2, 0, Math.PI * 2); c.lineWidth = 2; c.strokeStyle = '#a8501a'; c.stroke();
      for (const [x, y, r] of [[25, 44, 7], [36, 40, 8], [31, 50, 6]] as [number, number, number][]) { c.fillStyle = '#f0c060'; c.beginPath(); c.ellipse(x, y, r, r * 0.7, 0.4, 0, Math.PI * 2); c.fill(); c.fillStyle = 'rgba(160,90,20,.5)'; c.fillRect(x - 2, y - 1, 2, 1); c.fillRect(x + 1, y + 1, 2, 1); }
      c.fillStyle = '#fff3c8'; c.font = 'bold 11px Alagard, monospace'; c.textAlign = 'center'; c.fillText(labelWord(d.name) || 'CHIPS', 32, 22);
      for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * 0.35})`; c.fillRect(Math.random() * 64, Math.random() * 80, 1 + Math.random() * 4, 1); }
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, 74, 64, 6); c.fillRect(0, 0, 64, 4);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter;
      const foil = new THREE.MeshLambertMaterial({ map: tex, flatShading: true });
      const body = new THREE.Mesh(jitter(fbox(0.12, 0.16, 0.05, 0.25), 0.004, 7), foil);
      g.add(body);
      // the torn mouth: a crinkled rim round a dark inside, chips showing
      const mouth = this.bagMouth = new THREE.Group(); mouth.position.y = 0.08; g.add(mouth);
      const inside = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.004, 0.04), new THREE.MeshLambertMaterial({ color: 0x1a1008 }));
      mouth.add(inside);
      const rimM = new THREE.MeshLambertMaterial({ color: 0xc8c8c0, flatShading: true });
      for (const s2 of [-1, 1]) { const r = new THREE.Mesh(jitter(fbox(0.122, 0.018, 0.006, 0.3), 0.003, 5), s2 > 0 ? rimM : foil); r.position.set(0, 0.006, s2 * 0.024); mouth.add(r); }
      // chips: thin curled discs, golden with a few darker edges
      const chipM = new THREE.MeshLambertMaterial({ color: 0xf0c45a, flatShading: true });
      const chipD = new THREE.MeshLambertMaterial({ color: 0xd89a38, flatShading: true });
      const chipG = new THREE.CylinderGeometry(0.0105, 0.0105, 0.0014, 11, 1);
      { const pa = chipG.attributes.position as THREE.BufferAttribute; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i); const r = Math.hypot(x, z); pa.setY(i, pa.getY(i) + (x * x - z * z * 0.4) * 22 + (r > 0.009 ? (Math.sin(i * 7.3) * 0.0008) : 0)); pa.setX(i, x * (1 + Math.sin(i * 3.1) * 0.07)); } chipG.computeVertexNormals(); }
      for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(chipG, i % 3 ? chipM : chipD); m.position.set(-0.045 + i * 0.015, 0.004 + (i % 2) * 0.006, (i % 3 - 1) * 0.008); m.rotation.set(0.9 + i * 0.7, i * 1.3, 0.5 - i * 0.2); mouth.add(m); }
      const chip = this.chip = new THREE.Mesh(chipG, chipM); chip.scale.setScalar(1.1); chip.visible = false;
      g.scale.setScalar(0.62);
      this.root!.add(g, chip);
    }
    this.bag.visible = true; this.chip!.visible = false;
    this.bagOpen = 0; this.dip = -1;
    if (this.model) this.model.group.visible = false;
    this.bagMouth!.scale.set(1, 1, 0.2);
  }

  private bite(byClick: boolean) {
    const a = this.act, r = this.rec; if (!a || !r) return;
    if (this.lunge >= 0 && this.lunge < 0.5) return;
    // a full stomach turns it away
    if (!this.hud.canEat()) {
      this.refuse = 0;
      G.audio?.flat?.('bh_swallow', 'voice', 0.5, 0.7);
      bus.emit('think', a.p, ['I can\'t. Not another bite.', 'My stomach says no.', 'Too full. It\'s coming back up if I try.'][Math.floor(Math.random() * 3)]);
      shake(0.08, 0.2);
      if (this.bites > 0) setTimeout(() => this.act === a && this.lowerFinish(), 650);
      return;
    }
    const fast = this.t - this.lastBite < 0.75;
    this.combo = fast ? this.combo + 1 : 1;
    this.lastBite = this.t;
    this.idle = 0;
    this.lunge = 0; this.chew = 0;
    this.bites++;
    // how much one bite takes: about eight bites to a whole thing, a third more when wolfed down
    const m = this.model;
    const portionLeft = Math.max(0, (a.portion ?? 1) - (a.bitten ?? 0));
    let amt = Math.min(0.125 * (fast ? 1.3 : 1), portionLeft, this.left);
    if (m && !this.bagMode) {
      const moved = m.bite(this.mouthFor(m), fast ? 1.15 : 1, this.crumbFrom(m));
      if (!moved) amt = this.left;
    }
    this.left = Math.max(0, this.left - amt);
    if (m) { m.setLevel(this.left); if (this.left <= 0.001) m.group.visible = false; }
    this.setServed(this.left);
    if (amt > 0) a.bite?.(amt);
    const res = { col: mix(r.flesh, r.skin, 0.3) };
    // juice: crunch, crumbs, a punch of the camera
    const crunchy = r.crunchy;
    G.audio?.flat?.(crunchy ? 'bh_crunch' : 'bh_soft', 'sfx', 0.75, (0.92 + Math.random() * 0.16) * (1 + Math.min(4, this.combo - 1) * 0.04));
    if (r.juicy) for (let i = 0; i < 6; i++) this.spawnCrumb(_w.set((Math.random() - 0.5) * 0.04, -0.03 + Math.random() * 0.02, -0.25), mix(r.flesh, 0xffffff, 0.35), 1.4, 0.35, _v.set((Math.random() - 0.5) * 0.5, 0.15 + Math.random() * 0.25, 0.05 + Math.random() * 0.15));
    if (r.bad) for (let i = 0; i < 5; i++) this.spawnCrumb(_w.set((Math.random() - 0.5) * 0.06, 0, -0.3), 0x8ab84a, -0.3, 0.8, _v.set((Math.random() - 0.5) * 0.2, 0.15 + Math.random() * 0.2, 0.1));
    punch(crunchy ? 0.025 : 0.015, 0.14);
    if (r.bad && this.bites === 1) bus.emit('think', a.p, r.bad === 'rotten' ? 'Rotten. Keep it down.' : r.bad === 'raw' ? 'Raw. That will cost me.' : 'That tastes wrong.');
    // the bite goes down to the jar a moment later
    const bad = !!r.bad && (r.bad === 'rotten' ? Math.random() < 0.8 : Math.random() < 0.45) && this.bites <= 2;
    this.pendingJar.push({ t: 0.5, c: res.col, s: Math.min(1.4, amt * 6), bad });
    if (this.left <= 0 || (a.bitten ?? 0) >= (a.portion ?? 1) - 0.01) setTimeout(() => this.act === a && this.lowerFinish(), 520);
  }
  private gulp(byClick: boolean) {
    const a = this.act; if (!a || this.gulpT >= 0) return;
    if (!this.hud.canEat() && this.hud.jar.fill > 1.0) { this.refuse = 0; bus.emit('think', a.p, 'I\'ll throw up if I drink any more.'); return; }
    this.gulpT = 0; this.idle = 0; this.bites++;
    const target = a.litres ?? 0.25;
    const sip = Math.min(0.09, Math.max(0.01, target - this.drunk));
    const got = a.gulp?.(sip) ?? sip;
    this.drunk += got;
    const it: Item = a.it;
    const cap = itemDef(it.key).fluidCap ?? 1;
    this.liquidFrac = Math.max(0, Math.min(1, (it.fluid?.amount ?? 0) / cap));
    G.audio?.flat?.('bh_gulp', 'voice', 0.7, 0.9 + Math.random() * 0.2);
    punch(0.012, 0.18);
    setTimeout(() => this.hud.jar.gulp(this.fluidC), 380);
    // a dribble down the chin falls away
    for (let i = 0; i < 3; i++) this.spawnCrumb(_w.set((Math.random() - 0.5) * 0.02, -0.05, -0.22), this.fluidC, 1.6, 0.6, _v.set((Math.random() - 0.5) * 0.1, -0.05, 0.05));
    if (this.fluidType === 'bleach' || this.fluidType === 'gasoline' || this.fluidType === 'coolant') { shake(0.3, 0.4); if (this.bites === 1) bus.emit('think', a.p, 'It burns. It burns all the way down.'); if (Math.random() < 0.6) setTimeout(() => this.hud.jar.crack(), 400); }
    if (this.drunk >= target - 0.005 || !it.fluid || it.fluid.amount <= 0.005) setTimeout(() => this.act === a && this.lowerFinish(), 700);
  }
  private lowerFinish() {
    if (!this.active || this.lowerT >= 0) return;
    this.lowerT = 0;
    if (this.mode === 'eat' && this.left <= 0) {
      G.audio?.ui?.('bh_wrap', 0.35); G.audio?.flat?.('bh_swallow', 'voice', 0.45);
      // what is left over drops to the floor: a core, a bone, the crumpled wrapper, a crust
      const k = this.rec?.kind;
      if (this.bagMode) { this.drop('crumple', 0); if (this.bag) this.bag.visible = false; }
      else if (k === 'fruit') this.drop('core', 0); else if (k === 'bar') this.drop('crumple', 0); else if (k === 'meat' && /bone|leg|rib|drumstick|chop/i.test(this.rec?.label ?? '')) this.drop('bone', 0);
      else if (k === 'loaf' || k === 'sandwich') this.drop('crust', 0);
    }
  }
  /** throw a scrap down out of the hands: it tumbles to the floor below the view */
  private drop(what: 'wrapper' | 'crumple' | 'core' | 'bone' | 'crust' | 'cap', delay: number) {
    const r = this.rec;
    let geo: THREE.BufferGeometry, col = 0xffffff;
    if (what === 'wrapper') { geo = jitter(fbox(0.03, 0.002, 0.05, 0.2), 0.003, 3); col = r?.wrap ?? 0xc8c0b0; }
    else if (what === 'crumple') { geo = gem(0.018, 1, 0.35, 7); col = r?.wrap ?? 0xc8c0b0; }
    else if (what === 'core') { geo = jitter(fcapsule(0.008, 0.045, 5), 0.003, 2); col = 0xe8d8a0; }
    else if (what === 'bone') { geo = fcapsule(0.006, 0.06, 5); col = 0xf2ecd8; }
    else if (what === 'crust') { geo = jitter(fbox(0.04, 0.012, 0.014, 0.3), 0.003, 5); col = r?.skin ?? 0xb87a3a; }
    else { geo = gem(0.012, 0, 0.1, 4); geo.scale(1, 0.6, 1); col = 0x2a7ad8; }
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: col, flatShading: true }));
    this.root!.updateMatrixWorld(true);
    this.grip.getWorldPosition(m.position);
    m.position.y += 0.01;
    this.root!.add(m);
    const v = new THREE.Vector3(0.05 + Math.random() * 0.12, 0.05 + Math.random() * 0.05, 0.02);
    const w = new THREE.Vector3((Math.random() - 0.5) * 18, (Math.random() - 0.5) * 18, (Math.random() - 0.5) * 18);
    this.debris.push({ m, v, w, life: 3 + delay });
    G.audio?.ui?.(what === 'wrapper' || what === 'crumple' ? 'bh_wrap' : 'bh_plop', 0.25);
  }
  private stepDebris(dt: number) {
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.v.y -= 2.2 * dt;          // the view is close: a gentle fall reads as dropping to the floor below
      d.v.multiplyScalar(1 - dt * 0.4);
      d.m.position.addScaledVector(d.v, dt);
      d.m.rotation.x += d.w.x * dt; d.m.rotation.y += d.w.y * dt; d.m.rotation.z += d.w.z * dt;
      d.life -= dt;
      if (d.life <= 0 || d.m.position.y < -1.2) { d.m.removeFromParent(); d.m.geometry.dispose(); (d.m.material as THREE.Material).dispose(); this.debris.splice(i, 1); }
    }
  }
  // =================================================================== per frame
  update(dt: number) {
    if (!this.active) return;
    if (fpOwner() !== 'eat') { this.finish(true); return; }
    this.t += dt;
    const a = this.act;
    if (!a) { this.finish(false); return; }
    // the shared cut (fp.ts) drives the entrance: the food comes up with the hands as the camera pushes in
    this.raise = Math.max(this.raise, Math.min(1, fpBlendLinear() * 1.05));
    // swallowed bites reach the jar
    for (let i = this.pendingJar.length - 1; i >= 0; i--) {
      const j = this.pendingJar[i];
      j.t -= dt;
      if (j.t <= 0) { this.hud.jar.bite(j.c, j.s, j.bad); G.audio?.ui?.('bh_plop', 0.35); if (j.bad) G.audio?.ui?.('bh_crack', 0.5); this.pendingJar.splice(i, 1); }
    }
    // lazy eating: no click for a while takes a slow bite anyway
    this.idle += dt;
    if (this.lowerT < 0 && this.raise >= 1 && this.idle > (this.mode === 'drink' ? AUTO_GULP : AUTO_BITE)) { if (this.mode === 'drink') this.gulp(false); else if (this.bagMode) this.startDip(false); else this.bite(false); this.idle = 0; }
    if (this.bagMode) {
      // the hands tear the top open once it is up; then each dip brings one chip to the mouth
      if (this.raise > 0.6 && this.bagOpen < 1) { const was = this.bagOpen; this.bagOpen = Math.min(1, this.bagOpen + dt / 0.45); if (was < 0.4 && this.bagOpen >= 0.4) { G.audio?.ui?.('bh_wrap', 0.5); punch(0.01, 0.12); } }
      if (this.dip >= 0) {
        const was = this.dip;
        this.dip += dt / 0.78;
        if (was < 0.36 && this.dip >= 0.36) G.audio?.ui?.('bh_wrap', 0.22);
        if (was < 0.8 && this.dip >= 0.8) this.bite(this.dipBy);
        if (this.dip >= 1) this.dip = -1;
      }
    }
    if (this.lunge >= 0) { this.lunge += dt / 0.16; if (this.lunge >= 1) this.lunge = -1; }
    if (this.chew >= 0) {
      const prev = this.chew;
      this.chew += dt / 0.62;
      for (const k of [0.3, 0.62]) if (prev < k && this.chew >= k) G.audio?.flat?.('bh_chew', 'sfx', 0.45, 0.9 + Math.random() * 0.2);
      if (this.chew >= 1) { this.chew = -1; if (this.t - this.lastBite > 0.55) G.audio?.flat?.('bh_swallow', 'voice', 0.3, 1); }
    }
    if (this.gulpT >= 0) { this.gulpT += dt / 0.55; if (this.gulpT >= 1) this.gulpT = -1; }
    if (this.refuse >= 0) { this.refuse += dt / 0.5; if (this.refuse >= 1) this.refuse = -1; }
    if (this.lowerT >= 0) { this.lowerT += dt / 0.32; if (this.lowerT >= 1) { const act = this.act; this.finish(false); if (act) act.done = true; return; } }
    this.pose(dt);
    if (this.arms) {
      const tr = Math.max(0, ((G.local?.body.panic ?? 0) - 40) / 60);
      this.arms.right.tremor = tr; this.arms.left.tremor = tr;
      this.arms.right.update(dt); this.arms.left.update(dt);
    }
    // a hot meal steams; rotten food has a few flies
    const r = this.rec;
    if (r?.hot && Math.random() < dt * 7) this.spawnCrumb(_w.set(this.grip.position.x + (Math.random() - 0.5) * 0.06, this.grip.position.y + 0.04, this.grip.position.z), 0xf4f4f0, -0.12, 0.9, _v.set((Math.random() - 0.5) * 0.04, 0.05, 0.02));
    if (r?.bad === 'rotten' && Math.random() < dt * 3) this.spawnCrumb(_w.set(this.grip.position.x + (Math.random() - 0.5) * 0.1, this.grip.position.y + 0.05, this.grip.position.z), 0x101010, 0, 0.5, _v.set((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.2));
    this.stepCrumbs(dt);
    this.stepDebris(dt);
  }

  private pose(_dt: number) {
    const t = this.t;
    const ease = (x: number) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;
    const up = this.lowerT >= 0 ? 1 - this.lowerT * this.lowerT : ease(this.raise);
    const sway = Math.sin(t * 1.3) * 0.004, bob = Math.sin(t * 2.1) * 0.003;
    const lunge = this.lunge >= 0 ? Math.sin(this.lunge * Math.PI) : 0;
    const no = this.refuse >= 0 ? Math.sin(this.refuse * Math.PI * 3) * (1 - this.refuse) : 0;
    const cam = fpCamera();
    // chewing bobs the view; a gulp tips the head back
    const chew = this.chew >= 0 ? Math.abs(Math.sin(this.chew * Math.PI * 3)) * (1 - this.chew) : 0;
    const g = this.gulpT >= 0 ? Math.sin(Math.min(1, this.gulpT) * Math.PI) : 0;
    // focus pull: the lens settles onto the food as it arrives
    const fov = 30 + (1 - up) * 7;
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    cam.position.set(0, -chew * 0.006, 0);
    cam.rotation.set(chew * 0.03 + g * 0.18, no * 0.12, Math.sin(t * 0.9) * 0.006);
    const yOff = (1 - up) * -0.22;
    const r = this.rec;
    if (this.mode === 'drink') {
      // the bottle comes up and tips towards you on each gulp
      this.grip.position.set(0.035 + sway, -0.075 + bob + yOff + g * 0.03, -0.36 + g * 0.06);
      this.grip.rotation.set(0.35 + g * 0.9, 0, -0.2 - g * 0.35);
      this.food.position.set(0, 0, 0); this.food.rotation.set(0, 0, 0);
      if (this.liquid && this.liquid.visible) {
        const h = 0.15 * Math.max(0.01, this.liquidFrac) * (this.liquidKind === 'mug' ? 0.55 : 1);
        this.liquid.scale.set(1, h, 1);
        this.liquid.position.y = (this.liquidKind === 'mug' ? -0.043 : -0.078) + h / 2;
      }
      this.holdAt('right', this.liquidKind === 'mug' ? 'mug' : this.liquidKind === 'can' || this.liquidKind === 'dcan' ? 'can' : 'bottle', this.food, 0, -0.035, 0.0, [0.22, -0.34, -0.12], [-0.8, 0.2, 0.6]);
      this.rest('left', yOff);
      return;
    }
    if (this.bagMode && this.bag) {
      // left hand holds the bag low, its mouth tipped toward you; the right goes in and out
      const fold = this.lowerT >= 0 && this.left > 0 ? this.lowerT : 0;
      this.bag.position.set(-0.045 + sway, -0.07 + bob + yOff, -0.36);
      this.bag.rotation.set(0.75, 0.25, 0.08);
      const op = this.bagOpen * (1 - fold);
      this.bagMouth!.scale.set(1 + op * 0.12, 1, 0.2 + op * 1.2);
      this.bagMouth!.rotation.x = fold * 1.2;
      this.root!.updateMatrixWorld(true);
      this.bagMouth!.getWorldPosition(_bm);
      _mo.set(0.0, -0.035, -0.2);
      const k = this.dip;
      const chip = this.chip!;
      if (k >= 0) {
        // into the mouth of the bag (0 .. .36), a pinch (.36 .. .44), up to the mouth (.44 .. .8)
        const a = k < 0.36 ? k / 0.36 : 1, b = k < 0.44 ? 0 : Math.min(1, (k - 0.44) / 0.36);
        const e1 = a * a * (3 - 2 * a), e2 = b * b * (3 - 2 * b);
        const rest = _t.set(0.1, -0.14 + yOff, -0.34);
        const pos = _w.copy(rest).lerp(_v.copy(_bm).add(_s.set(0, -0.01, 0)), e1).lerp(_mo, e2);
        if (k >= 0.8) pos.lerp(rest, Math.min(1, (k - 0.8) / 0.2));
        chip.visible = k >= 0.4 && k < 0.8;
        chip.position.copy(pos).add(_s.set(-0.012, 0.012, -0.004));
        chip.rotation.set(0.8, k * 3, 0.3);
        const arm = this.arms!.right;
        arm.pose(k > 0.3 && k < 0.82 ? 'pinch' : 'open');
        this.holdAt('right', k > 0.3 && k < 0.82 ? 'pinch' : 'open', chip.parent!, pos.x, pos.y, pos.z, [0.24, -0.36, -0.1], [-0.6, 0.35, 0.6]);
      } else {
        chip.visible = false;
        this.holdAt('right', 'relaxed', this.root!, 0.1, -0.15 + yOff, -0.34, [0.26, -0.4, -0.1], [-0.6, 0.35, 0.6]);
      }
      this.holdAt('left', 'bag', this.bag, -0.05, -0.03, 0.0, [-0.2, -0.4, -0.16], [0.5, 0.6, 0.5]);
      return;
    }
    const cont = r && (r.kind === 'can' || r.kind === 'bowl');
    if (cont) {
      // left hand holds the can / bowl low, the right brings the spoon up; a buffet plate or bowl is held up in view,
      // tipped toward you so the portion shows
      const sv = this.served;
      if (sv && !sv.bowl) { this.grip.position.set(-0.01 + sway, -0.065 + bob + yOff, -0.46); this.grip.rotation.set(0.72, 0.15, 0); }
      else if (sv) { this.grip.position.set(-0.02 + sway, -0.085 + bob + yOff, -0.42); this.grip.rotation.set(0.62, 0.2, 0); }
      else { this.grip.position.set(-0.035 + sway, -0.095 + bob + yOff, -0.4); this.grip.rotation.set(0.6, 0.2, 0); }
      const sp = this.spoon!;
      const s = this.lunge >= 0 ? lunge : 0;
      // (beside a held-up plate the spoon waits low at the right, clear of the food)
      // (and comes up to the mouth handle-down, so the gloved hand stays under the frame and only the spoonful shows)
      // (the handle runs off to the right, so the gloved fingers on it stay in the frame all the way up to the mouth)
      if (sv) sp.position.set(0.11 - s * 0.08, -0.095 + s * 0.06 + yOff, -0.38 + s * 0.14);
      else sp.position.set(0.05 - s * 0.03, -0.07 + s * 0.04 + yOff, -0.34 + s * 0.1);
      sp.rotation.set(0.32 + s * 0.05, 1.0 - s * 0.1, 0.12);
      this.lump!.visible = this.lunge >= 0 && this.lunge < 0.5;
      this.holdAt('right', 'spoon', sp, 0, 0, 0.068, sv ? [0.34, -0.3, -0.12] : [0.3, -0.3, -0.14], [-0.2, 0.75, 0.6]);
      if (sv) {
        // a plate or a bowl lies flat on the left hand: the forearm runs back along the china's own slope from under it
        // and off the bottom of the frame to the left, so the fingers stay under the china (a cupped hand came up
        // through the soup)
        this.root!.updateMatrixWorld(true);
        const ly = sv.bowl ? -0.018 : -0.006, lz = sv.bowl ? BOWL_R * 0.35 : PLATE_R * 0.85;
        const tl = this.food.localToWorld(_pt.set(0, ly, lz));
        const fw = _pf.set(0, 0, 1).transformDirection(this.food.matrixWorld), nn = _pn.set(0, 1, 0).transformDirection(this.food.matrixWorld);
        this.holdAt('left', sv.bowl ? 'bowl' : 'plate', this.food, 0, ly, lz, [tl.x + fw.x * 0.26 - 0.1, tl.y + fw.y * 0.26 - 0.02, tl.z + fw.z * 0.26], [nn.x, nn.y, nn.z]);
      } else this.holdAt('left', r && r.kind === 'bowl' ? 'bowl' : 'can', this.food, 0, r && r.kind === 'bowl' ? -0.02 : -0.01, 0, [-0.22, -0.36, -0.14], r && r.kind === 'bowl' ? [0.3, 0.9, 0.2] : [0.95, 0.2, 0.25]);
      return;
    }
    // held food: angled so the near end points at the mouth; it lunges in on a bite
    this.grip.position.set(0.02 + sway - lunge * 0.012, -0.04 + bob + yOff + lunge * 0.018, -0.42 + lunge * 0.13);
    this.grip.rotation.set(0.25 + lunge * 0.2, 0.75 + Math.sin(t * 0.7) * 0.05, 0.2);
    this.food.position.set(0, 0, 0);
    const h = this.model?.half ?? _hd;
    if (r && LONG.has(r.kind)) {
      // the held end is the far (+x) end; the left hand rests low
      this.holdAt('right', gripFor('cyl', Math.max(0.006, Math.min(h.y, h.z) * 0.9)), this.food, h.x * 0.62, 0, 0, [0.22, -0.34, -0.1], [-0.7, 0.3, 0.6]);
      this.rest('left', yOff);
    } else {
      // round things: the right hand holds it from behind, the left cups it from below
      // the fingers spread round it from behind (the grip fitted to its size); the left cups it from below
      this.holdAt('right', gripFor('ball', Math.max(0.018, Math.min(0.06, (h.x + h.y + h.z) / 3))), this.food, h.x * 0.1, 0, -h.z * 0.1, [0.24, -0.32, -0.16], [-0.85, 0.2, 0.45]);
      this.holdAt('left', 'cup', this.food, -h.x * 0.2, -h.y * 1.1, h.z * 0.1, [-0.18, -0.38, -0.18], [0.25, 0.95, 0.15]);
    }
  }

  /** put an arm's grip on a point of an object: the forearm comes from below toward it, the palm toward palmHint */
  private holdAt(side: 'right' | 'left', pose: HandPose | PoseDef, on: THREE.Object3D, lx: number, ly: number, lz: number, elbow: [number, number, number], palmHint: [number, number, number]) {
    const arm = this.arms?.[side]; if (!arm) return;
    arm.pose(pose);
    this.root!.updateMatrixWorld(true);
    const target = on.localToWorld(_t.set(lx, ly, lz));
    const dir = _d.set(target.x - elbow[0], target.y - elbow[1], target.z - elbow[2]).normalize();
    const z = _z.set(palmHint[0], palmHint[1], palmHint[2]);
    z.addScaledVector(dir, -z.dot(dir)).normalize();
    const x = _x.crossVectors(dir, z).normalize();
    _mb.makeBasis(x, dir, z);
    arm.root.quaternion.setFromRotationMatrix(_mb);
    arm.root.position.set(elbow[0], elbow[1], elbow[2]);
    arm.root.updateMatrixWorld(true);
    const g = arm.grip.getWorldPosition(_g);
    arm.root.position.x += target.x - g.x; arm.root.position.y += target.y - g.y; arm.root.position.z += target.z - g.z;
  }
  /** an arm at rest, low in the frame */
  private rest(side: 'right' | 'left', yOff: number) {
    const arm = this.arms?.[side]; if (!arm) return;
    arm.pose('relaxed');
    const s = side === 'left' ? -1 : 1;
    arm.root.position.set(s * 0.17, -0.42 + yOff * 0.6 + Math.sin(this.t * 1.7) * 0.003, -0.3);
    arm.root.rotation.set(-0.35, 0, -s * 0.35);
  }

  private stepCrumbs(dt: number) {
    const m = this.cMesh!;
    let n = 0;
    for (const c of this.crumbs) {
      if (!c.on) continue;
      c.life -= dt;
      if (c.life <= 0 || c.p.z > -0.14) { c.on = false; continue; }
      c.v.y -= 2.6 * c.g * dt;
      c.p.addScaledVector(c.v, dt);
      _m.compose(c.p, _q.setFromAxisAngle(_w.set(0.3, 1, 0.2).normalize(), c.life * 9), _s.setScalar(c.s * Math.min(1, c.life * 3)));
      m.setMatrixAt(n, _m); m.setColorAt(n, c.c);
      n++;
    }
    m.count = n;
    if (n) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
}
