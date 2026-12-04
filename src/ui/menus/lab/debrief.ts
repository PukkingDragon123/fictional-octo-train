// THE DEBRIEF TRAY (round 32): a field contract paid (src/game/contracts.ts settle), shown in the lab, on the dissection
// table: a steel pay tray with a green leather blotter, two brass-footed tally counters behind it (the dollars, the
// research points) whose drums roll up as the pay comes in, banknote bundles and coins dropping onto the leather, the
// valuables the contract paid in (their own models) landing in a row in front, the rare node's chip in a green glow,
// the trade's medal. Everything bounces as it lands, with the game's recorded sounds; a press makes a piece hop.
// Then it all lifts off the tray (the valuables are on the delivery dock already) and the lab goes on.
//   new DebriefTray(mats, hots)        built once with the research room (rooms/research.ts)
//   await tray.play(payout, say)       the sequence; Escape / Enter / Space hurries it
import * as THREE from 'three';
import type { FMats } from '../scene/pixtex';
import type { Hot } from '../monitor/stage';
import { FacetBuilder, at, cbox, prism, lathe, bolt, C, glowCard, gameSound } from '../monitor/props';
import { itemModel } from '../front/build/props3d';
import { bitText } from '../../../gfx/bitfont';
import { mxIconAnim, type IconKind } from '../../machine/decor';
import { treeNodes } from '../../../game/unitTree';
import { nodeModel } from '../research/models';
import type { Payout } from '../../../game/contracts';

/** the tray's centre on the dissection table (rooms/research.ts TABLE, over its wax tray) and its size */
const TRAY = { x: 0.35, y: 1.012, z: -0.36, w: 0.72, d: 0.48 };
const TRADE_ICON: Record<string, IconKind> = { combat: 'skull', medic: 'flask', engineer: 'wrench', scavenger: 'crate', cook: 'jar', botanist: 'compass', handler: 'key', researcher: 'lens' };

interface Piece {
  o: THREE.Object3D; hot?: Hot;
  rest: THREE.Vector3; yaw: number; t0: number;
  y: number; vy: number; tumble: THREE.Vector3; landed: boolean; hit: boolean;
  sound: [string, number]; scale: number;
}
interface Counter { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; to: number; v: number; t0: number; dur: number; lamp: THREE.MeshBasicMaterial; tick: number; done: boolean; icon: IconKind }

export class DebriefTray {
  group = new THREE.Group();
  active = false;
  private mats: FMats;
  private hots: Hot[];
  private stuff = new THREE.Group();
  private pieces: Piece[] = [];
  private counters: Counter[] = [];
  private light = new THREE.SpotLight(0xfff0d8, 0, 2.4, 0.62, 0.55, 1.4);
  private glow = glowCard(0.28, 0.28, 0x7aff9a, 0.8);
  private t = 0;
  private end = 0;
  private out = -1;
  private done: (() => void) | null = null;
  private noteTex: THREE.Texture;
  private edgeTex: THREE.Texture;

  constructor(mats: FMats, hots: Hot[]) {
    this.mats = mats; this.hots = hots;
    this.group.visible = false;
    this.group.add(this.tray(), this.stuff, this.light, this.light.target);
    // (round 32b: from behind and to the left, so the steel, the brass and the notes throw their shine away from the camera)
    this.light.position.set(TRAY.x - 0.25, TRAY.y + 1.3, TRAY.z - 0.45);
    this.light.target.position.set(TRAY.x, TRAY.y, TRAY.z - 0.05);
    this.light.castShadow = true; this.light.shadow.mapSize.set(512, 512); this.light.shadow.bias = -0.001; this.light.shadow.normalBias = 0.01;
    this.glow.rotation.x = -Math.PI / 2; this.glow.visible = false; this.glow.userData.noGlow = true;
    this.group.add(this.glow);
    this.noteTex = pixTex(noteCanvas());
    this.edgeTex = pixTex(edgeCanvas());
  }

  // ================================================================== the tray and its counters
  private tray(): THREE.Group {
    const g = new THREE.Group();
    const b = new FacetBuilder();
    const { x, y, z, w, d } = TRAY;
    // a pressed-steel tray: the floor, four lipped walls, brass corner caps, rubber feet, rivets along the lips
    b.add('metal', cbox(w, 0.012, d, 0.004), 0xa4acae, at(x, y, z), { rep: 0.3 });
    for (const s of [-1, 1]) {
      b.add('metal', cbox(w + 0.02, 0.04, 0.012, 0.004), 0x8e9698, at(x, y + 0.016, z + s * (d / 2 + 0.004)));
      b.add('metal', cbox(0.012, 0.04, d, 0.004), 0x8e9698, at(x + s * (w / 2 + 0.004), y + 0.016, z));
      // (round 32b: the rolled lips in brushed steel, not chrome: they caught the lamps in a white streak)
      b.add('metal', cbox(w + 0.026, 0.006, 0.02, 0.002), 0xb4babb, at(x, y + 0.037, z + s * (d / 2 + 0.004)));
      b.add('metal', cbox(0.02, 0.006, d, 0.002), 0xb4babb, at(x + s * (w / 2 + 0.004), y + 0.037, z));
    }
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      // (round 32b: the corner caps in a satin brass, not mirror: the front pair flared at the camera)
      b.add('metal', cbox(0.03, 0.044, 0.03, 0.006), 0xb8944c, at(x + sx * (w / 2 + 0.004), y + 0.018, z + sz * (d / 2 + 0.004)));
      b.add('rubber', prism(0.012, 0.014, 8), 0x2a2a2a, at(x + sx * (w / 2 - 0.04), y - 0.012, z + sz * (d / 2 - 0.04)));
    }
    for (let i = -4; i <= 4; i++) for (const s of [-1, 1]) b.add('chrome', bolt(0.004, 0.003), C.steel, at(x + i * (w / 9), y + 0.03, z + s * (d / 2 + 0.011), Math.PI / 2 * s));
    // the green leather blotter (round 32b: a real hide: grain, a saddle-stitched border, the nap rubbed pale where the
    // pay is counted out, ink and a cup ring, scuffs), its brass corners
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.add('metal', cbox(0.036, 0.004, 0.036, 0.001), 0xc09a50, at(x + sx * (w / 2 - 0.045), y + 0.0125, z + sz * (d / 2 - 0.045), 0, Math.PI / 4));
    g.add(b.build(this.mats));
    const hide = pixTex(leatherCanvas()), bw = w - 0.05, bd = d - 0.05;
    const blot = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.006, bd), [
      ...[0, 1].map(() => new THREE.MeshStandardMaterial({ color: 0x24402a, roughness: 0.8 })),
      new THREE.MeshStandardMaterial({ map: hide, bumpMap: hide, bumpScale: 0.4, roughness: 0.76, metalness: 0, color: 0xd4dcd4 }),
      new THREE.MeshStandardMaterial({ color: 0x1c3020, roughness: 0.9 }),
      ...[0, 1].map(() => new THREE.MeshStandardMaterial({ color: 0x24402a, roughness: 0.8 })),
    ]);
    blot.position.set(x, y + 0.009, z); blot.receiveShadow = true;
    g.add(blot);
    // the counters on a brass-footed bar behind the tray: the dollars (a coin on its face), the points (a flask)
    const bar = new FacetBuilder(), cz = z - d / 2 - 0.08, cy = y + 0.002;
    bar.add('brass', cbox(w * 0.92, 0.018, 0.09, 0.005), 0xc8a050, at(x, cy, cz));
    for (const s of [-1, 1]) bar.add('brass', lathe([[0, 0], [0.02, 0], [0.024, 0.01], [0.016, 0.018], [0, 0.018]], 8), 0xb89040, at(x + s * w * 0.42, cy - 0.018, cz));
    g.add(bar.build(this.mats));
    this.counters = [this.counter(g, x - 0.17, cy + 0.009, cz, 'coin', 0xd8b060), this.counter(g, x + 0.17, cy + 0.009, cz, 'flask', 0x7ad89a)];
    return g;
  }
  /** a tally counter: an olive enamel housing, a chrome bezel, a glass over five number drums, its icon enamelled on
   *  the left, a pilot lamp on top, a reset key on the side */
  private counter(g: THREE.Group, x: number, y: number, z: number, icon: IconKind, lampCol: number): Counter {
    const b = new FacetBuilder(), W = 0.27, H = 0.1, D = 0.08;
    b.add('enamel', cbox(W, H, D, 0.014), C.olive, at(x, y + H / 2, z), { rep: 0.3 });
    b.add('enamel', cbox(W - 0.02, 0.012, D - 0.01, 0.004), C.oliveDark, at(x, y + H + 0.004, z));
    b.add('chrome', cbox(0.172, 0.06, 0.008, 0.004), 0xd8dcdc, at(x + 0.035, y + H / 2, z + D / 2 + 0.002));
    b.add('rubber', cbox(0.16, 0.048, 0.006, 0.002), 0x080808, at(x + 0.035, y + H / 2, z + D / 2 + 0.005));
    b.add('enamel', cbox(0.06, 0.06, 0.006, 0.004), 0x262a22, at(x - 0.092, y + H / 2, z + D / 2 + 0.002));
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.add('chrome', bolt(0.005, 0.004), C.steel, at(x + dx * (W / 2 - 0.012), y + H / 2 + dy * (H / 2 - 0.012), z + D / 2 + 0.003, Math.PI / 2));
    b.add('metal', prism(0.009, 0.03, 8), C.dark, at(x + W / 2 + 0.012, y + H * 0.6, z, 0, 0, Math.PI / 2));
    b.add('bakelite', prism(0.016, 0.014, 8), 0xffffff, at(x + W / 2 + 0.03, y + H * 0.6, z, 0, 0, Math.PI / 2));
    b.add('metal', prism(0.012, 0.012, 8), C.dark, at(x - W / 2 + 0.03, y + H + 0.008, z));
    g.add(b.build(this.mats));
    // the drums: a canvas behind the glass
    const cv = document.createElement('canvas'); cv.width = 150; cv.height = 44;
    const tex = pixTex(cv);
    const drums = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.044), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: 0xe8e4d8 }));
    drums.position.set(x + 0.035, y + H / 2, z + D / 2 + 0.0085); drums.userData.noGlow = true;
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.05), new THREE.MeshStandardMaterial({ color: 0xc8e0e8, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.16 }));
    glass.position.set(x + 0.035, y + H / 2, z + D / 2 + 0.0095);
    // the icon enamelled on the face (the machine kit's own model, painted down)
    const ic = document.createElement('canvas'); ic.width = 32; ic.height = 32;
    { const c = ic.getContext('2d')!; c.fillStyle = '#262a22'; c.fillRect(0, 0, 32, 32); const m = mxIconAnim(icon, 26)?.cv; if (m) c.drawImage(m, 0, 0, 32, 32); else { c.fillStyle = icon === 'coin' ? '#d8b060' : '#7ad89a'; c.fillRect(8, 8, 16, 16); } }
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.05), new THREE.MeshBasicMaterial({ map: pixTex(ic), toneMapped: false, color: 0xd8d4c8 }));
    face.position.set(x - 0.092, y + H / 2, z + D / 2 + 0.0055); face.userData.noGlow = true;
    const lamp = new THREE.MeshBasicMaterial({ color: 0x1a120a, toneMapped: false });
    const lm = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.012, 0.018), lamp);
    lm.position.set(x - W / 2 + 0.03, y + H + 0.02, z); lm.userData.noGlow = true;
    lm.userData.col = lampCol;
    g.add(drums, glass, face, lm);
    const k: Counter = { cv, tex, to: 0, v: 0, t0: 1e9, dur: 1, lamp, tick: 0, done: true, icon };
    drawDrums(k);
    return k;
  }

  // ================================================================== the pay
  /** the sequence: the pay lands on the tray and the counters roll; resolves when it has lifted off again */
  play(p: Payout, say?: (line: string) => void): Promise<void> {
    this.clear();
    this.active = true;
    this.group.visible = true;
    this.t = 0; this.out = -1;
    const { x, y, z, w, d } = TRAY, top = y + 0.013;
    let t = 1.0;
    // the cash: bundles stacked in two piles on the left, then coins scattered on the right
    const nb = Math.max(1, Math.min(8, Math.round(p.cash / 40))), nc = Math.max(3, Math.min(9, Math.round(p.cash / 30)));
    for (let i = 0; i < nb; i++) {
      const pile = i % 2, lvl = Math.floor(i / 2);
      this.add(this.bundle(), new THREE.Vector3(x - w * 0.3 + pile * 0.05, top + 0.011 + lvl * 0.022, z + 0.02 - pile * 0.1 + lvl * 0.004), (pile ? 0.2 : -0.12) + lvl * 0.07, t, ['tc_paper', 0.55]);
      t += 0.18;
    }
    const cash0 = 1.0, cash1 = t + 0.4;
    for (let i = 0; i < nc; i++) {
      const a = i * 2.39, r = 0.025 + 0.018 * Math.sqrt(i);
      this.add(this.coin(), new THREE.Vector3(x - w * 0.08 + Math.cos(a) * r, top + 0.002 + (i % 3) * 0.0042, z - 0.02 + Math.sin(a) * r), a, t, [i % 3 === 0 ? 'tithe_jingle' : 'glass_clink', i % 3 === 0 ? 0.32 : 0.12]);
      t += 0.07;
    }
    this.roll(this.counters[0], p.cash, cash0, Math.max(1.2, cash1 - cash0));
    // the points: their counter rolls once the cash is in
    this.roll(this.counters[1], p.rp, t + 0.1, 1.0);
    t += 0.6;
    // the valuables in a row along the front, then the node's chip and the trade's medal on the right
    const extras: [THREE.Object3D, number, [string, number]][] = [];
    for (const key of p.items) { const m = this.item(key); if (m) extras.push([m, 0.11, ['bag_place', 0.5]]); }
    const tn = p.node ? treeNodes().find((n) => n.rn.includes(p.node!)) : undefined;
    if (tn) { const ex = nodeModel(tn).root; const g = new THREE.Group(); g.add(ex); g.scale.setScalar(0.1); g.userData.node = true; extras.push([g, 0.1, ['cy_thunk', 0.5]]); }
    if (p.prof && p.xp) extras.push([this.medal(TRADE_ICON[p.prof] ?? 'gear'), 0.04, ['metal_clank', 0.35]]);
    const n = extras.length, span = Math.min(w * 0.82, Math.max(0, n - 1) * 0.13);
    extras.forEach(([o], i) => {
      const px = n === 1 ? x + w * 0.2 : x + w * 0.2 - span / 2 + (span * i) / Math.max(1, n - 1) + (n > 3 ? -w * 0.12 : 0);
      const pz = z + d * 0.26;
      const box = new THREE.Box3().setFromObject(o);
      this.add(o, new THREE.Vector3(Math.min(x + w / 2 - 0.06, px), top + Math.max(0.006, (box.max.y - box.min.y) / 2), pz), -0.3 + i * 0.25, t, extras[i][2]);
      if (o.userData.node) { this.glow.position.set(px, top + 0.002, pz); }
      t += 0.38;
    });
    this.end = t + 3.2;
    gameSound('cy_powerup', 0.3);
    setTimeout(() => say?.(lineFor(p)), 500);
    window.addEventListener('keydown', this.onKey, true);
    return new Promise((res) => {
      this.done = res;
      // (a hard stop for a slow machine: the tray never holds the lab hostage)
      setTimeout(() => { if (this.done === res && !this.held) this.finish(); }, 45000);
    });
  }
  /** hurry it: everything lands, the counters finish, the pay lifts off */
  skip() { if (!this.active) return; this.held = false; if (this.t < this.end) this.t = Math.max(this.t, this.end - 0.6); }
  /** dev / screenshots (software GL runs a frame every few seconds): every piece due lands at once, the counters read
   *  their totals, and (hold) the tray stays until skip() */
  private held = false;
  settle(hold = false) {
    if (!this.active) return;
    this.held = hold;
    this.t = Math.max(this.t, this.end - 0.8);
    if (hold) this.end = 1e9;
    for (const p of this.pieces) { p.o.visible = true; p.landed = true; p.hit = true; p.vy = 0; p.y = p.rest.y; p.o.position.copy(p.rest); p.o.rotation.set(0, p.yaw, 0); if (p.o.userData.node) this.glow.visible = true; }
    for (const k of this.counters) if (!k.done) { k.v = k.to; k.done = true; k.lamp.color.setHex(0x48dc70); drawDrums(k); }
  }
  private onKey = (e: KeyboardEvent) => { if (!this.active) return; if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); this.skip(); } };
  private roll(k: Counter, to: number, t0: number, dur: number) { k.to = to; k.v = 0; k.t0 = t0; k.dur = dur; k.done = false; drawDrums(k); }
  private add(o: THREE.Object3D, rest: THREE.Vector3, yaw: number, t0: number, sound: [string, number]) {
    o.visible = false;
    o.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    this.stuff.add(o);
    const p: Piece = { o, rest, yaw, t0, y: rest.y + 0.42 + Math.random() * 0.12, vy: 0, tumble: new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).multiplyScalar(5), landed: false, hit: false, sound, scale: o.scale.x };
    // a press makes it hop
    p.hot = { key: 'db:' + this.pieces.length, objs: [o], label: '', press: () => this.hop(p) };
    this.hots.push(p.hot);
    this.pieces.push(p);
  }
  private hop(p: Piece) {
    if (!p.landed || this.out >= 0) return;
    p.landed = false; p.hit = false; p.vy = 1.1 + Math.random() * 0.3;
    p.tumble.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).multiplyScalar(7);
    gameSound('whoosh', 0.12, 1.5);
    this.end = Math.max(this.end, this.t + 1.6);
  }
  private clear() {
    for (const p of this.pieces) { const i = this.hots.indexOf(p.hot!); if (i >= 0) this.hots.splice(i, 1); }
    this.pieces = [];
    this.stuff.clear();
    this.glow.visible = false;
  }
  private finish() {
    this.active = false;
    this.group.visible = false;
    this.clear();
    for (const k of this.counters) { k.to = 0; k.v = 0; k.done = true; drawDrums(k); k.lamp.color.setHex(0x1a120a); }
    window.removeEventListener('keydown', this.onKey, true);
    const cb = this.done; this.done = null;
    cb?.();
  }

  // ================================================================== the pieces
  /** a bundle of notes: the pixel banknote on top and under, the stacked paper edges round it, a paper band */
  private bundle(): THREE.Group {
    const g = new THREE.Group();
    const note = new THREE.MeshStandardMaterial({ map: this.noteTex, roughness: 0.9, color: 0xd8dccc });
    const edge = new THREE.MeshStandardMaterial({ map: this.edgeTex, roughness: 0.92, color: 0xd8dccc });
    const stack = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.02, 0.066), [edge, edge, note, note, edge, edge]);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.0215, 0.0675), new THREE.MeshStandardMaterial({ color: 0xc8a868, roughness: 0.8 }));
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.022, 0.068), new THREE.MeshStandardMaterial({ color: 0x8a3a2a, roughness: 0.7 }));
    g.add(stack, band, stripe);
    return g;
  }
  private coinGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.0042, 14);
  private coin(): THREE.Mesh { return new THREE.Mesh(this.coinGeo, this.mats.brass); }
  /** a valuable the contract paid in, as itself, about a hand across */
  private item(key: string): THREE.Object3D | null {
    const m = itemModel(key);
    if (!m) return null;
    const g = new THREE.Group(); g.add(m);
    const box = new THREE.Box3().setFromObject(m), sz = box.getSize(new THREE.Vector3()), c0 = box.getCenter(new THREE.Vector3());
    m.position.sub(c0);
    g.scale.setScalar(0.12 / Math.max(1e-3, sz.x, sz.y, sz.z));
    return g;
  }
  /** the trade's medal: a brass disc on its back, the trade's icon enamelled on its face */
  private medal(icon: IconKind): THREE.Group {
    const g = new THREE.Group();
    const b = new FacetBuilder();
    b.add('brass', lathe([[0, 0], [0.034, 0], [0.036, 0.004], [0.034, 0.008], [0, 0.008]], 12), 0xe0b860, at(0, -0.004, 0));
    b.add('brass', lathe([[0.026, 0.008], [0.03, 0.008], [0.03, 0.011], [0.026, 0.011]], 12), 0xb89040, at(0, -0.004, 0));
    g.add(b.build(this.mats));
    const cv = document.createElement('canvas'); cv.width = 32; cv.height = 32;
    { const c = cv.getContext('2d')!; c.fillStyle = '#1e3a2a'; c.beginPath(); c.fillRect(4, 4, 24, 24); const m = mxIconAnim(icon, 24)?.cv; if (m) c.drawImage(m, 2, 2, 28, 28); }
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.026, 12), new THREE.MeshStandardMaterial({ map: pixTex(cv), roughness: 0.72, metalness: 0, color: 0xd8d8d0 }));
    f.rotation.x = -Math.PI / 2; f.position.y = 0.0045;
    g.add(f);
    return g;
  }

  // ================================================================== frame
  update(dt: number) {
    if (!this.active) return;
    dt = Math.min(dt, 0.1);
    this.t += dt;
    const t = this.t;
    this.light.intensity = Math.min(1, t / 0.6) * (this.out >= 0 ? Math.max(0, 1 - this.out / 0.5) : 1) * 0.8;
    for (const p of this.pieces) {
      if (t < p.t0) continue;
      p.o.visible = true;
      if (!p.landed) {
        p.vy -= 9.8 * dt; p.y += p.vy * dt;
        if (p.y <= p.rest.y) {
          p.y = p.rest.y;
          if (!p.hit) { p.hit = true; gameSound(p.sound[0], p.sound[1], 0.9 + Math.random() * 0.25); }
          if (Math.abs(p.vy) > 0.5) { p.vy = -p.vy * 0.26; p.tumble.multiplyScalar(0.35); }
          else { p.vy = 0; p.landed = true; }
        }
      }
      const air = p.landed ? 0 : Math.min(1, (p.y - p.rest.y) / 0.2);
      p.o.position.set(p.rest.x, p.y, p.rest.z);
      p.o.rotation.set(p.tumble.x * air * 0.3 + Math.sin(t * 9 + p.t0) * 0.02 * air, p.yaw + p.tumble.y * air * 0.4, p.tumble.z * air * 0.3);
      if (p.o.userData.node) { this.glow.visible = true; (this.glow.material as THREE.MeshBasicMaterial).opacity = 0.55 + 0.25 * Math.sin(t * 3); }
    }
    for (const k of this.counters) {
      if (k.done || t < k.t0) continue;
      const f = Math.min(1, (t - k.t0) / k.dur), e = 1 - Math.pow(1 - f, 3);
      const nv = k.to * e;
      if (Math.floor(nv) !== Math.floor(k.v)) { k.tick -= dt; if (k.tick <= 0) { k.tick = 0.06; gameSound('tc_tick', 0.2, 1.1 + Math.random() * 0.2); } }
      k.v = nv;
      k.lamp.color.setHex(Math.floor(t * 6) % 2 ? 0xd08a2c : 0x5a3a10);
      if (f >= 1) { k.done = true; k.v = k.to; gameSound('mn_ding', 0.35); k.lamp.color.setHex(0x48dc70); }
      drawDrums(k);
    }
    // the end: the pay lifts off the tray and is gone
    if (t >= this.end && !this.held) {
      if (this.out < 0) { this.out = 0; gameSound('whoosh', 0.25, 0.8); }
      this.out += dt;
      const k = Math.min(1, this.out / 0.5), s = 1 - k * k;
      for (const p of this.pieces) { p.o.position.y = p.y + k * 0.18; p.o.scale.setScalar(p.scale * Math.max(0.001, s)); }
      this.glow.visible = false;
      if (this.out >= 0.55) this.finish();
    }
  }
}

// ================================================================== helpers
/** Dr. Calder's line as the pay lands (the subtitle strip) */
function lineFor(p: Payout): string {
  const bits = [`${p.cash} dollars`, `${p.rp} points for the lattice`];
  if (p.items.length) bits.push(p.items.length > 1 ? 'the valuables to the dock' : 'that one to the dock');
  return `${p.title}, paid: ${bits.slice(0, -1).join(', ')} and ${bits[bits.length - 1]}.`;
}
/** five number drums, the last one turning: white digits on black drums, shaded top and bottom like a real counter */
function drawDrums(k: Counter) {
  const c = k.cv.getContext('2d')!, W = k.cv.width, H = k.cv.height, n = 5, cw = Math.floor(W / n);
  c.imageSmoothingEnabled = false;
  c.fillStyle = '#060606'; c.fillRect(0, 0, W, H);
  const v = Math.max(0, k.v);
  for (let i = 0; i < n; i++) {
    const place = Math.pow(10, n - 1 - i), x = i * cw;
    c.fillStyle = '#141414'; c.fillRect(x + 2, 1, cw - 4, H - 2);
    // the drum turns: the ones drum smoothly, the others snap over as the one below them passes nine
    const val = v / place, d0 = Math.floor(val) % 10;
    const lower = v - Math.floor(val) * place, frac = place === 1 ? val - Math.floor(val) : lower >= place - 1 ? lower - (place - 1) : 0;
    const blank = v < place && i < n - 1 && k.to < place;
    if (!blank) for (const [dd, off] of [[d0, -frac], [(d0 + 1) % 10, 1 - frac]] as [number, number][]) {
      const yy = Math.round(H / 2 - 10 + off * (H - 4));
      c.save(); c.beginPath(); c.rect(x + 2, 1, cw - 4, H - 2); c.clip();
      bitText(c, String(dd), x + cw / 2, yy, { color: '#f4f0e0', outline: null, scale: 3, align: 'center' });
      c.restore();
    }
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(0.28, 'rgba(0,0,0,0)'); g.addColorStop(0.72, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.85)');
    c.fillStyle = g; c.fillRect(x + 2, 1, cw - 4, H - 2);
    c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(x + 2, Math.round(H * 0.3), cw - 4, 1);
  }
  // the hairline index across the drums
  c.fillStyle = 'rgba(200,40,30,0.55)'; c.fillRect(0, Math.round(H / 2) + 11, W, 1);
  k.tex.needsUpdate = true;
}
function pixTex(cv: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
/** the Institute's banknote, in pixels: pale green paper, an engraved border, the seal in the middle, corner numerals */
function noteCanvas(): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 28;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#a8c094'; c.fillRect(0, 0, 64, 28);
  for (let i = 0; i < 160; i++) { c.fillStyle = Math.random() < 0.5 ? 'rgba(80,110,70,0.12)' : 'rgba(255,255,240,0.18)'; c.fillRect((Math.random() * 64) | 0, (Math.random() * 28) | 0, 1, 1); }
  c.fillStyle = '#4a6a48'; c.fillRect(1, 1, 62, 1); c.fillRect(1, 26, 62, 1); c.fillRect(1, 1, 1, 26); c.fillRect(62, 1, 1, 26);
  for (let x = 3; x < 61; x += 2) { c.fillStyle = x % 4 ? '#6a8a62' : '#3e5a3c'; c.fillRect(x, 3, 1, 2); c.fillRect(x, 23, 1, 2); }
  // the seal: a ring, a meridian line through it
  c.fillStyle = '#3e5a3c';
  for (let a = 0; a < 32; a++) { const t = (a / 32) * Math.PI * 2; c.fillRect(Math.round(32 + Math.cos(t) * 8), Math.round(14 + Math.sin(t) * 8), 1, 1); }
  c.fillRect(32, 6, 1, 17); c.fillRect(26, 14, 13, 1);
  c.fillStyle = '#8a6a30'; c.fillRect(30, 12, 5, 5);
  bitText(c, '50', 5, 7, { color: '#2e4a2c', outline: null });
  bitText(c, '50', 58, 13, { color: '#2e4a2c', outline: null, align: 'right' });
  return cv;
}
/** round 32b: the blotter's hide, in pixels (about 4.5 mm each): a bottle-green leather with its grain and pores, a darker
 *  rolled edge, a saddle stitch in waxed cream thread a finger's width in, the nap rubbed pale and grey in the middle where
 *  the pay is pushed about, scuffs, an ink blot, the ghost of a cup ring by a corner */
function leatherCanvas(): HTMLCanvasElement {
  const W = 148, H = 96, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d')!;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const img = c.createImageData(W, H), px = img.data;
  // a low-frequency mottle (the hide's own unevenness) and the pebble grain over it
  const mot = (x: number, y: number) => Math.sin(x * 0.11 + Math.sin(y * 0.07) * 2) * 0.5 + Math.sin(y * 0.13 + x * 0.04) * 0.5;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const nx = (x - W / 2) / (W / 2), ny = (y - H / 2) / (H / 2);
    // the wear: paler and greyer towards the middle and the front edge, where hands and coins go
    const wear = Math.max(0, 1 - Math.hypot(nx * 0.9, (ny - 0.25) * 1.25)) * 0.55;
    // (the hide darker towards its edges, where it was never rubbed)
    const edge = Math.max(Math.abs(nx), Math.abs(ny)), dark = edge > 0.8 ? (edge - 0.8) * 0.9 : 0;
    const g = 0.86 + mot(x, y) * 0.12 + (rnd() - 0.5) * 0.22 + ((x * 7 + y * 13) % 5 === 0 ? -0.12 : 0) - dark;
    let r = 30 * g, gr = 64 * g, b = 40 * g;
    r += (88 - r) * wear * 0.55; gr += (100 - gr) * wear * 0.55; b += (78 - b) * wear * 0.55;
    const i = (y * W + x) * 4; px[i] = r; px[i + 1] = gr; px[i + 2] = b; px[i + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  // pores: dark specks, a few in short creases
  for (let i = 0; i < 520; i++) { c.fillStyle = 'rgba(12,30,18,0.45)'; c.fillRect((rnd() * W) | 0, (rnd() * H) | 0, 1, 1); }
  for (let i = 0; i < 26; i++) { const x = rnd() * W, y = rnd() * H, a = rnd() * Math.PI, n = 3 + ((rnd() * 5) | 0); c.fillStyle = 'rgba(14,34,20,0.35)'; for (let k = 0; k < n; k++) c.fillRect((x + Math.cos(a) * k) | 0, (y + Math.sin(a) * k) | 0, 1, 1); }
  // scuffs: short pale strokes, the nap lifted
  for (let i = 0; i < 34; i++) { const x = W * 0.2 + rnd() * W * 0.6, y = H * 0.25 + rnd() * H * 0.6, n = 2 + ((rnd() * 6) | 0); c.fillStyle = `rgba(170,184,150,${0.18 + rnd() * 0.22})`; for (let k = 0; k < n; k++) c.fillRect((x + k) | 0, (y + (k > n / 2 ? 1 : 0)) | 0, 1, 1); }
  // an ink blot (and its splash), a cup ring by the back left corner
  c.fillStyle = 'rgba(10,16,30,0.75)'; c.fillRect(112, 22, 3, 2); c.fillRect(113, 21, 1, 4); c.fillRect(116, 25, 1, 1); c.fillRect(110, 20, 1, 1);
  for (let a = 0; a < 40; a++) { const t = (a / 40) * Math.PI * 2; c.fillStyle = a % 7 === 0 ? 'rgba(60,40,20,0.12)' : 'rgba(60,40,20,0.3)'; c.fillRect(Math.round(26 + Math.cos(t) * 8), Math.round(24 + Math.sin(t) * 8), 1, 1); }
  // the rolled edge: darker, a pale highlight on its crown, the corners rubbed through
  for (let k = 0; k < 4; k++) { c.fillStyle = k === 1 ? 'rgba(150,170,130,0.35)' : `rgba(8,22,12,${0.5 - k * 0.1})`; c.fillRect(k, k, W - 2 * k, 1); c.fillRect(k, H - 1 - k, W - 2 * k, 1); c.fillRect(k, k, 1, H - 2 * k); c.fillRect(W - 1 - k, k, 1, H - 2 * k); }
  // the saddle stitch: waxed cream thread, each stitch slanted a pixel, its holes dark at both ends
  const s = 6;
  const stitch = (x: number, y: number, hz: boolean) => {
    c.fillStyle = 'rgba(8,18,10,0.7)'; c.fillRect(x, y, 1, 1); c.fillRect(hz ? x + 3 : x, hz ? y : y + 3, 1, 1);
    c.fillStyle = '#c4b486'; if (hz) { c.fillRect(x + 1, y, 2, 1); } else { c.fillRect(x, y + 1, 1, 2); }
    c.fillStyle = 'rgba(240,228,190,0.45)'; c.fillRect(hz ? x + 1 : x, hz ? y : y + 1, 1, 1);
  };
  for (let x = s; x < W - s - 3; x += 4) { stitch(x, s, true); stitch(x, H - 1 - s, true); }
  for (let y = s; y < H - s - 3; y += 4) { stitch(s, y, false); stitch(W - 1 - s, y, false); }
  // the thread's channel pressed into the hide just inside it
  c.fillStyle = 'rgba(10,26,14,0.25)'; c.fillRect(s + 2, s + 2, W - 2 * s - 4, 1); c.fillRect(s + 2, H - 3 - s, W - 2 * s - 4, 1); c.fillRect(s + 2, s + 2, 1, H - 2 * s - 4); c.fillRect(W - 3 - s, s + 2, 1, H - 2 * s - 4);
  return cv;
}
/** a bundle's side: paper edges, one line per note, a few a shade off */
function edgeCanvas(): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = 32; cv.height = 16;
  const c = cv.getContext('2d')!;
  for (let y = 0; y < 16; y++) { c.fillStyle = y % 2 ? '#e8ecd8' : (Math.random() < 0.3 ? '#a8b898' : '#c8d4b8'); c.fillRect(0, y, 32, 1); }
  return cv;
}
