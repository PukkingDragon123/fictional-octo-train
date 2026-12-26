// THE ARCHIVE'S SCENES, the second half (round 41): the works, the camp, the garden, the kitchen, the mind, the house.
// How to add one is in ./scenes.ts.
import * as THREE from 'three';
import { extrude } from '../scene/facet';
import { drawn, type Beat, type Kit } from './kit';
import { onSet, type Scene } from './scenes';
import { at, boxes, bulb, bundle, cbox, crate, gem, glow, lathe, legs, pegs, prism, rug, shelfWall, table, tube } from './stuff';

const P = Math.PI;
/** a hydraulic press standing at x: its ram's group, and where it lands. h: the frame's height */
export function press(k: Kit, x: number, z: number, h: number) {
  const b = k.b, Y = h, s = Y / 2.9; k.prop('bigpress', [x, 0, z], 0, [2.54, 3.45 * s, 0.98]); const ram = bundle(k, [x, Y - 0.75, z], k.prop('bigpress_ram', [0, 0, 0], 0, [1.42, 1.75, 0.8]));
  // the lever post beside it
  b.add('metal', cbox(0.2, 0.9, 0.2, 0.02), 0x5a6a5a, at(x - 1.45, 0.45, z + 0.35)); b.add('paint', cbox(0.26, 0.2, 0.24, 0.02), 0xd8a030, at(x - 1.45, 0.95, z + 0.35)); const lever = k.part((r) => { r.add('metal', prism(0.016, 0.42, 6), 0xc8c8c0, at(0, 0.21, 0)); r.add('bakelite', gem(0.045, 8, 0.045), 0xe04a30, at(0, 0.44, 0)); }, [x - 1.45, 1.0, z + 0.35]);
  return { ram, lever, top: Y - 0.75, bed: 0.37 };
}
/** the ram's day: up, falls to `y`, holds, climbs. ph 0..1 -> its height */
export const ramAt = (ph: number, top: number, y: number) => { if (ph < 0.42) return top; if (ph < 0.5) { const u = (ph - 0.42) / 0.08; return top + (y - top) * u * u; } if (ph < 0.62) return y + Math.sin((ph - 0.5) * 90) * 0.006; const u = Math.min(1, (ph - 0.62) / 0.28); return y + (top - y) * u * u * (3 - 2 * u); };

export const SCENES2: Record<string, Scene> = {
  // ---------------------------------------------------------------- the works
  edge_work: {
    make(k) {
      const x = 0.35, z = -0.55; k.prop('grinder', [x, 0, z]); const wheel = bundle(k, [x, 0.98, z], k.prop('grindwheel', [0, 0, 0]));
      pegs(k, 0.1, 1.62, 2.2, ['knife_hunting', 'machete', 'shears', 'bone_knife', 'crude_axe', 'tin_snips']); table(k, -1.15, -1.35, 0.9, 0.5, 0.8); for (const [n, q] of [['whetstone', -1.35], ['machine_oil', -1.15], ['sharp_iron', -0.95]] as [string, number][]) k.item(n, [q, 0.83, -1.3], [0, q * 3, 0], 1.4, true); k.item('steel_plate', [1.5, 0, -1.25], [0.2, 0.3, 0], 1.2, true); k.item('bucket', [0.95, 0, 0.15], [0, 0, 0], 1.1, true);
      const tip = new THREE.Vector3(x, 1.18, z + 0.36), gl = glow(k, x, 1.18, z + 0.42, 0.7, 0.7, 0xffa040, 0.6); let on = 0; k.prac(x, 1.25, z + 0.7, 0xffa048, 2.6, 3.4, (t) => 0.25 + on * (0.75 + 0.3 * Math.sin(t * 61)));
      const u = k.unit(['jacket_denim', 'jeans', 'boots_work', 'gloves_work', 'glasses'], { seed: 141, at: [x - 0.05, z + 0.98], yaw: P, hold: ['machete'] }); u.look = [x, 1.15, z + 0.3]; u.fidget = false;
      k.tick((dt, t) => { const g = u.beats[u.i], w = g?.do === 'saw' ? 1 : 0; on += (w - on) * (1 - Math.exp(-7 * dt)); wheel.rotation.x -= dt * (9 + on * 9); gl.visible = on > 0.3; gl.scale.setScalar(0.8 + Math.sin(t * 50) * 0.2); if (on > 0.5 && Math.random() < dt * 34) { k.sparks(tip, 4, 0.8, 0xffb050, -0.7); } if (on > 0.6 && Math.random() < dt * 2.5) k.snd('craft_grind', 0.22, 0.95 + Math.random() * 0.2); });
      u.play([{ do: 'saw', dur: 1.6 }, { do: 'saw', dur: 1.6 }, { do: 'read', dur: 1.7, face: P + 0.5 }, { do: 'saw', dur: 1.6, face: P }, { wait: 0.5 }]);
    },
  },
  bench_craft: {
    make(k) {
      const s = onSet(k, 'bench'), z = -0.25; const saw = k.unit(['tshirt_stripe', 'jeans', 'boots_work', 'gloves_work'], { seed: 88, at: [0.38, s.at.z + 0.02], yaw: 0.05, hold: ['saw', 'hacksaw'] }); saw.look = [0.7, 1.05, 0];
      // the plank in the vice, sawn through a little more each stroke, its end drops
      k.prop('vice', [0.42, 0.93, z + 0.2], 180, 0.8); k.prop('toolchest', [-1.55, 0, -0.95], 18); k.part((b) => b.add('wood', cbox(0.95, 0.045, 0.2, 0.006), 0xe0b878, at(-0.02, 0, 0), { rep: 0.6 }), [0.55, 1.13, z + 0.18]); const end = k.part((b) => { b.add('wood', cbox(0.42, 0.045, 0.2, 0.006), 0xe0b878, at(0.21, 0, 0), { rep: 0.6 }); b.add('wood', cbox(0.006, 0.046, 0.2, 0.001), 0xf8e0b0, at(0, 0, 0)); }, [1.035, 1.13, z + 0.18]); let cut = 0, off = 0;
      k.tick((dt) => { if (off > 0) { off += dt; end.position.y = Math.max(0.03, 1.13 - 4.9 * off * off); end.rotation.z = -Math.min(1.57, off * 4); if (end.position.y <= 0.031 && off < 2) { off = 2; k.snd('dmg_debris_wood', 0.3); k.puff([1.1, 0.1, z + 0.2], 0xe8d0a0, 0.8, 0.1); } if (off > 5) { off = 0; cut = 0; end.rotation.z = 0; end.position.y = 1.13; } } else end.rotation.z = -cut * 0.07; if (saw.beats[saw.i]?.do === 'saw' && Math.random() < dt * 18) k.puff([1.02, 1.1, z + 0.25], 0xf0d8a0, 0.6, 0.035, -0.7); }); for (let i = 0; i < 20; i++) k.b.add('sponge', cbox(0.05, 0.008, 0.03, 0.003), 0xf0d8a0, at(0.9 + ((i * 17) % 10) * 0.035, 0.005, z + 0.1 + ((i * 7) % 9) * 0.05, 0, i, 0));
      saw.play([{ do: 'saw', dur: 1.5, hit: 0.4, on: () => { cut = 0.4; k.snd('craft_saw', 0.3); } }, { do: 'saw', dur: 1.5, hit: 0.4, on: () => { cut = 0.8; k.snd('craft_saw', 0.3); } }, { do: 'saw', dur: 1.5, hit: 0.95, on: () => { off = 0.001; } }, { wait: 0.8 }, { do: 'read', dur: 1.6 }, { do: 'hammer', dur: 0.7, hit: 0.5, on: () => k.snd('craft_clang', 0.25) }, { do: 'hammer', dur: 0.7, hit: 0.5, on: () => k.snd('craft_clang', 0.25) }, { wait: 0.6 }]);
    },
  },
  quick_welds: {
    dim: 0.55,
    make(k) {
      const s = onSet(k, 'weld'); s.pracK = (t) => (s.tick && u.beats[u.i]?.do ? (Math.sin(t * 71) > -0.2 ? 0.9 + Math.sin(t * 173) * 0.3 : 0.15) : 0.03); if (k.lamp) k.lamp.k = 5;
      const u = k.unit(['jacket_leather', 'jeans', 'boots_work', 'gloves_work', 'riot_helmet'], { seed: 402, at: [s.at.x, s.at.z], yaw: s.yaw, full: 'kneel', hold: ['welding_torch'] }); u.look = [0.1, 1.0, -1.42];
      u.play([{ do: 'craft', dur: 2.6, hit: 0.2, on: () => k.snd('weld_crackle', 0.3) }, { do: 'craft', dur: 2.6, hit: 0.2, on: () => k.snd('weld_crackle', 0.3) }, { wait: 1.1 }]);
    },
  },
  press_works: { shot: { x: 0.35, d: 4.9, side: -0.4 },
    view: { y: 0.35, w: 5.6 },
    make(k) {
      const x = 0.55, z = -0.75, R = press(k, x, z, Math.min(3.5, k.h - 0.85)); const ward = bundle(k, [x, R.bed, z], k.prop('cabinet', [0, 0, 0], 0, [1.05, 1.44, 0.56])); const cube = k.part((b) => { b.add('wood', cbox(0.95, 0.24, 0.6, 0.03), 0x8a5230, at(0, 0.12, 0), { rep: 0.3 }); for (let i = 0; i < 12; i++) b.add('wood', cbox(0.3, 0.03, 0.06, 0.006), [0xb8774a, 0x7a4628][i % 2], at(-0.4 + (i % 4) * 0.27, 0.06 + (i % 3) * 0.08, 0.28, 0, 0.3 * (i % 3 - 1), 0.5 * (i % 3 - 1))); }, [x, R.bed, z]);
      const D = 7.5; let hit = false, t0 = 0; k.tick((_d, t) => { const ph = ((t + 1.6) % D) / D, low = R.bed + 0.24, y = ramAt(ph, R.top, low); R.ram.position.y = y; R.lever.rotation.x = ph > 0.38 && ph < 0.62 ? 0.9 : -0.4; const top = R.bed + 1.46, sq = ph > 0.42 && ph < 0.94; ward.visible = !sq || y > low + 0.02 ? ph < 0.5 || ph > 0.94 : false; ward.scale.y = Math.min(1, Math.max(0.12, (Math.max(low, Math.min(top, y)) - R.bed) / 1.46)); cube.visible = ph >= 0.49 && ph <= 0.94; if (ph > 0.49 && ph < 0.6) { if (!hit) { hit = true; t0 = t; k.snd('press_slam', 0.5); k.snd('press_crunch', 0.5); for (let i = 0; i < 12; i++) k.puff([x + (Math.random() - 0.5) * 1.3, R.bed + 0.1, z + 0.5], 0xe0c8a0, 1.2, 0.16, 0.5); k.sparks([x, R.bed + 0.2, z + 0.4], 20, 1.4, 0xe8b070); } } else hit = false; k.g.position.y = k.at0[1] + (t - t0 < 0.25 && hit ? Math.sin((t - t0) * 90) * 0.012 : 0); });
      for (let i = 0; i < 3; i++) { crate(k, -1.9 + (i % 2) * 0.5, i > 1 ? 0.45 : 0, -1.35, 0.5, i * 0.2); } k.item('gold_watch', [-1.5, 0.4, -0.2], [0, 0, 0], 1.3, true); boxes(k, 2.2, -1.35, 3, 2); for (let i = 0; i < 9; i++) k.b.add('wood', cbox(0.2, 0.02, 0.05, 0.004), 0xb8774a, at(x - 0.9 + ((i * 29) % 18) * 0.1, 0.01, z + 0.75 + (i % 3) * 0.12, 0, i, 0)); bulb(k, -1.0, 2.3, 0.2, { shade: 0xd8a030, k: 2.4, col: 0xffd090, r: 4.4 });
      const u = k.unit(['hoodie', 'jeans', 'boots_work', 'gloves_work', 'hard_hat'], { seed: 66, at: [x - 1.45, z + 0.95], yaw: P }); u.play([{ wait: 0.55 }, { do: 'shove', dur: 0.8, hit: 0.5, face: P, on: () => k.snd('press_lever', 0.35) }, { wait: 0.6 }, { do: 'flinch', dur: 0.7, face: P - 0.5 }, { do: 'emote:cheer', dur: 1.8, face: 0.4 }, { wait: 3.05, face: P }]);
    },
  },
  // ---------------------------------------------------------------- the camp
  hatch: {
    dim: 0.55,
    make(k) {
      // a round hatch in a plank wall: it swings shut, and something wants in
      const b = k.b, x = 0.35, y = 1.25; for (let i = 0; i < 6; i++) b.add('wood', cbox(0.42, 2.5, 0.07, 0.01), [0x9a7448, 0x8a6640, 0xa87e50][i % 3], at(x - 1.05 + i * 0.42, 1.25, -1.62), { rep: 0.8 }); for (const q of [0.35, 2.2]) b.add('wood', cbox(2.6, 0.16, 0.09, 0.01), 0x7a5a3a, at(x, q, -1.55)); b.add('rubber', prism(0.62, 0.04, 20), 0x080808, at(x, y, -1.565, P / 2)); b.add('metal', lathe([[0.62, -0.05], [0.74, -0.05], [0.74, 0.05], [0.62, 0.05]], 20), 0x8a9280, at(x, y, -1.53, P / 2)); for (let i = 0; i < 10; i++) b.add('chrome', prism(0.022, 0.03, 6), 0xe0e0d8, at(x + Math.cos(i * 0.628) * 0.68, y + Math.sin(i * 0.628) * 0.68, -1.47, P / 2));
      const eyes = glow(k, x, y + 0.05, -1.5, 0.9, 0.5, 0xff4a30, 0.0); const lid = k.part((r) => { r.add('metal', prism(0.61, 0.07, 20), 0x7a8a72, at(-0.62, 0, 0, P / 2), { rep: 0.5 }); r.add('metal', lathe([[0.2, 0], [0.24, 0.03], [0.2, 0.05]], 14), 0xd8a030, at(-0.62, 0, 0.06, P / 2)); for (let i = 0; i < 3; i++) r.add('metal', cbox(0.42, 0.03, 0.03, 0.006), 0xd8a030, at(-0.62, 0, 0.075, 0, 0, i * P / 3)); r.add('hazard', lathe([[0.5, 0], [0.57, 0.005], [0.57, 0.01], [0.5, 0.01]], 20), 0xffffff, at(-0.62, 0, 0.035, P / 2)); r.add('metal', cbox(0.14, 0.3, 0.1, 0.02), 0x5a6a5a, at(0, 0, 0)); }, [x + 0.66, y, -1.44]);
      let a = 1.9, v = 0, D = 9.5, shut = false, bang = 0; k.tick((dt, t) => { const ph = t % D; if (ph < 1.6) { a += (1.9 - a) * (1 - Math.exp(-4 * dt)); shut = false; } else { if (a > 0) { v += 11 * dt; a = Math.max(0, a - v * dt); if (!a) { shut = true; v = 0; k.snd('slam_hydraulic', 0.4); k.snd('door_close', 0.4); for (let i = 0; i < 8; i++) k.puff([x + (Math.random() - 0.5) * 1.2, y + (Math.random() - 0.5) * 1.2, -1.35], 0xd8c89a, 1.1, 0.12); } } for (const h of [3.4, 4.3, 4.65, 6.4]) if (shut && ph > h && ph - dt <= h) { bang = 1; k.snd('dmg_wall_hit', 0.5, 0.8 + Math.random() * 0.2); k.puff([x, k.h - 0.1, -0.9], 0xe0d0a0, 1.6, 0.12, -0.5); } } bang *= Math.exp(-dt * 9); lid.rotation.y = a + bang * 0.09; lid.position.z = -1.44 + bang * 0.035; (eyes.material as THREE.MeshBasicMaterial).opacity = (ph < 1.7 ? Math.min(1, ph) * 0.8 : 0) * k.lit; });
      crate(k, -1.35, 0, -1.2, 0.6, 0.2); k.item('lantern', [-1.35, 0.49, -1.15], [0, 0, 0], 1.5, true); k.prac(-1.3, 0.9, -0.75, 0xffb050, 2.8, 4.4, (t) => 0.92 + Math.sin(t * 9) * 0.06); glow(k, -1.35, 0.75, -0.9, 1.2, 1.2, 0xffb050, 0.55); k.item('nailed_plank', [1.6, 0, -0.9], [0, 0.4, 0], 1, true); for (let i = 0; i < 3; i++) b.add('wood', cbox(1.3, 0.04, 0.16, 0.006), 0xa87e50, at(-1.0, 0.02 + i * 0.045, 0.35, 0, 0.1 * i, 0)); k.item('hammer', [-0.6, 0.15, 0.35], [0, 0.6, P / 2], 1.1);
      const u = k.unit(['hoodie', 'jeans', 'boots_work'], { seed: 512, at: [x + 0.15, -0.55], yaw: P }); u.play([{ wait: 1.2, face: P }, { do: 'shove', dur: 0.8, hit: 0.5 }, { wait: 0.7 }, { do: 'mo_door_push', dur: 1.5, face: P + 0.15 }, { do: 'mo_door_push', dur: 1.5 }, { do: 'flinch', dur: 0.6 }, { wait: 1.5 }, { do: 'mo_catch_breath', dur: 1.7, face: 0.35 }]);
    },
  },
  power: {
    dim: 0.4, view: { w: 6.2 },
    make(k) {
      const b = k.b, gx = 0.85, gz = -0.55, eng = bundle(k, [gx, 0.42, gz], k.prop('generator', [0, -0.42, 0], -16, [1.18, 0.84, 0.8]));
      // strings of bulbs from wall to wall, dead until the second pull
      const X = k.w / 2 - 0.25, lamps: THREE.Mesh[] = [], cols = [0xffd070, 0xff9a50, 0xffe0a0, 0x8ad0ff]; const mats = cols.map((c) => new THREE.MeshBasicMaterial({ color: c })); const bg = new THREE.SphereGeometry(0.045, 6, 5); for (let s = 0; s < 2; s++) for (let i = 0; i <= 12; i++) { const u = i / 12, px = -X + u * X * 2, py = k.h - 0.25 - Math.sin(u * P * 2) ** 2 * 0.32 - s * 0.12, pz = s ? 0.35 : -1.35; const m = new THREE.Mesh(bg, mats[(i + s) % 4]); m.position.set(px, py - 0.07, pz); k.g.add(m); lamps.push(m); if (i) { const w = (i - 1) / 12; b.add('rubber', tube([[-X + w * X * 2, k.h - 0.25 - Math.sin(w * P * 2) ** 2 * 0.32 - s * 0.12, pz], [px, py, pz]], 0.008, 1, 4, false), 0x1a1a18); } } const gl = [-0.7, 0, 0.7].map((q) => glow(k, q * X, k.h - 0.45, -1.2, 2.2, 1.2, 0xffc060, 0.5));
      // the camp it lights: a tent, a cot of crates, a kettle, a radio
      k.prop('cot', [-1.8, 0, -1.25], 0, [1.9, 0.95, 0.8]); k.prop('jerrycan', [1.45, 0, -0.1], -30, 1.15); k.prop('jerrycan', [-0.1, 0, -1.35], 20, 1.15); k.prop('powerbox', [0.35, 1.25, -1.62], 0, 1.1); k.prop('toolchest', [-1.0, 0, -0.2], 24, 0.8); crate(k, -0.55, 0, -1.3, 0.5, 0.15); k.item('radio_portable', [-0.55, 0.41, -1.25], [0, 0.2, 0], 1.4, true); k.item('gas_can', [1.95, 0, -0.75], [0, -0.4, 0], 1.1, true); k.item('toolbox_item', [2.4, 0, -1.0], [0, 0.3, 0], 1.1, true); boxes(k, 2.6, -1.4, 3, 7);
      let on = 0, want = 0, shake = 0; k.prac(0, k.h - 0.7, -0.5, 0xffb860, 4.2, 6.5, () => on * (0.96 + Math.random() * 0.04)); k.tick((dt, t) => { on += (want - on) * (1 - Math.exp(-(want ? 9 : 4) * dt)); const f = want && on < 0.9 ? (Math.random() > 0.4 ? 1 : 0.2) : 1; mats.forEach((m, i) => m.color.setHex(cols[i]).multiplyScalar((0.06 + on * 4.2 * f) * Math.max(0.1, k.lit))); gl.forEach((g) => { (g.material as THREE.MeshBasicMaterial).opacity = 0.5 * on * f * k.lit; }); shake *= Math.exp(-dt * 5); const w = want * on * 0.004 + shake * 0.02; eng.position.set(gx + Math.sin(t * 97) * w, 0.42 + Math.sin(t * 113) * w, gz); if (on > 0.5 && Math.random() < dt * 4) k.puff([gx - 0.62, 0.75, gz - 0.15], 0xb0b0a8, 1.6, 0.09, 0.4); });
      const pull = (go: boolean): Beat => ({ do: 'drag', dur: 0.9, hit: 0.4, on: () => { shake = 1; k.snd(go ? 'engine_crank' : 'engine_fail', 0.4); k.puff([gx - 0.6, 0.75, gz - 0.1], 0x8a8a84, 1.2, 0.12, 0.5); if (go) { want = 1; k.snd('power_on', 0.5); k.sparks([gx + 0.3, 0.6, gz + 0.3], 8, 0.7); } } });
      const u = k.unit(['jacket_denim', 'jeans', 'boots_work', 'beanie'], { seed: 700, at: [gx - 0.2, gz + 0.78], yaw: P }); u.play([{ wait: 0.5, face: P, start: () => { want = 0; } }, pull(false), { wait: 0.7 }, pull(true), { wait: 0.9 }, { do: 'emote:cheer', dur: 1.9, face: -0.2 }, { to: [-0.5, 0.35], v: 1.0, face: 0.2 }, { do: 'emote:dance', dur: 3.2 }, { wait: 1.2 }, { to: [gx - 0.2, gz + 0.78], v: 1.1, face: P }], 3); want = 1; on = 1;
    },
  },
  // ---------------------------------------------------------------- the garden
  green_thumb: {
    make(k) {
      const s = onSet(k, 'garden'); const u = k.unit(['hoodie', 'jeans', 'boots_work', 'gloves_rubber'], { seed: 23, at: [s.at.x - 0.55, s.at.z + 0.02], yaw: 0.3, hold: ['watering_can', 'water_bottle'] });
      // the shoot: a stem that uncurls into a plant in one breath, leaf after leaf, and a flower
      const px = 0.3, pz = 0.05; k.prop('pot', [px, 0.42, pz], 0, [0.4, 0.24, 0.4]); const plant = bundle(k, [px, 0.6, pz], k.prop('pachira', [0, 0, 0], 20, [1.15, 1.75, 1.1])); const halo = glow(k, px, 1.2, pz - 0.3, 1.4, 1.6, 0xb0ff80, 0.35);
      const D = 9; let pop = false; k.tick((_d, t) => { const ph = t % D, g = ph < 2.2 ? 0 : Math.min(1, (ph - 2.2) / 2.6), e = g < 1 ? 1 - Math.pow(1 - g, 3) + Math.sin(g * P) * 0.06 : 1, out = ph > D - 0.8 ? (D - ph) / 0.8 : 1, q = Math.max(0.02, e * out); plant.scale.set(q * (0.72 + 0.28 * q), q, q * (0.72 + 0.28 * q)); plant.rotation.z = (1 - q) * 0.22 + Math.sin(t * 1.3) * 0.015 * q; plant.rotation.y = (1 - q) * 1.6; plant.rotation.x = Math.sin(t) * 0.012; (halo.material as THREE.MeshBasicMaterial).opacity = Math.sin(Math.min(1, g) * P) * 0.5 * k.lit; if (g >= 1 && !pop) { pop = true; k.snd('bubble_pop', 0.35, 0.8); for (let i = 0; i < 9; i++) k.puff([px + (Math.random() - 0.5) * 0.3, 1.75, pz], 0xffc0e0, 1.6, 0.05, 0.3); } if (g === 0) pop = false; });
      u.play([{ do: 'pour', dur: 2.4, hit: 0.2, face: 0.55, on: () => k.snd('pour', 0.3) }, { wait: 0.6, look: [px, 0.8, pz] }, { do: 'flinch', dur: 0.6, look: [px, 1.4, pz] }, { do: 'emote:clap', dur: 2.2 }, { do: 'pour', dur: 1.6, look: null }, { wait: 1.6 }]);
    },
  },
  livestock: {
    view: { w: 6.2 },
    make(k) {
      const s = onSet(k, 'pen'); void s; const u = k.unit(['hoodie', 'jeans', 'boots_work', 'hat_cap'], { seed: 260, at: [0.9, 0.35], yaw: -0.5, hold: ['bucket'] }); const X = k.w / 2 - 0.7;
      const hens = [0, 1, 2, 3].map((i) => ({ x: -X + i * 0.5, z: -0.2 + (i % 2) * 0.6, yaw: 1, sp: 0, wait: i * 0.35, home: [-X + 0.3 + i * 0.55, 0.1 + ((i * 7) % 5) * 0.22], b: null as import('./kit').Beast | null })); hens.forEach((h, i) => k.beast('pale_hen', { at: [h.x, h.z], hmax: 0.62, scale: 1.25 - (i % 2) * 0.15 }, (b) => { h.b = b; })); const D = 10;
      k.tick((dt, t) => { const ph = t % D, call = ph > 1 && ph < 7; hens.forEach((h, i) => { const a = i * 1.15 - 0.6, tx = call ? u.x - 0.12 - Math.cos(a) * 0.72 : h.home[0], tz = call ? u.z + 0.15 + Math.sin(a) * 0.5 : h.home[1], dx = tx - h.x, dz = tz - h.z, L = Math.hypot(dx, dz), run = ph > 1 + h.wait || !call; const v = run && L > 0.06 ? Math.min(call ? 2.1 : 0.9, L * 3 + 0.2) : 0; h.sp += (v - h.sp) * (1 - Math.exp(-7 * dt)); if (L > 0.02) { h.x += (dx / L) * Math.min(L, h.sp * dt); h.z += (dz / L) * Math.min(L, h.sp * dt); const w = h.sp > 0.15 ? Math.atan2(dx, dz) : Math.atan2(u.x - h.x, u.z - h.z); let d = (w - h.yaw) % (P * 2); if (d > P) d -= P * 2; if (d < -P) d += P * 2; h.yaw += d * (1 - Math.exp(-8 * dt)); } if (h.b) { h.b.g.position.set(h.x, Math.abs(Math.sin(t * 15 + i)) * 0.05 * Math.min(1, h.sp), h.z); h.b.g.rotation.set(Math.sin(t * 15 + i) * 0.06 * Math.min(1, h.sp), h.yaw, Math.sin(t * 7.5 + i) * 0.08 * Math.min(1, h.sp)); if (h.sp < 0.2 && call && ph > 3) h.b.g.rotation.x = Math.max(0, Math.sin(t * 6 + i * 2)) * 0.5; } }); if (call && ph > 1.2 && ph < 4 && Math.random() < dt * 10) k.puff([u.x - 0.35, 0.9, u.z + 0.35], 0xf0d890, 0.6, 0.03, -0.9); });
      u.play([{ do: 'emote:cheer', dur: 1.2, hit: 0.3, on: () => { k.snd('bag_shake', 0.4); k.snd('tim_squeak', 0.12, 1.6); } }, { do: 'pour', dur: 2.6, hit: 0.3, on: () => k.snd('tc_pea', 0.3) }, { do: 'pour', dur: 2.2 }, { wait: 1.2 }, { do: 'emote:wave', dur: 1.6 }, { wait: 1.2 }]);
    },
  },
  // ---------------------------------------------------------------- the kitchen
  hearth: {
    dim: 0.42,
    make(k) {
      const b = k.b, x = 0.2, z = -0.3; k.prop('firepit', [x, 0, z], 20, [1.3, 0.3, 1.2]); for (let i = 0; i < 4; i++) k.prop('log', [x + (i % 2 ? 0.08 : -0.08), 0.1 + i * 0.03, z + (i > 1 ? 0.08 : -0.06)], i * 47 + 12, [0.72, 0.11, 0.11]); b.add('lamp', gem(0.2, 8, 0.07), 0xff6a20, at(x, 0.05, z));
      for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; b.add('metal', tube([[x + Math.cos(a) * 0.62, 0, z + Math.sin(a) * 0.5], [x, 1.55, z]], 0.018, 1, 5, false), 0x4a4a44); } b.add('metal', prism(0.008, 0.6, 4), 0x8a8a80, at(x, 1.25, z)); const pot = bundle(k, [x, 0.52, z], k.prop('pot', [0, 0, 0], 0, [0.56, 0.31, 0.56])); const lid = k.part((r) => { r.add('metal', lathe([[0, 0.06], [0.12, 0.05], [0.27, 0], [0.27, -0.015], [0, -0.015]], 14), 0x6a6a64); r.add('wood', gem(0.035, 6, 0.04), 0xb8804a, at(0, 0.09, 0)); }, [x, 0.815, z]);
      const fl = [0, 1, 2, 3, 4].map((i) => { const m = glow(k, x + (i - 2) * 0.09, 0.3, z + 0.1 + (i % 2) * 0.06, 0.24, 0.55, [0xff7a20, 0xffb040, 0xff5a18][i % 3], 0.95); return m; }), gl = glow(k, x, 0.5, z + 0.3, 2.4, 2.0, 0xff8a30, 0.5), pool = glow(k, x, 0.02, z, 3.2, 2.4, 0xff8030, 0.5, true); void pool; k.prac(x, 0.62, z + 0.45, 0xff9240, 4.6, 5.2, (t) => 0.86 + Math.sin(t * 11) * 0.07 + Math.sin(t * 27) * 0.05); let r = 0;
      k.tick((dt, t) => { fl.forEach((m, i) => { m.scale.set(0.8 + Math.sin(t * 13 + i * 2) * 0.2, 0.85 + Math.sin(t * 17 + i * 3) * 0.3, 1); m.position.y = 0.26 + m.scale.y * 0.1; }); gl.scale.setScalar(0.95 + Math.sin(t * 9) * 0.05); const boil = (t % 4.2) > 2.2 ? 1 : 0.15; r += dt * 34; lid.position.y = 0.815 + Math.abs(Math.sin(r)) * 0.035 * boil; lid.rotation.set(Math.sin(r) * 0.09 * boil, 0, Math.cos(r * 0.8) * 0.1 * boil); pot.rotation.z = Math.sin(t * 1.4) * 0.02; if (Math.random() < dt * (3 + boil * 9)) k.puff([x + (Math.random() - 0.5) * 0.3, 0.9, z], 0xf0e8d8, 2.0, 0.11, 0.5); if (Math.random() < dt * 5) k.sparks([x, 0.4, z], 1, 0.4, 0xff9040); if (boil > 0.5 && Math.random() < dt * 5) k.snd('tc_clack', 0.08, 1.2 + Math.random() * 0.5); });
      k.prop('log', [-0.98, 0, -0.45], 70, [1.5, 0.36, 0.38]); for (let i = 0; i < 6; i++) k.prop('log', [1.5 + (i % 3) * 0.15 - Math.floor(i / 3) * 0.02, Math.floor(i / 3) * 0.14, -1.25], 90, [0.62, 0.15, 0.15]); for (const [n, px, pz] of [['can_opener', 0.95, 0.2], ['empty_can', 1.05, 0.35], ['bowl', -0.35, 0.35], ['frying_pan', 1.35, -0.15]] as [string, number, number][]) k.item(n, [px, 0.0, pz], [0, px, 0], 1.3, true); shelfWall(k, 0.1, 1.72, 2.0, ['dish_ramen', 'pot', 'empty_jar', 'kettle', 'pickle_jar', 'bowl']);
      const u = k.unit(['sweater', 'jeans', 'boots_work', 'beanie'], { seed: 390, at: [-0.82, -0.28], yaw: P / 2 - 0.35, full: 'sit' }); u.look = [x, 0.7, z]; u.play([{ wait: 1.6 }, { do: 'cook', dur: 2.4, hit: 0.4, on: () => k.snd('pot_bubble', 0.2) }, { do: 'eat', dur: 2.0, hit: 0.5, on: () => k.snd('eat', 0.2) }, { wait: 0.8 }, { do: 'emote:clap', dur: 1.2 }]); const v = k.unit(['coat_winter', 'jeans', 'sneakers'], { seed: 1777, at: [1.12, 0.08], yaw: -P / 2 - 0.3, full: 'sit' }); v.look = [x, 0.6, z]; v.play([{ wait: 2.6 }, { do: 'emote:shrug', dur: 1.4 }, { wait: 2.2 }, { do: 'drink', dur: 1.8 }]);
    },
  },
  butcher: {
    make(k) {
      const b = k.b, x = 0.1, z = -0.4; b.add('wood', cbox(1.15, 0.46, 0.7, 0.03), 0xc89a62, at(x, 0.7, z), { rep: 0.5 }); for (const q of [0.55, 0.86]) b.add('metal', cbox(1.17, 0.04, 0.72, 0.01), 0x8a8a80, at(x, q, z)); legs(b, x, z, 1.1, 0.62, 0.5, 'wood', 0x8a6238, 0.11); b.add('leather', cbox(0.9, 0.006, 0.5, 0.002), 0x9a3426, at(x + 0.05, 0.935, z));
      // the rack of ribs: seven pieces, each comes away
      const ribs = [...Array(7)].map((_, i) => bundle(k, [x - 0.28 + i * 0.104, 0.94, z + 0.02], k.prop('ribcut', [0, 0, 0], 0, [0.104, 0.15, 0.5]))); let n = 0; const off = ribs.map(() => 0);
      k.tick((dt) => { ribs.forEach((r, i) => { off[i] = i < n ? Math.min(1, off[i] + dt * 3.2) : Math.max(0, off[i] - dt * 4); const u = off[i], e = 1 - (1 - u) ** 2; r.position.x = x - 0.28 + i * 0.104 - e * (0.22 - i * 0.012); r.position.y = 0.94 + Math.sin(u * P) * 0.07; r.rotation.z = Math.sin(u * P) * 0.5 + (u >= 1 ? 0.12 * (i % 2 ? 1 : -1) : 0); }); });
      const chop = (): Beat => ({ do: 'hammer', dur: 0.75, hit: 0.48, on: () => { n = Math.min(7, n + 1); k.snd('flesh_cut', 0.3); k.snd('dmg_hit_wood', 0.3, 0.8); for (let i = 0; i < 5; i++) k.puff([x - 0.28 + n * 0.104, 1.05, z + 0.1], 0xc83a2a, 0.5, 0.035, 0.1); } });
      b.add('chrome', prism(0.018, k.w - 0.8, 6), 0xffffff, at(0, 2.1, -1.35, 0, 0, P / 2)); const hung = [['beef', -1.75, 0.22, 1.05], ['links', -1.2, 0.92, 1.05], ['ham', -0.72, 1.12, 1.2], ['links', 0.62, 0.92, 1.05], ['ham', 1.0, 1.12, 1.25], ['beef', 1.42, 0.22, 1.05]] as [string, number, number, number][]; hung.forEach(([m, px, y, s], i) => { const g = bundle(k, [px, 2.1, -1.35], k.prop(m, [0, y - 2.1, 0], (i * 31) % 40 - 20, s)); k.tick((_d, t) => { g.rotation.z = Math.sin(t * 0.8 + i * 1.7) * 0.025; }); }); k.item('wolf_meat', [x + 0.45, 0.94, z - 0.18], [0, 0, 0], 1.2, true); k.item('bucket', [x + 0.95, 0, z + 0.35], [0, 0, 0], 1.2, true); k.item('hacksaw', [x - 0.48, 0.95, z - 0.2], [0, 0.4, P / 2], 1.2); table(k, 1.65, -1.3, 0.9, 0.5, 0.85, 0xe0dcc8); k.item('small_meat_raw', [1.5, 0.88, -1.25], [0, 0, 0], 1.4, true); k.item('wolf_meat', [1.8, 0.88, -1.3], [0, 1, 0], 1.2, true); k.prac(x, 1.9, z + 0.5, 0xffc890, 1.6, 3.4); glow(k, x, 1.0, z, 1.0, 0.7, 0xffb080, 0.1);
      const u = k.unit(['sweater', 'jeans', 'boots_work', 'gloves_rubber'], { seed: 1204, at: [x + 0.05, z - 0.62], yaw: 0, hold: ['machete', 'crude_axe'] }); u.look = [x, 0.95, z + 0.2]; u.play([chop(), { wait: 0.18 }, chop(), { wait: 0.18 }, chop(), { wait: 0.5 }, chop(), { wait: 0.18 }, chop(), { wait: 0.18 }, chop(), chop(), { wait: 1.2 }, { do: 'pickup', dur: 1.2, hit: 0.6, on: () => { n = 0; } }, { wait: 0.5 }]);
    },
  },
  // ---------------------------------------------------------------- the mind
  calm_loop: {
    dim: 0.6,
    make(k) {
      const b = k.b, x = -0.25, z = -0.55; k.prop('barber', [x, 0, z - 0.05], 12, [0.86, 1.5, 1.3]);
      const halo = k.part((r) => { r.add('chrome', lathe([[0.2, 0], [0.23, 0.02], [0.2, 0.04]], 18), 0xffffff); for (let i = 0; i < 6; i++) r.add('lamp', prism(0.016, 0.03, 6), 0xb090ff, at(Math.cos(i * 1.05) * 0.215, 0.02, Math.sin(i * 1.05) * 0.215)); }, [x, 1.62, z - 0.1]); b.add('metal', tube([[x + 0.7, 0, z - 0.5], [x + 0.7, 1.9, z - 0.5], [x + 0.1, 2.05, z - 0.2], [x, 1.95, z - 0.12]], 0.022, 16, 6), 0xb8b4d0); for (let i = 0; i < 4; i++) b.add('rubber', tube([[x + Math.cos(i) * 0.2, 1.64, z - 0.1 + Math.sin(i) * 0.2], [x + 0.35, 1.75 + i * 0.05, z - 0.45], [0.85, 1.35 + i * 0.05, -1.15]], 0.007, 12, 4), [0xd85a4a, 0x5ad08a, 0x5a8ad8, 0xe0c04a][i]);
      // the trace: it jitters, then a needle settles it
      b.add('paint', cbox(1.15, 1.0, 0.45, 0.04), 0x8a80b0, at(1.05, 1.25, -1.35), { rep: 0.5 }); b.add('metal', cbox(1.0, 0.9, 0.5, 0.02), 0x5a5670, at(1.05, 0.45, -1.35)); b.add('rubber', cbox(0.92, 0.6, 0.02, 0.01), 0x101018, at(1.05, 1.4, -1.118)); const tr: number[] = Array(100).fill(0); let calm = 0, acc = 0; const scr = drawn(0.86, 0.54, 120, () => { /* below */ }, { glow: 2.3 }); scr.m.position.set(1.05, 1.4, -1.1); k.add(scr.m); glow(k, 1.05, 1.4, -0.95, 1.4, 1.0, 0x9a80ff, 0.3); for (let i = 0; i < 5; i++) b.add('bakelite', prism(0.03, 0.03, 8), 0xffffff, at(0.7 + i * 0.17, 1.0, -1.11, P / 2)); const needle = k.part((r) => r.add('metal', cbox(0.006, 0.2, 0.006, 0.001), 0xff5a3a, at(0, 0.1, 0)), [0.72, 0.62, -1.08]); b.add('paint', cbox(0.36, 0.28, 0.02, 0.005), 0xf4ecd0, at(0.72, 0.72, -1.09));
      k.tick((dt, t) => { const ph = t % 9; calm += ((ph > 2.5 && ph < 8 ? 1 : 0) - calm) * (1 - Math.exp(-1.6 * dt)); acc += dt; needle.rotation.z = (1 - calm) * Math.sin(t * 23) * 0.6 + calm * Math.sin(t * 1.4) * 0.12; halo.position.y = 1.62 + Math.sin(t * 1.4) * 0.015; if (acc < 0.045) return; acc = 0; tr.shift(); tr.push(calm * Math.sin(t * 5.5) * 0.45 + (1 - calm) * (Math.random() - 0.5) * 1.9); scr.redraw((c, W, H) => { c.fillStyle = '#120c26'; c.fillRect(0, 0, W, H); c.fillStyle = '#2c2050'; for (let i = 0; i < W; i += 13) c.fillRect(i, 0, 1, H); for (let i = 0; i < H; i += 13) c.fillRect(0, i, W, 1); for (let i = 0; i < 100; i++) { const y = H * 0.5 - tr[i] * H * 0.36; c.fillStyle = i > 96 ? '#ffffff' : calm > 0.5 ? '#a8ffd0' : '#ff9ac0'; c.fillRect((i / 100) * W, y - 1, 2, 3); } }); });
      b.add('lamp', prism(0.05, 0.4, 10), 0xb48aff, at(-1.45, 1.0, -1.3)); b.add('metal', prism(0.07, 0.8, 8), 0x5a5670, at(-1.45, 0.4, -1.3)); k.prac(-0.6, 1.75, 0.2, 0xb494ff, 2.4, 4, (t) => 0.8 + 0.2 * Math.sin(t * 1.4)); rug(k, x, 0.1, 1.9, 1.3, 0x4a3a7a, 0xb8a0e8);
      const u = k.unit(['shirt_office', 'slacks', 'socks'], { seed: 808, at: [x, z - 0.02], yaw: 0.12, full: 'sit' }); u.y = 0.08; u.play([{ do: 'shiver', dur: 2.2 }, { wait: 0.4 }, { do: 'breathe', dur: 3.2 }, { do: 'breathe', dur: 3.2 }]); const v = k.unit(['lab_coat', 'slacks', 'dress_shoes', 'glasses'], { seed: 41, at: [0.62, -0.42], yaw: 2.6, hold: ['notebook'] }); v.look = [1.05, 1.4, -1.1]; v.play([{ do: 'read', dur: 3 }, { wait: 0.6 }, { do: 'type', dur: 1.8 }, { wait: 1.0 }]);
    },
  },
  // ---------------------------------------------------------------- the house
  lab_bench: {
    make(k) {
      const s = onSet(k, 'lab'); const u = k.unit(['lab_coat', 'slacks', 'dress_shoes', 'glasses'], { seed: 11, at: [s.at.x, s.at.z], yaw: 0, hold: ['beaker', 'notebook'] }); const f = glow(k, 0.15, 1.2, -0.2, 0.4, 0.6, 0x6a9aff, 0.4), g2 = glow(k, 0.15, 1.24, -0.15, 0.6, 0.6, 0x6aff9a, 0.22); let lit = 0, go = 0;
      k.tick((dt, t) => { const ph = t % 10; go = ph > 1.4 && ph < 9 ? 1 : 0; if (go && lit < 0.05) { k.snd('tc_ign', 0.4); k.sparks([0.15, 1.05, -0.25], 8, 0.5, 0x8ab0ff); } lit += (go - lit) * (1 - Math.exp(-(go ? 14 : 5) * dt)); f.visible = lit > 0.03; f.scale.set(0.7 + Math.sin(t * 21) * 0.1, (0.4 + lit * 0.6) * (1 + Math.sin(t * 17) * 0.12), 1); g2.scale.setScalar(0.4 + lit * (0.7 + Math.sin(t * 5) * 0.1)); if (lit > 0.6 && Math.random() < dt * 7) k.puff([0.15, 1.3, -0.3], 0xb0ffd0, 1.8, 0.07, 0.45); }); if (k.lamp) { k.lamp.k = 2.2; k.lamp.r = 2.6; } k.lampK = () => 0.15 + lit * 0.95;
      u.play([{ do: 'flinch', dur: 0.5, hit: 0.1 }, { wait: 0.7, look: [0.15, 1.1, -0.2] }, { do: 'mix', dur: 2.6, hit: 0.3, on: () => k.snd('glass_clink', 0.2) }, { do: 'mix', dur: 2.6 }, { do: 'read', dur: 2.4, look: null }, { wait: 1.2 }]);
    },
  },
};
