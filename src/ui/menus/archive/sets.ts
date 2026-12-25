// THE ARCHIVE'S WORK SETS (round 41; first built for the lattice's action feed in round 25, moved here with its models):
// a training mat, a suture table, a barricaded doorway, a workbench, a range, planters, the grow room, a pen, a store
// room, the research bench, a facility bay. Each is props only, laid out round a unit's spot (`c.set.at`, `yaw`); the
// room's own walls and lamps are the wall's (./wall.ts, ./light.ts). The origin is the middle of the floor, the back
// wall at z = -1.8, the open front at +2.4. A prop that would stand outside a narrow room is left out by the kit.
import * as THREE from 'three';
import { FacetBuilder, at, cbox, prism, bolt, gem, tube, lathe, C, glowCard, Wobble } from '../monitor/props';
import type { Kit } from './kit';

export type SetKey = 'combat' | 'medic' | 'weld' | 'bench' | 'cook' | 'garden' | 'pen' | 'store' | 'lab' | 'grow' | 'fac';
/** prac: the set's own lamp: x, y, z, colour, strength, reach */
export interface SetDef { prac: [number, number, number, number, number, number]; make(c: Kit): void }

export const SETS: Record<SetKey, SetDef> = {
  // ---- TRAINING: rubber mats, a dummy on a sprung post, a heavy bag on a chain, a weapon rack, a bench
  combat: {
    prac: [-1.6, 2.1, -1.5, 0xffd8a0, 2, 4],
    make(c: Kit) {
      const { b, set } = c;
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) b.add('rubber', cbox(1.0, 0.035, 1.0, 0.006), (i + j) % 2 ? 0x2e4a3a : 0x34523e, at(-0.9 + i * 1.02, 0.018, -0.75 + j * 1.02), { rep: 0.4 });
      // the dummy: a weighted tyre base, a sprung steel post, a stuffed canvas torso with tape and straw at the seams
      const dx = -0.55, dz = 0.3;
      b.add('rubber', lathe([[0.12, 0], [0.34, 0], [0.36, 0.06], [0.34, 0.14], [0.12, 0.14]], 12), 0x1e1e1e, at(dx, 0.02, dz));
      b.add('metal', prism(0.05, 0.05, 8), C.steel, at(dx, 0.14, dz));
      b.add('metal', lathe([[0, 0], [0.045, 0], [0.045, 0.06], [0, 0.06]], 8), 0x6a6e70, at(dx, 0.19, dz));
      const dg = new THREE.Group(); dg.position.set(dx, 0.22, dz);
      const db = new FacetBuilder();
      db.add('chrome', prism(0.022, 0.75, 6), 0xffffff, at(0, 0.37, 0));
      db.add('leather', cbox(0.46, 0.62, 0.3, 0.06, 0.12), 0xb89a6a, at(0, 1.0, 0), { rep: 0.3 });
      db.add('leather', cbox(0.22, 0.26, 0.22, 0.05), 0xa88a5a, at(0, 1.47, 0.01), { rep: 0.3 });
      db.add('rubber', prism(0.06, 0.1, 8), 0x6a6a66, at(0, 1.33, 0.01));
      for (const sx of [-1, 1]) db.add('leather', prism(0.06, 0.4, 6), 0xa88a5a, at(sx * 0.3, 1.12, 0.02, 0, 0, sx * 1.2), { rep: 0.3 });
      for (const y of [0.82, 1.18]) db.add('rubber', cbox(0.48, 0.05, 0.32, 0.01), 0x8a8a86, at(0, y, 0));
      for (let i = 0; i < 9; i++) db.add('wood', cbox(0.012, 0.08, 0.012, 0.002), 0xe8c860, at(-0.2 + i * 0.05, 0.7 + (i % 3) * 0.01, 0.13, 0.3 * (i % 2 ? 1 : -1), 0, 0.4 * (i % 3 - 1)));
      db.add('paint', cbox(0.18, 0.18, 0.004, 0.002), 0xa8382a, at(0, 1.06, 0.152));
      db.add('paint', cbox(0.09, 0.09, 0.004, 0.002), 0xe8e2d0, at(0, 1.06, 0.155));
      dg.add(db.build(c.mats));
      c.add(dg);
      // a dummy already down on the mat (the finisher's)
      const down = new THREE.Group(); down.position.set(dx + 0.05, 0.04, dz + 0.1);
      const dd = new FacetBuilder();
      dd.add('leather', cbox(0.46, 0.3, 0.62, 0.06), 0xb89a6a, at(0, 0.15, 0), { rep: 0.3 });
      dd.add('leather', cbox(0.22, 0.2, 0.24, 0.05), 0xa88a5a, at(0, 0.12, -0.45), { rep: 0.3 });
      dd.add('rubber', cbox(0.48, 0.32, 0.05, 0.01), 0x8a8a86, at(0, 0.15, 0.12));
      for (let i = 0; i < 7; i++) dd.add('wood', cbox(0.012, 0.012, 0.08, 0.002), 0xe8c860, at(-0.18 + i * 0.06, 0.02, 0.33, 0.2, 0.4 * (i % 3 - 1), 0));
      down.add(dd.build(c.mats)); down.visible = false; c.add(down);
      // the heavy bag on a chain from a ceiling bracket
      const bag = new THREE.Group(); bag.position.set(dx, 2.55, dz);
      const bb = new FacetBuilder();
      bb.add('metal', cbox(0.3, 0.05, 0.3, 0.01), C.dark, at(0, 0.1, 0));
      for (let i = 0; i < 6; i++) bb.add('chrome', cbox(0.02, 0.07, 0.008, 0.002), 0xffffff, at(0, 0.02 - i * 0.07, 0, 0, (i % 2) * Math.PI / 2));
      bb.add('leather', prism(0.2, 0.9, 10), 0x6a2a1e, at(0, -1.35, 0), { rep: 0.3 });
      bb.add('leather', lathe([[0, 0], [0.2, 0], [0.12, 0.08], [0, 0.09]], 10), 0x5a2218, at(0, -0.9, 0));
      for (const y of [-1.05, -1.6]) bb.add('rubber', prism(0.205, 0.04, 10), 0x1a1a1a, at(0, y, 0));
      bag.add(bb.build(c.mats)); bag.visible = false; c.add(bag);
      set.dummy = { g: dg, w: new Wobble(160, 5), down, bag };
      // a weapon rack on the back wall: a plank on brackets, things on pegs
      b.add('wood', cbox(1.5, 0.08, 0.06, 0.008), 0x8a6a48, at(-0.9, 1.52, -1.74));
      b.add('wood', cbox(1.5, 0.08, 0.06, 0.008), 0x8a6a48, at(-0.9, 0.62, -1.74));
      for (let i = 0; i < 6; i++) b.add('chrome', prism(0.008, 0.1, 5), 0xffffff, at(-1.5 + i * 0.24, 1.52, -1.68, Math.PI / 2));
      c.item(['bat', 'crowbar'], [-1.45, 1.05, -1.66], [0, 0, Math.PI / 2]);
      c.item(['pipe', 'crowbar'], [-1.2, 1.05, -1.66], [0, 0, Math.PI / 2 - 0.05]);
      c.item(['machete', 'knife_kitchen'], [-0.95, 1.12, -1.66], [0, 0, Math.PI / 2]);
      c.item(['chair_leg', 'plank'], [-0.7, 1.05, -1.66], [0, 0, Math.PI / 2 + 0.04]);
      c.item(['sledgehammer', 'hammer'], [-0.42, 1.0, -1.66], [0, 0, Math.PI / 2]);
      // a bench with a bottle and a towel, bricks stacked by the wall
      b.add('wood', cbox(1.0, 0.05, 0.32, 0.008), 0x9a7a52, at(-1.55, 0.45, 0.3, 0, Math.PI / 2));
      for (const z of [-0.1, 0.7]) b.add('metal', cbox(0.04, 0.44, 0.28, 0.006), C.dark, at(-1.55, 0.22, z));
      c.item(['water_bottle', 'almond_water'], [-1.52, 0.56, 0.1], [0, 0.5, 0]);
      b.add('sponge', cbox(0.3, 0.03, 0.22, 0.01), 0xd8d0c0, at(-1.55, 0.49, 0.5, 0, 0.3, 0));
      for (let i = 0; i < 5; i++) c.item(['brick'], [1.5 + (i % 2) * 0.1, 0.05 + Math.floor(i / 2) * 0.08, -1.5 + (i % 3) * 0.06], [0, i * 0.4, 0]);
      c.glb('drum', [1.55, 0, -1.1]);
      c.glb('toolbox', [1.55, 0.9, -1.1], 20);
      c.glb('wall_lamp', [-1.6, 1.95, -1.78]);
      set.at.set(0.32, 0.02, -0.45); set.yaw = Math.atan2(dx - 0.32, dz + 0.45); set.look.set(-0.1, 0.95, -0.05); set.cam.set(1.1, 0.7, 2.3); set.fov = 40;
      set.pracK = (t) => 0.96 + Math.sin(t * 50) * 0.04;
    },
  },
  // ---- SUTURE: a steel table in the middle of the room, the medic on a stool behind it facing out, the patient at
  // the end with an arm laid along it; an instrument tray, a lamp on an arm, gauze, an IV pole, a cabinet of bottles
  medic: {
    prac: [-0.3, 1.45, -0.1, 0xfff8f0, 1.1, 1.6],
    make(c: Kit) {
      const { b, set } = c;
      const tz = -0.2;
      b.add('chrome', cbox(1.2, 0.035, 0.6, 0.006), 0xd0d4d6, at(0, 0.78, tz));
      b.add('metal', cbox(1.14, 0.06, 0.54, 0.006), 0x8a8e90, at(0, 0.74, tz));
      for (const [x, z] of [[-0.55, tz - 0.25], [0.55, tz - 0.25], [-0.55, tz + 0.25], [0.55, tz + 0.25]]) b.add('chrome', prism(0.018, 0.74, 6), 0xffffff, at(x, 0.37, z));
      b.add('metal', cbox(1.1, 0.02, 0.5, 0.004), 0x6a6e70, at(0, 0.22, tz));
      for (let i = 0; i < 3; i++) c.item(['bandage', 'rag'], [-0.3 + i * 0.25, 0.25, tz], [0, i, 0]);
      // a towel under the arm, a kidney dish, the instruments laid on a tray, gauze and red swabs
      b.add('sponge', cbox(0.5, 0.012, 0.26, 0.004), 0x9ac8c0, at(-0.3, 0.805, tz - 0.02));
      b.add('chrome', cbox(0.34, 0.02, 0.22, 0.004), 0xe0e4e6, at(0.33, 0.81, tz - 0.1));
      for (let i = 0; i < 5; i++) b.add('chrome', cbox(0.012, 0.006, 0.15, 0.002), 0xffffff, at(0.22 + i * 0.05, 0.825, tz - 0.1, 0, 0.1 * (i - 2), 0));
      b.add('chrome', lathe([[0, 0], [0.08, 0], [0.09, 0.03], [0, 0.03]], 10), 0xd8dcde, at(0.3, 0.8, tz + 0.15), { rep: 0.2 });
      for (let i = 0; i < 4; i++) b.add('sponge', cbox(0.05, 0.02, 0.05, 0.01), i % 2 ? 0xe8e4d8 : 0xb82a22, at(0.12 + (i % 2) * 0.06, 0.808, tz + 0.12 + Math.floor(i / 2) * 0.05));
      c.item(['disinfectant'], [0.5, 0.86, tz + 0.12]);
      // the patient's stool at the table's left end, the medic's behind it
      c.glb('stool_low', [-0.95, 0, tz], 10);
      c.glb('stool_low', [-0.15, 0, -0.78], -20);
      // a lamp on a jointed arm clamped to the table's back edge, its pool on the arm
      b.add('metal', tube([[0.55, 0.8, tz - 0.28], [0.55, 1.45, tz - 0.4], [-0.15, 1.62, tz - 0.12]], 0.014, 10, 6), C.dark);
      b.add('enamel', lathe([[0, 0], [0.13, 0], [0.09, 0.1], [0.03, 0.14], [0, 0.14]], 10), 0x4e6a48, at(-0.2, 1.68, tz - 0.08, Math.PI));
      b.add('lamp', prism(0.07, 0.01, 10), 0xfff4e0, at(-0.2, 1.58, tz - 0.08));
      const pool = glowCard(0.9, 0.7, 0xfff4e0, 0.12); pool.rotation.x = -Math.PI / 2; pool.position.set(-0.25, 0.83, tz); c.add(pool);
      // an IV pole with a bag behind the patient, a cabinet with glass doors and bottles on the back wall
      b.add('chrome', prism(0.012, 1.9, 6), 0xffffff, at(-1.35, 0.95, -0.75));
      b.add('chrome', cbox(0.3, 0.012, 0.012, 0.003), 0xffffff, at(-1.35, 1.9, -0.75));
      b.add('glass', cbox(0.14, 0.22, 0.04, 0.02), 0xc8e8ff, at(-1.43, 1.72, -0.75));
      b.add('lamp', cbox(0.11, 0.1, 0.03, 0.01), 0xd84a3a, at(-1.43, 1.66, -0.75));
      b.add('metal', tube([[-1.43, 1.6, -0.75], [-1.25, 1.2, -0.5], [-0.95, 0.95, -0.25]], 0.004, 10, 4), 0xd8e0e0);
      b.add('enamel', cbox(0.9, 1.8, 0.4, 0.02), 0xe8e4d8, at(0.9, 0.9, -1.45));
      for (const y of [0.5, 0.9, 1.3]) b.add('metal', cbox(0.84, 0.02, 0.36, 0.003), 0xc8ccce, at(0.9, y, -1.42));
      for (let i = 0; i < 12; i++) b.add(i % 3 ? 'glass' : 'paint', prism(0.03, 0.12 + (i % 3) * 0.04, 6), [0x8a5a2a, 0xd8e8ff, 0x6ad0a0, 0xc8a0ff][i % 4], at(0.6 + (i % 6) * 0.11, (i < 6 ? 0.58 : 0.98) + 0.06, -1.42));
      b.add('glass', cbox(0.86, 1.6, 0.01, 0.002), 0xc8e0ff, at(0.9, 1.0, -1.24));
      c.glb('tool_cart', [1.5, 0, 0.1], -90);
      c.glb('chem_set', [1.5, 0.955, 0.1], -90);
      c.glb('clipboard', [0.42, 0.8, tz + 0.2], 25);
      set.patient = { at: new THREE.Vector3(-0.98, 0.0, tz + 0.02), yaw: Math.PI / 2 };
      set.at.set(-0.15, 0.0, -0.74); set.yaw = 0.15; set.look.set(-0.3, 0.92, -0.3); set.cam.set(0.95, 0.55, 1.95); set.fov = 36;
      set.pracK = () => 1;
    },
  },
  // ---- WELD: a doorway in the back wall boarded with planks and a plate; the unit kneels at its right edge with the
  // torch on the seam (seen side on); the welder and its bottles, a tool chest, offcuts
  weld: {
    prac: [-0.1, 1.0, -1.3, 0xb8d8ff, 2.4, 2.6],
    make(c: Kit) {
      const { b, set } = c;
      const z = -1.62, cx = -0.35;
      b.add('metal', cbox(0.12, 2.1, 0.18, 0.01), 0x5a6062, at(cx - 0.65, 1.05, z));
      b.add('metal', cbox(0.12, 2.1, 0.18, 0.01), 0x5a6062, at(cx + 0.65, 1.05, z));
      b.add('metal', cbox(1.42, 0.12, 0.18, 0.01), 0x5a6062, at(cx, 2.12, z));
      b.add('rubber', cbox(1.2, 2.0, 0.02, 0.002), 0x050505, at(cx, 1.02, z - 0.06));
      const planks: [number, number][] = [[0.3, 0.06], [0.62, -0.08], [1.45, 0.1], [1.78, -0.05]];
      for (const [y, r] of planks) {
        b.add('wood', cbox(1.5, 0.16, 0.04, 0.006), 0x9a7a52, at(cx, y, z + 0.11, 0, 0, r), { rep: 0.6 });
        for (const dx of [-0.58, 0.58]) b.add('chrome', bolt(0.008, 0.01), C.steel, at(cx + dx, y + dx * Math.tan(r), z + 0.14, Math.PI / 2));
      }
      // the plate across the middle, a bead run down its right edge (the hot end still glowing)
      b.add('rust', cbox(0.9, 0.72, 0.02, 0.004), 0x8a6a4a, at(cx, 1.05, z + 0.15, 0, 0, 0.02));
      b.add('metal', cbox(0.025, 0.7, 0.02, 0.006), 0xb8a080, at(cx + 0.45, 1.05, z + 0.165));
      b.add('lamp', cbox(0.018, 0.16, 0.012, 0.004), 0xffb050, at(cx + 0.45, 0.82, z + 0.175));
      for (const [dx, dy] of [[-0.4, 0.32], [0.4, 0.32], [-0.4, -0.32], [0.4, -0.32]]) b.add('chrome', bolt(0.01, 0.01), C.steel, at(cx + dx, 1.05 + dy, z + 0.17, Math.PI / 2));
      b.add('hazard', cbox(1.4, 0.07, 0.006, 0.002), 0xffffff, at(cx, 1.98, z + 0.16, 0, 0, -0.04), { rep: 0.2 });
      c.glb('welder', [0.95, 0, -0.75], -100);
      c.glb('gas_tank', [1.55, 0, -1.4], 20);
      c.glb('propane', [1.2, 0, -1.5], -10);
      c.glb('tool_chest', [-1.5, 0, -0.9], 70);
      b.add('rubber', tube([[0.85, 0.35, -0.7], [0.75, 0.02, -0.55], [0.4, 0.02, -0.75], [0.3, 0.55, -1.1]], 0.012, 16, 5), 0x1a1a1a);
      for (let i = 0; i < 5; i++) b.add('metal', cbox(0.18 + (i % 2) * 0.1, 0.012, 0.06, 0.003), 0x6a6e70, at(-0.9 + (i % 3) * 0.12, 0.006, -0.6 + i * 0.1, 0, i * 0.7, 0));
      for (let i = 0; i < 3; i++) b.add('wood', cbox(0.9, 0.04, 0.12, 0.006), 0x9a7a52, at(-1.2, 0.02 + i * 0.04, -0.2 + i * 0.03, 0, 0.3 + i * 0.1, 0));
      const glow = glowCard(0.4, 0.4, 0xc8e0ff, 0.45); glow.position.set(cx + 0.45, 1.0, z + 0.2); c.add(glow);
      set.at.set(0.42, 0.0, -1.3); set.yaw = -Math.PI / 2; set.look.set(-0.05, 0.85, -1.4); set.cam.set(0.55, 0.45, 2.35); set.fov = 36;
      const tip = new THREE.Vector3(cx + 0.45, 1.0, z + 0.2);
      set.pracK = (t, on) => (on ? (Math.sin(t * 71) > -0.2 ? 0.75 + Math.sin(t * 173) * 0.25 : 0.12) : 0.03);
      set.tick = (dt, t, _hit, act) => {
        glow.visible = act > 0.15 && act < 0.9 && Math.sin(t * 71) > -0.2;
        if (glow.visible) { tip.y = 0.95 + Math.sin(t * 1.1) * 0.12; glow.position.y = tip.y; if (Math.random() < dt * 40) c.sparks(tip, 3, 0.8); if (Math.random() < dt * 4) c.puff(tip, 0xb8c0c8, 2.2, 0.08, 0.35); }
      };
    },
  },
  // ---- BENCH: a heavy workbench in the middle of the shop, the unit behind it facing out; a vice, parts, a lamp on
  // an arm; behind, a pegboard of tools, shelving, the tool chest
  bench: {
    prac: [-0.25, 1.7, -0.1, 0xffe0b0, 1.4, 2],
    make(c: Kit) {
      const { b, set } = c;
      const z = -0.25;
      b.add('wood', cbox(1.9, 0.07, 0.7, 0.008), 0xa8885a, at(0, 0.92, z), { rep: 0.7 });
      for (const [x, zz] of [[-0.88, z - 0.3], [0.88, z - 0.3], [-0.88, z + 0.3], [0.88, z + 0.3]]) b.add('metal', cbox(0.06, 0.9, 0.06, 0.008), 0x4e5a4a, at(x, 0.45, zz));
      b.add('metal', cbox(1.8, 0.04, 0.62, 0.006), 0x4e5a4a, at(0, 0.25, z));
      b.add('wood', cbox(1.7, 0.03, 0.56, 0.006), 0x8a6a48, at(0, 0.28, z));
      c.glb('carton', [0.45, 0.3, z], 5, 0.8);
      c.item(['scrap_metal'], [-0.5, 0.32, z], [0, 0.4, 0]);
      // the vice on the front right corner, something clamped in it
      b.add('metal', cbox(0.2, 0.12, 0.16, 0.012), 0x2e5a8a, at(0.7, 1.02, z + 0.22));
      b.add('metal', cbox(0.2, 0.12, 0.06, 0.012), 0x2e5a8a, at(0.7, 1.02, z + 0.06));
      b.add('chrome', prism(0.012, 0.3, 6), 0xffffff, at(0.7, 1.0, z + 0.36, Math.PI / 2));
      c.item(['pipe', 'scrap_metal'], [0.7, 1.12, z + 0.14], [0, Math.PI / 2, 0]);
      // the pegboard on the wall behind, a hole grid, tools on it
      b.add('wood', cbox(1.6, 0.9, 0.025, 0.004), 0xc8a878, at(0, 1.55, -1.68), { rep: 0.4 });
      for (let i = 0; i < 15; i++) for (let j = 0; j < 8; j++) b.add('rubber', cbox(0.012, 0.012, 0.004, 0.001), 0x2a2018, at(-0.75 + i * 0.107, 1.16 + j * 0.107, -1.665));
      c.item(['hammer'], [-0.55, 1.6, -1.64], [0, 0, Math.PI / 2]);
      c.item(['wrench'], [-0.25, 1.62, -1.64], [0, 0, Math.PI / 2]);
      c.item(['screwdriver'], [0.0, 1.6, -1.64], [0, 0, Math.PI / 2]);
      c.item(['saw', 'knife_kitchen'], [0.4, 1.58, -1.64], [0, 0, 0]);
      // on the bench: parts, a coil of wire, a can of screws, the toolbox open
      c.item(['scrap_metal'], [-0.15, 0.98, z + 0.12], [0, 0.6, 0]);
      c.item(['wire', 'rope'], [-0.62, 0.98, z + 0.15], [0, 0.2, 0]);
      c.item(['screwdriver'], [0.2, 0.97, z + 0.22], [0, 1.1, Math.PI / 2]);
      b.add('copper', prism(0.06, 0.05, 10), 0xc87a4a, at(0.35, 0.98, z - 0.15));
      for (let i = 0; i < 8; i++) b.add('chrome', bolt(0.008, 0.01), C.steel, at(0.1 + (i % 4) * 0.03, 0.96, z + 0.05 + Math.floor(i / 4) * 0.03));
      b.add('metal', tube([[-0.88, 0.95, z - 0.3], [-0.88, 1.65, z - 0.3], [-0.3, 1.85, z - 0.1]], 0.014, 10, 6), C.dark);
      b.add('enamel', lathe([[0, 0], [0.16, 0], [0.1, 0.12], [0.03, 0.16], [0, 0.16]], 10), 0x6e7a4a, at(-0.25, 1.92, z - 0.05, Math.PI));
      b.add('lamp', prism(0.09, 0.01, 10), 0xfff0d0, at(-0.25, 1.8, z - 0.05));
      c.glb('toolbox', [-0.55, 0.955, z - 0.12], -15);
      c.glb('shelves', [1.55, 0, -1.3], -90);
      c.glb('carton', [1.55, 0.135, -1.3], -80);
      c.glb('gallon', [1.5, 0.625, -1.2], 20);
      c.glb('tool_chest', [-1.45, 0, -1.25], 30);
      set.at.set(0.0, 0.0, -0.82); set.yaw = 0; set.look.set(0.0, 1.1, -0.45); set.cam.set(0.85, 0.45, 2.15); set.fov = 38;
      set.pracK = () => 1;
    },
  },
  // ---- KITCHEN: an enamel range on an island, a pot on a lit burner, the cook behind it facing out; a tiled
  // counter beside with a board and meat, the hood over the range, shelves of cans and hanging pans behind
  cook: {
    prac: [0.0, 1.0, -0.15, 0xff9a40, 1.0, 1.6],
    make(c: Kit) {
      const { b, set } = c;
      const z = -0.25, rx = -0.2;
      // the range: enamel body (its oven door to the room), four burners, the knob rail
      b.add('enamel', cbox(0.9, 0.9, 0.62, 0.02), 0xece8dc, at(rx, 0.45, z));
      b.add('metal', cbox(0.88, 0.02, 0.6, 0.004), 0x2a2a2a, at(rx, 0.91, z));
      for (const [x, zz] of [[-0.22, -0.13], [0.22, -0.13], [-0.22, 0.13], [0.22, 0.13]]) {
        b.add('metal', lathe([[0, 0], [0.11, 0], [0.11, 0.015], [0, 0.015]], 10), 0x1a1a1a, at(rx + x, 0.92, z + zz));
        for (let i = 0; i < 4; i++) b.add('metal', cbox(0.2, 0.012, 0.016, 0.002), 0x3a3a3a, at(rx + x, 0.94, z + zz, 0, i * Math.PI / 4, 0));
      }
      for (let i = 0; i < 4; i++) b.add('bakelite', lathe([[0, 0], [0.028, 0], [0.028, 0.03], [0, 0.03]], 8), 0xffffff, at(rx - 0.3 + i * 0.2, 0.82, z + 0.31, Math.PI / 2));
      b.add('metal', cbox(0.6, 0.36, 0.02, 0.01), 0x2a2a28, at(rx, 0.48, z + 0.31));
      b.add('glass', cbox(0.4, 0.18, 0.006, 0.003), 0xffa050, at(rx, 0.5, z + 0.322));
      b.add('lamp', cbox(0.36, 0.14, 0.004, 0.002), 0x8a3a10, at(rx, 0.5, z + 0.318));
      b.add('chrome', prism(0.012, 0.56, 6), 0xffffff, at(rx, 0.71, z + 0.35, 0, 0, Math.PI / 2));
      // the lit burner under the pan, the pot simmering at the back, steam
      b.add('lamp', lathe([[0.02, 0], [0.09, 0], [0.06, 0.035], [0, 0.04]], 10), 0x4a8aff, at(rx - 0.22, 0.935, z + 0.13));
      b.add('lamp', lathe([[0.02, 0], [0.09, 0], [0.06, 0.035], [0, 0.04]], 10), 0x4a8aff, at(rx + 0.22, 0.935, z - 0.13));
      const fl = glowCard(0.34, 0.34, 0xff8a3a, 0.4); fl.rotation.x = -Math.PI / 2; fl.position.set(rx + 0.22, 0.95, z - 0.13); c.add(fl);
      c.item(['pot'], [rx + 0.22, 1.02, z - 0.13]);
      c.item(['kettle', 'pot'], [rx - 0.22, 1.0, z - 0.13]);
      // the counter beside it, tiled, a cutting board with meat and a knife, a can
      b.add('paint', cbox(1.0, 0.86, 0.62, 0.012), 0x6e7a5a, at(rx + 0.98, 0.43, z), { rep: 0.5 });
      b.add('tile', cbox(1.04, 0.05, 0.66, 0.006), 0xe8e4d8, at(rx + 0.98, 0.885, z), { rep: 0.25 });
      b.add('wood', cbox(0.5, 0.03, 0.32, 0.008), 0xb88a5a, at(rx + 0.9, 0.925, z + 0.05));
      c.item(['meat_raw', 'heart_raw'], [rx + 0.85, 0.96, z + 0.05], [0, 0.4, 0]);
      c.item(['knife_kitchen'], [rx + 1.08, 0.95, z + 0.12], [0, 1.4, Math.PI / 2]);
      c.item(['can_soup'], [rx + 1.32, 0.96, z - 0.15]);
      // the hood over the range on a duct, a shelf of cans and pans on the wall behind
      b.add('metal', cbox(1.0, 0.22, 0.7, 0.02, 0.25), 0x9aa0a0, at(rx, 2.32, z - 0.05));
      b.add('metal', cbox(0.3, 0.3, 0.3, 0.01), 0x8a9090, at(rx, 2.6, z - 0.05));
      b.add('wood', cbox(1.6, 0.04, 0.24, 0.006), 0x8a6a48, at(0.3, 1.55, -1.6));
      for (let i = 0; i < 7; i++) c.item(['can_soup', 'jar', 'pot'], [-0.35 + i * 0.2, 1.63, -1.6], [0, i, 0]);
      b.add('chrome', prism(0.01, 1.2, 6), 0xffffff, at(0.3, 2.05, -1.62, 0, 0, Math.PI / 2));
      c.item(['frying_pan', 'pan'], [-0.05, 1.88, -1.6], [Math.PI / 2, 0, 0]);
      c.item(['pan', 'pot'], [0.45, 1.85, -1.6], [Math.PI / 2, 0, 0.2]);
      c.glb('shelves', [-1.55, 0, -0.9], 90);
      c.glb('gallon', [-1.6, 0.625, -0.8], 20);
      c.glb('kettle', [-1.5, 1.155, -1.0], -30);
      c.glb('carton', [-1.55, 0.135, -0.9], 85);
      set.at.set(-0.1, 0.0, -0.84); set.yaw = 0; set.look.set(0.05, 1.05, -0.4); set.cam.set(0.9, 0.5, 2.0); set.fov = 36;
      const steam = new THREE.Vector3(rx + 0.22, 1.15, z - 0.13);
      set.pracK = (t) => 0.85 + Math.sin(t * 9) * 0.08 + Math.sin(t * 23) * 0.06;
      set.tick = (dt, t) => { fl.scale.setScalar(0.9 + Math.sin(t * 13) * 0.08); if (Math.random() < dt * 5) c.puff(steam, 0xf0f4f8, 2.6, 0.1, 0.3); };
    },
  },
  // ---- GROW ROOM: a planter box in the middle under a grow lamp with the botanist behind it facing out, another along
  // the wall behind, a hydro rack, an irrigation pipe, sacks of compost
  garden: {
    prac: [-0.1, 1.2, 0.1, 0xffc8f0, 1.6, 2],
    make(c: Kit) {
      const { b, set } = c;
      for (const [x, z] of [[-0.1, -0.2], [-0.4, -1.4], [0.85, -1.4]] as [number, number][]) {
        b.add('wood', cbox(1.1, 0.42, 0.62, 0.01), 0x8a6a48, at(x, 0.21, z), { rep: 0.5 });
        for (let i = 0; i < 3; i++) b.add('wood', cbox(1.12, 0.012, 0.64, 0.002), 0x6a4a30, at(x, 0.06 + i * 0.14, z));
        b.add('concrete', cbox(1.02, 0.04, 0.54, 0.008), 0x3a2a1a, at(x, 0.41, z), { rep: 0.3 });
        for (let i = 0; i < 4; i++) {
          const px = x - 0.36 + i * 0.24, h = 0.2 + ((i * 37 + Math.round(z * 10)) % 5) * 0.06;
          b.add('wood', prism(0.008, h, 4), 0x4a7a3a, at(px, 0.43 + h / 2, z));
          for (let l = 0; l < 7; l++) b.add('leather', gem(0.05 + (l % 2) * 0.025, 5, 0.012), [0x5aa04a, 0x4a8a3a, 0x7ab85a][l % 3], at(px + Math.cos(l * 2.1) * 0.06, 0.47 + l * h / 7, z + Math.sin(l * 2.1) * 0.06, 0.6, l * 1.3, 0.4));
          if (i % 2) b.add('paint', gem(0.025, 6, 0.03), 0xd84a3a, at(px + 0.03, 0.47 + h * 0.6, z + 0.04));
          if (i % 2 === 0) b.add('wood', cbox(0.05, 0.08, 0.004, 0.001), 0xe8e2d0, at(px + 0.08, 0.47, z + 0.22, -0.2));
        }
      }
      c.glb('plant_small', [-1.6, 0, -0.6]);
      c.glb('plant_small', [-1.45, 0, 0.1], 50);
      c.glb('plant_small', [1.65, 0.92, -0.65], 20);
      // the grow lamp over the middle box: a long hood on chains, a lit tube, its pink-white pool on the soil
      b.add('metal', cbox(1.4, 0.06, 0.24, 0.01), 0x3a3e40, at(-0.1, 2.1, 0.05));
      b.add('lamp', cbox(1.3, 0.02, 0.12, 0.004), 0xffd8f8, at(-0.1, 2.065, 0.05));
      for (const x of [-0.7, 0.5]) b.add('chrome', prism(0.006, 0.5, 4), 0xffffff, at(x, 2.4, 0.05));
      const pool = glowCard(1.8, 1.0, 0xffd0f0, 0.1); pool.rotation.x = -Math.PI / 2; pool.position.set(-0.1, 0.44, -0.2); c.add(pool);
      b.add('metal', cbox(2.4, 0.06, 0.24, 0.01), 0x3a3e40, at(0.2, 2.0, -1.4));
      b.add('lamp', cbox(2.3, 0.02, 0.12, 0.004), 0xfff0e0, at(0.2, 1.965, -1.4));
      // irrigation along the back boxes, a tap and a hose
      b.add('copper', tube([[-1.15, 0.5, -1.75], [1.6, 0.5, -1.75]], 0.016, 2, 6, false), 0xc87a4a);
      for (let i = 0; i < 8; i++) b.add('copper', prism(0.006, 0.08, 4), 0xc87a4a, at(-1.0 + i * 0.32, 0.46, -1.73));
      b.add('brass', lathe([[0, 0], [0.05, 0], [0.05, 0.02], [0, 0.03]], 6), 0xc8a050, at(-1.6, 0.9, -1.75, Math.PI / 2));
      b.add('rubber', tube([[-1.6, 0.88, -1.7], [-1.5, 0.05, -1.3], [-1.0, 0.03, 0.3]], 0.016, 12, 5), 0x2e6a3a);
      // a hydro rack, sacks of compost
      b.add('metal', cbox(0.5, 1.6, 0.4, 0.01), 0x8a9090, at(1.75, 0.8, -0.65));
      for (const y of [0.4, 0.92]) { b.add('metal', cbox(0.48, 0.03, 0.38, 0.004), 0x6a7070, at(1.75, y, -0.65)); b.add('lamp', cbox(0.44, 0.01, 0.04, 0.002), 0xd8a8ff, at(1.75, y + 0.42, -0.65)); }
      for (let i = 0; i < 3; i++) b.add('sponge', cbox(0.42, 0.55, 0.28, 0.08, 0.1), 0x9a7a4a, at(1.3 + i * 0.12, 0.27, 0.35 + i * 0.25, 0, 0.3 * i, 0.05));
      c.glb('gallon', [-1.1, 0, -0.2], 30);
      c.item(['bucket', 'pot'], [0.85, 0.0, -0.6]);
      set.at.set(-0.15, 0.0, -0.82); set.yaw = 0; set.look.set(-0.1, 0.98, -0.45); set.cam.set(0.95, 0.55, 2.3); set.fov = 40;
      set.pracK = () => 1;
      set.tick = (dt, _t, _h, act) => { if (act > 0.3 && act < 0.8 && Math.random() < dt * 12) c.puff(new THREE.Vector3(-0.05, 0.6, -0.3), 0xc8e8ff, 0.6, 0.03, -0.6); };
    },
  },
  // ---- THE GROW ROOM (round 25): pale tiles under racks of fluorescent tubes; a hydroponic tray of strip cress down the
  // right wall, a fungus bed of glowing bluecaps in the back corner, beds at every stage (cress just sprouting, cotton
  // burst, peppers ripe and red, hush mint crawling with mites, one bed wilted), the irrigation line along the back,
  // seed on a shelf, a can and a hoe. The unit kneels at the pepper bed and picks by hand.
  grow: {
    prac: [0.9, 1.6, -0.7, 0xeafff2, 2.4, 2.8],
    make(c: Kit) {
      const { b, set } = c;
      const O = (key: string, st: Record<string, unknown>, x: number, z: number, r = 0) => { c.obj(key, st, x, z, r); };
      // a third wall on the right (the hydro tray's shot looks that way): tiles to the wainscot, paint above, a skirting
      b.add('paint', cbox(0.08, 2.7, 3.8, 0.006), 0x9ab8a4, at(2.24, 1.35, 0), { rep: 0.9 });
      b.add('tile', cbox(0.03, 1.2, 3.8, 0.004), 0xdde8d8, at(2.19, 0.6, 0), { rep: 0.15 });
      b.add('wood', cbox(0.04, 0.1, 3.8, 0.004), 0x3a5a44, at(2.17, 0.05, 0));
      O('bld_hydro_tray', { crop: 'strip_cress', stage: 4, water: 80 }, 1.45, -0.7, 1);
      O('bld_fungus_bed', { crop: 'bluecap', stage: 4, water: 60 }, -1.6, -1.45);
      O('bld_planter', { crop: 'lint_cotton', stage: 4, water: 60 }, -0.55, -1.48);
      O('bld_planter', { crop: 'strip_cress', stage: 1, water: 70 }, 0.42, -1.5);
      O('bld_planter', { crop: 'exit_pepper', stage: 4, water: 70, tilled: true }, -0.85, 0.3);
      O('bld_planter', { crop: 'hush_mint', stage: 3, water: 70, pest: 0.85 }, 0.55, 0.45);
      O('bld_planter', { crop: 'exit_pepper', stage: 5, water: 10 }, -1.72, -0.45, 1);
      // the tube racks over the beds: green steel hoods on chains, two tubes each, a pool of light on the soil
      for (const [x, z, w] of [[-0.85, 0.3, 1.1], [0.55, 0.45, 1.1], [-0.1, -1.48, 2.2]] as [number, number, number][]) {
        b.add('metal', cbox(w, 0.05, 0.26, 0.01), 0x3a5a44, at(x, 2.15, z));
        for (const dz of [-0.06, 0.06]) b.add('lamp', cbox(w - 0.08, 0.022, 0.03, 0.004), 0xf4fff8, at(x, 2.115, z + dz));
        for (const dx of [-w * 0.4, w * 0.4]) b.add('chrome', prism(0.005, 0.55, 4), 0xffffff, at(x + dx, 2.45, z));
        const pool = glowCard(w + 0.5, 0.9, 0xf0fff4, 0.07); pool.rotation.x = -Math.PI / 2; pool.position.set(x, 0.5, z); c.add(pool);
      }
      // irrigation along the back wall: a copper line, drip spurs, a brass tap and a green hose to the front beds
      b.add('copper', tube([[-2.0, 0.62, -1.82], [2.0, 0.62, -1.82]], 0.016, 2, 6, false), 0xc87a4a);
      for (let i = 0; i < 10; i++) b.add('copper', prism(0.006, 0.1, 4), 0xc87a4a, at(-1.8 + i * 0.4, 0.57, -1.8));
      b.add('brass', lathe([[0, 0], [0.05, 0], [0.05, 0.02], [0, 0.03]], 6), 0xc8a050, at(-2.0, 1.0, -1.82, Math.PI / 2));
      b.add('rubber', tube([[-1.95, 0.98, -1.78], [-1.9, 0.04, -1.0], [-1.25, 0.03, 0.85], [0.1, 0.03, 0.95]], 0.016, 14, 5), 0x2e6a3a);
      // a shelf of seed and spray on the back wall, a timer box, a clipboard
      b.add('wood', cbox(1.2, 0.03, 0.26, 0.006), 0x8a6a48, at(-0.4, 1.32, -1.76));
      for (const x of [-0.9, 0.1]) b.add('metal', cbox(0.03, 0.18, 0.2, 0.004), 0x4a4e50, at(x, 1.23, -1.78));
      c.item(['spawn_bluecap'], [-0.85, 1.335, -1.74], [0, 0.3, 0]);
      c.item(['seeds_cress'], [-0.55, 1.335, -1.72], [0, 0.6, 0]);
      c.item(['seeds_pepper'], [-0.3, 1.335, -1.72], [0, -0.4, 0]);
      c.item(['mite_spray'], [0.0, 1.335, -1.74]);
      c.item(['seeds_mint'], [-0.1, 1.335, -1.7], [0, 0.2, 0]);
      b.add('paint', cbox(0.22, 0.28, 0.06, 0.01), 0xe8e0c8, at(1.0, 1.4, -1.86));
      b.add('lamp', cbox(0.06, 0.03, 0.004, 0.001), 0x3aff6a, at(1.0, 1.46, -1.828));
      c.item(['watering_can', 'bucket'], [0.0, 0.0, 0.95], [0, -0.7, 0]);
      c.item(['hoe'], [-2.08, 0.02, 0.6], [0, 0.2, 1.25]);
      c.item(['exit_pepper'], [-0.2, 0.0, 0.85], [0, 0.4, 0]);
      c.glb('gallon', [1.7, 0, 0.75], 30);
      c.glb('plant_small', [1.85, 0, 1.1], 60);
      set.at.set(-1.48, 0.0, 0.3); set.yaw = Math.PI / 2; set.look.set(-0.95, 0.62, 0.15); set.cam.set(1.15, 0.72, 2.05); set.fov = 40;
      set.pracK = (t) => 1 + Math.sin(t * 47) * 0.015;
    },
  },
  // ---- THE PEN: plank fencing, straw bedding, a trough in the middle with the moon calf at it side on; the handler
  // behind the trough facing out; hay bales, feed sacks, a pitchfork
  pen: {
    prac: [-1.6, 2.0, -1.6, 0xffd8a0, 2, 4],
    make(c: Kit) {
      const { b, set } = c;
      for (let i = 0; i < 90; i++) { const a = i * 2.39996, r = 0.25 + (i % 17) * 0.09; b.add('wood', cbox(0.14, 0.006, 0.012, 0.002), [0xe8c870, 0xd8b860, 0xc8a850][i % 3], at(0.1 + Math.cos(a) * r, 0.034 + (i % 3) * 0.003, -0.4 + Math.sin(a) * r * 0.8, 0, a * 3, 0)); }
      b.add('sponge', cbox(2.8, 0.03, 2.4, 0.01), 0xd8b860, at(0.1, 0.015, -0.4), { rep: 0.3 });
      for (let i = 0; i < 6; i++) b.add('wood', cbox(0.09, 1.05, 0.09, 0.012), 0x7a5a3a, at(-1.3 + i * 0.6, 0.52, -1.55));
      for (const y of [0.3, 0.62, 0.94]) b.add('wood', cbox(3.2, 0.1, 0.04, 0.008), 0x8a6a48, at(0.2, y, -1.5, 0, 0, (y - 0.6) * 0.03), { rep: 0.7 });
      for (let i = 0; i < 4; i++) b.add('wood', cbox(0.09, 1.05, 0.09, 0.012), 0x7a5a3a, at(1.75, 0.52, -1.3 + i * 0.6));
      for (const y of [0.3, 0.62, 0.94]) b.add('wood', cbox(0.04, 0.1, 2.0, 0.008), 0x8a6a48, at(1.72, y, -0.4));
      // the trough: a steel tub on legs across the middle, feed in it
      const tx = 0.35, tz = -0.45;
      b.add('wood', cbox(1.1, 0.24, 0.36, 0.02, 0.15), 0x9a7a52, at(tx, 0.4, tz), { rep: 0.5 });
      b.add('sponge', cbox(1.0, 0.04, 0.28, 0.01), 0xc8a860, at(tx, 0.5, tz));
      for (const x of [tx - 0.5, tx + 0.5]) b.add('wood', cbox(0.08, 0.3, 0.42, 0.01), 0x7a5a3a, at(x, 0.15, tz));
      for (const x of [tx - 0.3, tx + 0.3]) b.add('metal', cbox(0.03, 0.26, 0.38, 0.004), 0x5a5e60, at(x, 0.4, tz));
      for (let i = 0; i < 3; i++) b.add('chrome', bolt(0.012, 0.01), C.steel, at(tx - 0.4 + i * 0.4, 0.42, tz + 0.182, Math.PI / 2));
      for (const [x, y, z, r] of [[-1.35, 0.2, -1.2, 0.1], [-1.35, 0.2, -0.7, -0.05], [-1.3, 0.6, -0.95, 0.2]] as [number, number, number, number][]) {
        b.add('sponge', cbox(0.75, 0.4, 0.45, 0.05), 0xd8b860, at(x, y, z, 0, r, 0), { rep: 0.25 });
        for (const dx of [-0.2, 0.2]) b.add('rubber', cbox(0.02, 0.41, 0.46, 0.003), 0x8a4a2a, at(x + dx * Math.cos(r), y, z - dx * Math.sin(r), 0, r, 0));
      }
      for (let i = 0; i < 2; i++) b.add('sponge', cbox(0.4, 0.6, 0.25, 0.08, 0.12), 0xc8b088, at(1.1 + i * 0.35, 0.3, -1.3 + i * 0.05, 0, 0.2 * i, 0));
      b.add('wood', prism(0.016, 1.6, 5), 0x9a7a52, at(-1.7, 0.85, 0.3, 0, 0, 0.15));
      for (let i = 0; i < 4; i++) b.add('chrome', prism(0.006, 0.28, 4), 0xffffff, at(-1.82 + i * 0.03, 1.72, 0.3, 0, 0, 0.15));
      c.glb('drum', [1.45, 0, 0.5]);
      c.glb('hand_truck', [-1.2, 0, 1.0], 40);
      c.glb('wall_lamp', [-1.6, 1.95, -1.88]);
      c.item(['bucket', 'pot'], [0.95, 0.0, -0.95]);
      c.item(['bucket', 'pot'], [-0.62, 0.0, -0.66], [0, 0.6, 0]);
      set.at.set(0.45, 0.0, -0.98); set.yaw = -0.25; set.look.set(0.0, 0.85, -0.55); set.cam.set(0.55, 0.8, 2.6); set.fov = 40;
      set.pracK = () => 1;
      set.tick = (dt, _t, _h, act) => { if (act > 0.35 && act < 0.85 && Math.random() < dt * 14) c.puff(new THREE.Vector3(0.4, 0.62, -0.45), 0xd8c088, 0.5, 0.025, -0.5); };
    },
  },
  // ---- STORE ROOM: steel shelving, cartons, a crate pried open in the middle with the unit behind it going through it,
  // a cage locker door ajar, a cart, a drum, a hand truck
  store: {
    prac: [0.1, 0.9, 0.1, 0xfff0c8, 1.2, 2],
    make(c: Kit) {
      const { b, set } = c;
      c.glb('shelves', [-0.4, 0, -1.55]);
      c.glb('carton', [-0.4, 0.135, -1.55], 90);
      c.glb('carton', [-0.5, 0.625, -1.5], 80);
      c.glb('gallon', [-0.2, 1.155, -1.52], 10);
      c.glb('shelves', [0.75, 0, -1.55]);
      c.glb('radio', [0.75, 1.155, -1.55], 10);
      c.glb('carton', [0.75, 0.625, -1.55], 95);
      c.glb('storage_cart', [-1.55, 0, -0.5], 90);
      c.glb('drum', [1.55, 0, -1.3]);
      c.glb('hand_truck', [1.4, 0, 0.5], -60);
      c.glb('power_box', [1.9, 1.3, -0.5], -90);
      // a wooden crate pried open, its lid against it, straw spilling, things in it
      const cx = 0.05, cz = -0.25;
      b.add('wood', cbox(0.8, 0.5, 0.55, 0.012), 0x9a7a52, at(cx, 0.25, cz), { rep: 0.5 });
      for (const y of [0.08, 0.42]) b.add('wood', cbox(0.82, 0.06, 0.57, 0.004), 0x7a5a3a, at(cx, y, cz));
      b.add('rubber', cbox(0.74, 0.02, 0.49, 0.004), 0x1a1410, at(cx, 0.49, cz));
      b.add('wood', cbox(0.82, 0.03, 0.57, 0.006), 0x9a7a52, at(cx + 0.5, 0.3, cz + 0.32, 0.2, 0.4, 1.2));
      for (let i = 0; i < 16; i++) b.add('wood', cbox(0.1, 0.005, 0.01, 0.002), 0xe0c070, at(cx - 0.3 + (i % 8) * 0.08, 0.51, cz - 0.15 + Math.floor(i / 8) * 0.25, 0, i, 0.2));
      for (let i = 0; i < 10; i++) b.add('wood', cbox(0.1, 0.005, 0.01, 0.002), 0xe0c070, at(cx - 0.4 + i * 0.09, 0.006, cz + 0.35 + (i % 3) * 0.05, 0, i * 1.7, 0));
      c.item(['can_soup'], [cx - 0.15, 0.55, cz - 0.05]);
      c.item(['battery', 'flashlight'], [cx + 0.15, 0.53, cz + 0.05], [0, 0.8, 0]);
      c.item(['scrap_metal'], [cx - 0.55, 0.02, cz + 0.4], [0, 0.5, 0]);
      c.item(['rope', 'wire'], [cx + 0.6, 0.02, cz - 0.3], [0, 0.2, 0]);
      b.add('metal', cbox(0.05, 1.9, 0.7, 0.008), 0x5a6a5a, at(-2.06, 0.95, -1.2));
      b.add('metal', cbox(0.7, 1.86, 0.03, 0.006), 0x6a7a6a, at(-1.7, 0.95, -0.82, 0, -0.9, 0));
      for (let i = 0; i < 9; i++) b.add('metal', cbox(0.66, 0.008, 0.035, 0.002), 0x4a5a4a, at(-1.7, 0.2 + i * 0.2, -0.82, 0, -0.9, 0));
      set.at.set(0.05, 0.0, -0.82); set.yaw = 0; set.look.set(0.05, 0.8, -0.4); set.cam.set(0.95, 0.65, 2.1); set.fov = 40;
      set.pracK = (t) => 0.9 + Math.sin(t * 2.7) * 0.1;
    },
  },
  // ---- THE RESEARCH BENCH: a tiled island bench, the researcher behind it facing out; the old brass microscope, the
  // burner lit under a flask, a rack of tubes, a CRT terminal; a fume cupboard window and shelving behind
  lab: {
    prac: [0.6, 1.15, -0.05, 0x7aff9a, 0.8, 1.4],
    make(c: Kit) {
      const { b, set } = c;
      const z = -0.25;
      b.add('enamel', cbox(2.2, 0.86, 0.66, 0.012), 0x5a6a5a, at(0, 0.43, z), { rep: 0.5 });
      b.add('tile', cbox(2.26, 0.05, 0.72, 0.006), 0xf0f0e8, at(0, 0.885, z), { rep: 0.2 });
      for (let i = 0; i < 4; i++) { b.add('metal', cbox(0.46, 0.18, 0.02, 0.006), 0x4a5a4a, at(-0.82 + i * 0.55, 0.65, z + 0.335)); b.add('chrome', cbox(0.16, 0.02, 0.03, 0.006), 0xffffff, at(-0.82 + i * 0.55, 0.72, z + 0.35)); }
      c.glb('microscope_old', [-0.55, 0.91, z], 200);
      c.glb('bunsen', [0.15, 0.91, z - 0.05]);
      c.glb('chem_set', [0.85, 0.91, z + 0.05], 0, 0.9);
      c.glb('clipboard', [-0.15, 0.91, z + 0.2], 10);
      b.add('lamp', lathe([[0.012, 0], [0.02, 0.03], [0.006, 0.09], [0, 0.1]], 6), 0x6a9aff, at(0.15, 1.08, z - 0.05));
      for (let i = 0; i < 3; i++) b.add('metal', prism(0.005, 0.2, 4), C.dark, at(0.15 + Math.cos(i * 2.1) * 0.07, 1.0, z - 0.05 + Math.sin(i * 2.1) * 0.07));
      b.add('glass', lathe([[0, 0], [0.07, 0.01], [0.075, 0.05], [0.02, 0.12], [0.02, 0.18], [0, 0.18]], 10), 0xc8f0ff, at(0.15, 1.1, z - 0.05));
      b.add('lamp', lathe([[0, 0], [0.065, 0.01], [0.068, 0.045], [0, 0.045]], 10), 0x6aff9a, at(0.15, 1.105, z - 0.05));
      b.add('metal', cbox(0.3, 0.04, 0.1, 0.006), C.steel, at(-0.95, 0.94, z + 0.15));
      for (let i = 0; i < 6; i++) b.add(i % 2 ? 'glass' : 'lamp', prism(0.012, 0.12, 6), [0xff8a6a, 0x8affc8, 0xffe08a][i % 3], at(-1.07 + i * 0.045, 1.0, z + 0.15));
      // the terminal on the bench end, its screen turned to the room
      b.add('paint', cbox(0.5, 0.42, 0.42, 0.03), C.beige, at(0.62, 1.12, z - 0.15));
      b.add('screen', cbox(0.36, 0.27, 0.01, 0.004), 0x1a5a2a, at(0.62, 1.14, z + 0.065));
      for (let i = 0; i < 6; i++) b.add('lamp', cbox(0.24 - (i % 3) * 0.05, 0.012, 0.004, 0.001), 0x7aff9a, at(0.58 - (i % 3) * 0.02, 1.22 - i * 0.03, z + 0.072));
      b.add('metal', cbox(1.5, 0.9, 0.04, 0.01), 0x8a9090, at(-0.4, 1.75, -1.66));
      b.add('glass', cbox(1.36, 0.76, 0.01, 0.002), 0xc8e8ff, at(-0.4, 1.75, -1.63));
      b.add('enamel', cbox(1.5, 0.86, 0.6, 0.012), 0x5a6a5a, at(-0.4, 0.43, -1.4), { rep: 0.5 });
      b.add('tile', cbox(1.54, 0.04, 0.64, 0.006), 0xf0f0e8, at(-0.4, 0.88, -1.4), { rep: 0.2 });
      c.glb('chem_set', [-0.6, 0.9, -1.45], 180);
      c.glb('kettle', [-0.05, 0.9, -1.45], 20);
      c.glb('shelves', [1.6, 0, -1.0], -90);
      c.glb('radio', [1.6, 1.155, -1.0], -90);
      set.at.set(-0.2, 0.0, -0.86); set.yaw = 0; set.look.set(-0.05, 1.12, -0.45); set.cam.set(0.9, 0.45, 2.15); set.fov = 38;
      set.pracK = (t) => 0.9 + Math.sin(t * 31) * 0.05;
    },
  },
  // ---- round 27, A FACILITY BAY: a bright corner of the lab, the new piece on a taped square of fresh floor, crates
  // it came in, a pallet jack, a work lamp on a stand; the unit in coveralls checks it off on a clipboard
  fac: {
    prac: [1.5, 1.7, -1.4, 0xffe8c0, 2.2, 4],
    make(c: Kit) {
      const { b, set } = c;
      const cx = 0.35, cz = -0.55, hw = 1.25, hd = 1.15;
      // the taped square, a sheet of fresh epoxy inside it
      for (const [x, z, w, d] of [[cx, cz - hd, hw * 2, 0.06], [cx, cz + hd, hw * 2, 0.06], [cx - hw, cz, 0.06, hd * 2], [cx + hw, cz, 0.06, hd * 2]] as [number, number, number, number][]) b.add('hazard', cbox(w, 0.006, d, 0.002), 0xffffff, at(x, 0.004, z), { rep: 0.2 });
      b.add('floor', cbox(hw * 2 - 0.08, 0.004, hd * 2 - 0.08, 0.001), 0xd8e0d8, at(cx, 0.002, cz), { rep: 0.8 });
      // the crates it came in, stencilled, one prised open with its lid against it
      for (const [x, z, s, r] of [[-1.55, -1.3, 0.55, 0.2], [-1.6, -0.7, 0.42, -0.15], [-1.5, -1.3, 0.38, 0.5]] as [number, number, number, number][]) {
        const y = x === -1.5 ? 0.55 + 0.19 : s / 2;
        b.add('wood', cbox(s, s, s * 0.9, 0.01), 0xb08a52, at(x, y, z, 0, r));
        b.add('paint', cbox(s + 0.004, 0.06, s * 0.9 + 0.004, 0.003), 0x3a5a3a, at(x, y + s * 0.15, z, 0, r));
      }
      b.add('wood', cbox(0.6, 0.03, 0.5, 0.006), 0xa07a46, at(-1.2, 0.3, -0.25, 0.2, 0.4, 1.2));
      // a work lamp on a tripod, aimed at the piece
      for (let i = 0; i < 3; i++) b.add('metal', prism(0.012, 1.5, 6), C.dark, at(1.75 + Math.cos(i * 2.1) * 0.18, 0.72, -1.55 + Math.sin(i * 2.1) * 0.18, 0, 0, Math.cos(i * 2.1) * 0.12));
      b.add('paint', cbox(0.26, 0.2, 0.16, 0.02), 0xd8a030, at(1.6, 1.65, -1.45, 0, 0.9, 0.3));
      b.add('lamp', cbox(0.2, 0.14, 0.01, 0.004), 0xfff0d0, at(1.55, 1.63, -1.38, 0, 0.9, 0.3));
      c.glb('shelves', [-1.95, 0, 0.6], 90);
      c.glb('storage_cart', [1.9, 0, 0.9], -60);
      set.at.set(-0.95, 0, 0.35); set.yaw = 0.9; set.look.set(0.15, 0.85, -0.45); set.cam.set(1.25, 1.05, 3.4); set.fov = 42;
    },
  },
};
