// THE ARCHIVE'S SCENES (round 41): what happens in each room, by cell id. A scene lays out its room with the kit
// (./kit.ts) and gives its units their beats; the wall gives the walls, the lamps and the state. A cell with no scene
// here gets one from its wing, its items and its trade (./auto.ts).
//
// TO ADD A SCENE: put `cell_id: { make(k) { ... } }` in SCENES here (or in ./scenes2.ts, ./quests.ts). The origin is the
// middle of the floor, back wall z = -1.8, open front z = +2.4; keep the acting inside |x| < 1.6 and turned to the
// front. `view` moves the camera's rest (metres off the middle, how wide it frames, a turn of the head).
import * as THREE from 'three';
import { extrude } from '../scene/facet';
import type { Kit } from './kit';
import type { Grade } from '../monitor/stage';
import { drawn } from './kit';
import { SETS } from './sets';
import { at, bolt, boxes, bulb, C, cbox, cot, crate, gem, glow, lampStand, lathe, legs, monitorSet, pegs, prism, rug, shelfWall, sleeper, table, tube } from './stuff';

/** how a scene is shot: how far off, how high the eye, what it looks at (the subject's middle), the lens; `side` where the subject stands across the picture (-1..1), `roll` a tilt of the head */
export interface Shot { d?: number; h?: number; x?: number; y?: number; z?: number; yaw?: number; fov?: number; side?: number; up?: number; roll?: number; /** how much nearer than `d` (0.86) */ near?: number }
export interface Scene { make(k: Kit): void; shot?: Shot; /** which variant of its branch's place it plays in; a place of its own */ variant?: number; place?: string; grade?: Grade; /** the old framing (metres off the middle, how wide) */ view?: { x?: number; y?: number; w?: number; h?: number }; dim?: number; post?: number }
const P = Math.PI;
/** the unit of a work set, at its spot */
export function onSet(k: Kit, key: keyof typeof SETS) { const S = SETS[key]; k.set.key = key; S.make(k); const [x, y, z, col, i, r] = S.prac; k.prac(x, y, z, col, i * 0.8, r * 1.25, (t) => k.set.pracK(t, 1)); return k.set; }

export const SCENES: Record<string, Scene> = {
  // ---------------------------------------------------------------- core
  first_room: {
    view: { x: -0.35, w: 6.2 },
    make(k) {
      const cx = -1.0, cz = -0.75; rug(k, 0.3, 0.35, 2.6, 1.5, 0x8a3a2e); cot(k, cx, cz, 0x5a7a6a);
      // a crate for a table: a clock, a mug, a photograph; a chair with a coat; a set left on
      crate(k, 0.42, 0, -1.1, 0.5, 0.1); k.item('alarm_clock', [0.32, 0.41, -1.05], [0, 0.2, 0], 1.3, true); k.item('mug', [0.54, 0.41, -0.98], [0, 0, 0], 1.3, true); k.item('photo_old', [0.45, 0.42, -1.25], [-0.3, 0, 0], 1.2, true);
      table(k, 2.35, -1.25, 1.15, 0.6, 0.74); const m = monitorSet(k, 2.2, 0.77, -1.25, 0.56, 0.46);
      const scr = drawn(m.w, m.w * 0.75, 150, () => { /* below */ }, { glow: 2.6 }); scr.m.position.set(m.x, m.y, m.z + 0.012); k.add(scr.m); let sw = 0;
      k.tick((dt, t) => { sw += dt; if (sw < 0.12) return; sw = 0; scr.redraw((c, W, H) => { c.fillStyle = '#0c2a16'; c.fillRect(0, 0, W, H); c.fillStyle = '#7affa0'; for (let i = 0; i < 6; i++) c.fillRect(6, 7 + i * 8, 8 + ((i * 37 + Math.floor(t * 2)) % 9) * 5, 3); c.fillStyle = 'rgba(190,255,200,.25)'; c.fillRect(0, (t * 30) % H, W, 5); }); });
      k.item('radio_portable', [2.75, 0.77, -1.2], [0, -0.3, 0], 1.3, true); boxes(k, 3.2, -1.2, 3, 4); k.item('backpack_hiking', [1.45, 0, -1.3], [0, 0.3, 0], 1, true);
      shelfWall(k, -0.95, 1.55, 1.5, ['water_bottle', 'notebook', 'lantern', 'empty_can', 'compass']); k.item('sneakers', [-0.25, 0, -0.05], [0, 0.4, 0], 1, true);
      const u = k.unit(['tshirt_stripe', 'sweatpants', 'socks'], { seed: 4711, at: [cx - 0.1, cz], y: 0.44, yaw: P / 2, full: 'lie' });
      glow(k, -0.6, 1.1, 0.2, 3.4, 2.0, 0xffe0a0, 0.07);
      u.play([{ full: 'lie', wait: 3.4 }, { full: 'sit', y: 0.02, face: 0, wait: 0.7, start: (a) => { a.at(cx + 0.35, cz + 0.12, 0, 0.03); k.snd('chair_squeak', 0.18); } }, { do: 'mo_catch_breath', dur: 1.8 }, { do: 'emote:wave', dur: 1.8 }, { wait: 1.4 },
        { full: '', to: [0.95, 0.25], v: 0.9, face: 0.35 }, { do: 'emote:flex', dur: 2.4 }, { wait: 1.1 }, { to: [cx + 0.4, cz + 0.55], v: 0.9, face: 0 }, { full: 'sit', wait: 1.0, start: (a) => a.at(cx + 0.35, cz + 0.12, 0, 0.03) }, { full: 'lie', wait: 0.6, start: (a) => a.at(cx - 0.1, cz, P / 2, 0.44) }]);
      k.prac(0.42, 1.3, -0.8, 0xffcf80, 0.6, 3);
    },
  },
  // ---------------------------------------------------------------- the field
  light_fingers: {
    make(k) {
      // the chest of drawers, on the slant, its drawers run out one after another
      const g = k.part((b) => { b.add('wood', cbox(1.15, 1.18, 0.05, 0.01), 0x7a4e30, at(0, 0.62, -0.24)); for (const x of [-0.56, 0.56]) b.add('wood', cbox(0.05, 1.18, 0.5, 0.008), 0x8a5a38, at(x, 0.62, 0)); for (const y of [0.05, 0.43, 0.81, 1.2]) b.add('wood', cbox(1.17, 0.05, 0.54, 0.008), y > 1 ? 0xa87048 : 0x7a4e30, at(0, y, 0.01), { rep: 0.6 }); for (const x of [-0.5, 0.5]) for (const z of [-0.18, 0.2]) b.add('wood', gem(0.04, 6, 0.05), 0x5a3a24, at(x, 0.02, z)); }, [0.15, 0, -1.05]);
      const dr = [0, 1, 2].map((i) => { const d = k.part((b) => { b.add('wood', cbox(1.04, 0.32, 0.04, 0.012), 0x9a6a42, at(0, 0, 0.23)); b.add('wood', cbox(1.0, 0.02, 0.42, 0.003), 0xb88a5a, at(0, -0.14, 0)); for (const x of [-0.49, 0.49]) b.add('wood', cbox(0.02, 0.24, 0.42, 0.003), 0xb88a5a, at(x, -0.04, 0)); for (const x of [-0.27, 0.27]) b.add('brass', lathe([[0, 0], [0.03, 0], [0.036, 0.02], [0, 0.04]], 8), 0xd8b060, at(x, 0.02, 0.25, P / 2)); for (let q = 0; q < 6; q++) b.add('sponge', cbox(0.16, 0.12, 0.3, 0.04), [0xc84a3a, 0xe8e0c8, 0x4a7a9a, 0xd8a848][(q + i) % 4], at(-0.4 + q * 0.16, -0.05 + (q % 2) * 0.03, 0, 0.1 * q, 0.2 * (q % 3), 0), { rep: 0.3 }); }, [0.15, 0.24 + i * 0.38, -1.04]); return d; });
      const open = [0, 0, 0], want = [0, 0, 0]; k.tick((dt) => dr.forEach((d, i) => { open[i] += (want[i] - open[i]) * (1 - Math.exp(-9 * dt)); d.position.z = -1.04 + open[i] * 0.36; d.rotation.x = open[i] * 0.05; }));
      k.item('jewellery_box', [0.45, 1.225, -1.05], [0, -0.3, 0], 1.3, true); k.item('silver_candlestick', [-0.2, 1.225, -1.12], [0, 0, 0], 1.3, true); k.item('opera_glasses', [0.12, 1.225, -0.98], [0, 0.4, 0], 1.3, true); const mir = drawn(0.6, 0.75, 90, (c, W, H) => { const q = c.createLinearGradient(0, 0, W, H); q.addColorStop(0, '#d8e8d8'); q.addColorStop(0.5, '#8aa89a'); q.addColorStop(1, '#c8dcc8'); c.fillStyle = q; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 3; i++) c.fillRect(8 + i * 12, 0, 5, H); }); mir.m.position.set(0.15, 1.72, -1.765); k.add(mir.m); for (const [x, y, w, h] of [[0.15, 2.12, 0.72, 0.06], [0.15, 1.32, 0.72, 0.06], [-0.18, 1.72, 0.06, 0.86], [0.48, 1.72, 0.06, 0.86]]) k.b.add('brass', cbox(w, h, 0.05, 0.012), 0xc8a050, at(x, y, -1.76));
      // the spoils: an open bag, things tossed about, a chair on its side
      k.b.add('leather', lathe([[0, 0], [0.24, 0.02], [0.28, 0.16], [0.24, 0.3], [0.2, 0.31], [0.22, 0.16], [0, 0.1]], 12), 0x8a5a34, at(1.15, 0, -0.35)); k.item('gold_chain', [1.12, 0.26, -0.3], [0, 0.4, 0], 1.4); k.item('silverware_set', [1.2, 0.28, -0.42], [0.4, 0.4, 0], 1.2); rug(k, 0.1, 0.15, 2.4, 1.3, 0x3a5a6a);
      for (const [n, x, z, r] of [['socks', -0.75, 0.3, 0.5], ['scarf', 0.55, 0.45, 2], ['shirt_office', -0.45, 0.75, 1.2], ['novel', 0.95, 0.7, 0.4]] as [string, number, number, number][]) k.item(n, [x, 0.02, z], [0, r, 0], 1.2, true);
      lampStand(k, -1.45, -1.3, 1.5); k.prac(-1.4, 1.5, -1.05, 0xffc878, 1.6, 3.6);
      const thrown = k.item('socks', [0, -5, 0], [0, 0, 0], 1.2); let ft = -1; const from = new THREE.Vector3(); k.tick((dt) => { if (ft < 0 || !thrown) return; ft += dt; const u = ft / 0.55; thrown.position.set(from.x + (1.15 - from.x) * u, from.y + (0.3 - from.y) * u + Math.sin(u * P) * 0.5, from.z + (-0.35 - from.z) * u); thrown.rotation.set(u * 7, u * 4, 0); if (u >= 1) { ft = -1; thrown.position.y = -5; k.puff([1.15, 0.35, -0.3], 0xd8c89a, 0.7, 0.08); k.snd('cloth', 0.2); } });
      const u = k.unit(['hoodie', 'jeans', 'sneakers', 'gloves_work'], { seed: 211, at: [0.1, -0.28], yaw: P });
      const pull = (i: number) => ({ do: 'loot', dur: 1.7, hit: 0.2, face: P + (i - 1) * 0.12, on: () => { want.fill(0); want[i] = 1; k.snd('drawer_wood', 0.3, 0.9 + i * 0.12); } });
      const toss = { do: 'throw', dur: 0.6, hit: 0.5, face: P / 2 + 0.2, on: () => { u.joint('handR', from); ft = 0; } };
      u.play([pull(2), toss, pull(1), toss, pull(0), { do: 'emote:shrug', dur: 1.2, face: 0.3 }, { wait: 0.4 }]); void g;
    },
  },
  deep_pockets: {
    make(k) {
      // the pack frame on a low crate: everything he owns, tied on, swaying
      crate(k, 0.35, 0, -0.45, 0.62, 0.05); const pk = k.part((b) => {
        for (const x of [-0.24, 0.24]) b.add('metal', prism(0.018, 1.35, 6), 0xc8a050, at(x, 0.67, -0.12)); for (let i = 0; i < 5; i++) b.add('metal', prism(0.012, 0.48, 5), 0xc8a050, at(0, 0.12 + i * 0.28, -0.12, 0, 0, P / 2));
        b.add('leather', cbox(0.52, 0.62, 0.34, 0.06), 0x5a7a4a, at(0, 0.4, 0.08), { rep: 0.3 }); b.add('leather', cbox(0.5, 0.2, 0.36, 0.05), 0x4a6a3e, at(0, 0.78, 0.07), { rep: 0.3 }); for (const x of [-0.17, 0.17]) { b.add('leather', cbox(0.2, 0.26, 0.1, 0.03), 0x6a8a58, at(x, 0.3, 0.29), { rep: 0.3 }); b.add('brass', cbox(0.05, 0.04, 0.02, 0.005), 0xe0b860, at(x, 0.4, 0.345)); }
        b.add('sponge', prism(0.13, 0.7, 10), 0xc86a3a, at(0, 0.98, 0.08, 0, 0, P / 2), { rep: 0.3 }); for (const x of [-0.22, 0.22]) b.add('leather', lathe([[0.135, -0.02], [0.145, 0], [0.135, 0.02]], 10), 0x3a2a1e, at(x, 0.98, 0.08, 0, 0, P / 2));
        b.add('chrome', lathe([[0, 0], [0.13, 0], [0.14, 0.1], [0.13, 0.1], [0, 0.02]], 12), 0xffffff, at(0.36, 0.55, 0.12, 0, 0, -P / 2)); b.add('wood', prism(0.018, 1.2, 6), 0xa87a4a, at(-0.33, 0.75, 0.02, 0, 0, 0.12)); b.add('metal', cbox(0.2, 0.26, 0.03, 0.01), 0x9aa0a0, at(-0.4, 1.38, 0.02, 0, 0, 0.12)); b.add('rubber', lathe([[0.1, 0], [0.13, 0.03], [0.1, 0.06]], 12), 0x2a2a28, at(-0.3, 0.42, 0.24, P / 2)); b.add('lamp', gem(0.05, 8, 0.07), 0xffd070, at(0.33, 0.98, 0.26));
      }, [0.35, 0.5, -0.5]);
      const cush = k.part((b) => { b.add('sponge', cbox(0.62, 0.16, 0.5, 0.06), 0xd8a03a, at(0, 0, 0), { rep: 0.25 }); b.add('sponge', cbox(0.64, 0.02, 0.52, 0.006), 0xb07a28, at(0, 0, 0)); }, [0.35, 1.72, -0.42]);
      let wob = 0, wv = 0; k.tick((dt, t) => { wv += (-wob * 60 - wv * 3.2) * dt; wob += wv * dt; pk.rotation.z = wob + Math.sin(t * 1.1) * 0.012; pk.rotation.x = wob * 0.4; cush.position.x = 0.35 - pk.rotation.z * 1.2; cush.rotation.z = pk.rotation.z * 1.3; });
      // the sofa it came off, one seat bare to the springs
      const sx = -1.35; k.b.add('sponge', cbox(1.5, 0.3, 0.75, 0.05), 0xa87a2e, at(sx, 0.27, -1.3), { rep: 0.3 }); k.b.add('sponge', cbox(1.5, 0.55, 0.2, 0.06), 0xb8862e, at(sx, 0.68, -1.6), { rep: 0.3 }); for (const q of [-1, 1]) k.b.add('sponge', cbox(0.18, 0.55, 0.78, 0.06), 0xa87a2e, at(sx + q * 0.74, 0.36, -1.3), { rep: 0.3 }); k.b.add('sponge', cbox(0.62, 0.16, 0.5, 0.06), 0xd8a03a, at(sx - 0.33, 0.5, -1.22), { rep: 0.25 }); for (let i = 0; i < 6; i++) k.b.add('chrome', lathe([[0.04, 0], [0.045, 0.02], [0.04, 0.04], [0.045, 0.06], [0.04, 0.08]], 8), 0xffffff, at(sx + 0.13 + (i % 3) * 0.17, 0.42, -1.34 + Math.floor(i / 3) * 0.22));
      for (const [n, x, z] of [['rope', 1.2, 0.2], ['kettle', 1.45, -0.6], ['canteen', -0.5, 0.45], ['duct_tape', 0.95, 0.55], ['water_jug', 1.5, -1.2]] as [string, number, number][]) k.item(n, [x, 0, z], [0, x * 2, 0], 1.1, true); boxes(k, 1.75, -1.35, 2, 2);
      bulb(k, 0.15, 2.3, 0.1, { shade: 0x5a7a4a, k: 1.8 });
      const u = k.unit(['tshirt_stripe', 'jeans', 'boots_work', 'beanie'], { seed: 902, at: [-0.42, -0.3], yaw: P / 2 - 0.2 });
      u.play([{ do: 'craft', dur: 1.8, hit: 0.5, on: () => { wv += 0.9; k.snd('sg_strap', 0.25); } }, { do: 'drag', dur: 1.4, hit: 0.6, on: () => { wv -= 1.6; k.snd('tc_ratchet', 0.25); } }, { do: 'shove', dur: 0.6, hit: 0.45, on: () => { wv += 2.6; k.puff([0.35, 1.7, -0.3], 0xe8d8b0, 0.9, 0.1); k.snd('thud_soft', 0.3); } }, { wait: 0.7 }, { do: 'emote:clap', dur: 1.1, face: 0.6 }, { wait: 0.6, face: P / 2 - 0.2 }]);
    },
  },
  keen_eye: {
    dim: 0.3,
    view: { w: 7.4 },
    make(k) {
      // a long dark hall, a green beam, and what answers it
      const finds = [['gold_watch', -3.2, 0.42], ['crystal_decanter', -1.7, 0.42], ['pocket_watch', 1.8, 0.42], ['gold_award', 3.1, 0.42], ['necklace', 0.2, 0.42]].filter(([, x]) => k.fits(x as number)) as [string, number, number][];
      const gl = finds.map(([n, x, y], i) => { crate(k, x, 0, -1.35, 0.5, i * 0.3, 0xa88a5a); k.item(n, [x, y, -1.3], [0, 0.4, 0], 1.9, true); const h = glow(k, x, y + 0.14, -1.02, 0.75, 0.75, 0x6affa0, 0.9); return { x, h }; }); boxes(k, -2.4, -1.4, 3, 1); boxes(k, 2.4, -1.35, 2, 5);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.62, 3.0, 14, 1, true).translate(0, -1.5, 0).rotateX(-P / 2), new THREE.MeshBasicMaterial({ color: 0x3aff7a, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); const pool = glow(k, 0, 0.02, 0, 1.6, 1.2, 0x4aff8a, 0.65, true), disc = glow(k, 0, 1, -1.74, 1.4, 1.4, 0x4aff8a, 0.6); k.add(cone);
      const u = k.unit(['jacket_leather', 'jeans', 'boots_work', 'hat_cap'], { seed: 33, at: [-1.6, 0.25], yaw: P, hold: ['flashlight'] }), H = new THREE.Vector3(); let ang = P;
      k.prac(0, 1, -1.2, 0x5aff90, 2.2, 3); u.fidget = false; u.extra = { holdingLight: true, aimPitch: -0.12 } as never;
      k.tick((dt, t) => { const tgt = u.speed > 0.1 ? u.yaw : P + Math.sin(t * 0.9) * 0.75; ang += (tgt - ang) * (1 - Math.exp(-3 * dt)); u.joint('handR', H); const dx = Math.sin(ang), dz = Math.cos(ang); cone.position.copy(H); cone.rotation.set(0.22, ang, 0, 'YXZ'); const s = dz < -0.2 ? Math.min(3, (H.z + 1.74) / -dz) : 2.6, hx = H.x + dx * s, hz = H.z + dz * s; cone.scale.setScalar(s / 3); (cone.material as THREE.MeshBasicMaterial).opacity = 0.13 * k.lit; disc.visible = hz < -1.4; disc.position.x = hx; pool.position.set(H.x + dx * s * 0.8, 0.03, Math.max(-1.5, H.z + dz * s * 0.8)); if (k.lamp) k.lamp.at = [hx, 0.9, Math.max(-1.2, hz + 0.4)]; for (const f of gl) f.h.scale.setScalar(Math.max(0.001, 1.2 - Math.abs(f.x - hx) * 1.5) * (0.85 + 0.15 * Math.sin(t * 11 + f.x))); });
      const X = Math.min(3, k.w / 2 - 1); u.play([{ to: [-X * 0.55, 0.3], v: 0.8, face: P }, { wait: 2.6 }, { to: [X * 0.5, 0.3], v: 0.8, face: P }, { wait: 2.2 }, { do: 'emote:point', dur: 1.5, hit: 0.3, on: () => k.snd('scan_new', 0.2) }, { to: [X, 0.25], v: 0.8, face: P }, { wait: 2 }, { to: [-X, 0.25], v: 0.9, face: P }, { wait: 1.6 }]);
    },
  },
  survey_echo: {
    dim: 0.45,
    view: { w: 6.4, y: 0.35 },
    make(k) {
      // the pinger on its tripod; rings go out over the floor and the rooms they touch are drawn on the air
      for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; k.b.add('metal', tube([[0.35, 0.62, -0.35], [0.35 + Math.cos(a) * 0.32, 0, -0.35 + Math.sin(a) * 0.32]], 0.014, 2, 5, false), 0x8a9088); } k.b.add('metal', prism(0.13, 0.22, 10), 0x4a6a5a, at(0.35, 0.74, -0.35)); k.b.add('brass', lathe([[0.05, 0], [0.17, 0.05], [0.19, 0.16], [0.17, 0.16], [0.04, 0.04]], 14), 0xd8b060, at(0.35, 0.85, -0.35)); k.b.add('lamp', gem(0.05, 8, 0.06), 0x7affd0, at(0.35, 0.95, -0.35));
      const N = 4, rings = [...Array(N)].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 48).rotateX(-P / 2), new THREE.MeshBasicMaterial({ color: 0x6affc8, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.position.set(0.35, 0.03, -0.35); k.add(m); return m; });
      // the map it draws: rooms as lit lines, on the wall behind and rising with each ring
      const boxs: { m: THREE.LineSegments; d: number }[] = [], mat = () => new THREE.LineBasicMaterial({ color: 0x8affd8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
      const R = [[-1.7, 0.6, 1.0, 0.6], [-0.55, 0.6, 1.1, 0.6], [0.75, 0.6, 1.3, 0.6], [2.0, 0.6, 0.9, 0.6], [-1.5, 1.35, 1.4, 0.7], [0.1, 1.35, 1.5, 0.7], [1.6, 1.35, 1.2, 0.7], [-0.9, 2.2, 1.7, 0.8], [1.1, 2.2, 1.9, 0.8], [0, 3.1, 2.4, 0.8]]; for (const [x, y, w, h] of R) if (k.fits(x, w / 2) && y + h / 2 < k.h) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w - 0.1, h - 0.1, 0.7)), mat()); e.position.set(x, y, -1.3); k.g.add(e); boxs.push({ m: e, d: Math.hypot(x - 0.35, y - 0.9) }); }
      let tp = 0; k.tick((dt, t) => { tp = (t % 3.2) / 3.2; rings.forEach((r, i) => { const u = tp * 1.25 - i * 0.07; r.visible = u > 0 && u < 1; r.scale.setScalar(0.2 + u * 3.4); (r.material as THREE.MeshBasicMaterial).opacity = (1 - u) * 0.8 * k.lit; }); for (const q of boxs) { const s = tp * 4.6 - q.d; (q.m.material as THREE.LineBasicMaterial).opacity = (s < 0 ? 0.1 : Math.max(0.16, 1 - s * 0.32)) * k.lit; } if (k.lamp) k.lamp.k = 1.2 + Math.max(0, 1 - tp * 2.4) * 3.4; void dt; });
      k.prac(0.35, 1.0, -0.2, 0x6affc8, 1.6, 4.2); k.glb('storage_cart', [-1.95, 0, -0.7], 80); k.item('map_lobby', [-1.0, 0.02, 0.5], [0, 0.4, 0], 1.6, true); k.item('compass', [-0.6, 0.02, 0.75], [0, 0, 0], 1.6, true); k.glb('hand_truck', [2.2, 0, -1.0], -30);
      const u = k.unit(['vest_hiviz', 'jeans', 'boots_work', 'hard_hat', 'gloves_work'], { seed: 71, at: [-0.35, -0.3], yaw: P / 2, full: 'kneel', hold: ['walkie_talkie', 'multimeter'] }); u.look = [0.35, 0.9, -0.35];
      u.play([{ do: 'craft', dur: 1.6, hit: 0.9, on: () => k.snd('cy_beep', 0.15) }, { wait: 1.5, start: () => { k.snd('scan_start', 0.25, 0.8); }, look: [0.4, 1.7, -1.5] }, { wait: 0.1, look: [0.35, 0.9, -0.35] }]);
    },
  },
  soft_soles: {
    dim: 0.4,
    view: { w: 6 },
    make(k) {
      sleeper(k, 0.25, -0.95, 1.15); k.b.add('sponge', cbox(2.9, 0.12, 1.25, 0.05), 0x9a8a6a, at(0.2, 0.05, -0.95), { rep: 0.4 });
      for (let i = 0; i < 9; i++) k.item(['empty_can', 'soda_can_empty', 'bone', 'long_bone'], [-1.9 + i * 0.48, 0.01, 0.25 + ((i * 37) % 10) * 0.045], [P / 2 * (i % 2), i * 1.3, 0], 1.1, true); lampStand(k, -2.6, -1.35, 1.35, 0xffb870, 0xc88a5a); k.prac(-2.5, 1.35, -1.1, 0xffb060, 1.5, 4.4); boxes(k, 2.7, -1.35, 3, 3); k.item('ringer_bell', [1.4, 0.0, 0.2], [0, 0, 0], 1.3, true);
      const X = Math.min(3.2, k.w / 2 - 0.7), u = k.unit(['hoodie', 'jeans', 'socks'], { seed: 128, at: [-X, 0.95], yaw: P / 2, hold: ['sneakers'] }); u.fidget = false; const S = 'sneak';
      u.play([{ stance: S, to: [-X * 0.4, 0.95], v: 0.42 }, { wait: 0.9, stance: S, look: [0.2, 0.5, -0.9] }, { to: [X * 0.1, 0.98], v: 0.34, stance: S }, { do: 'flinch', dur: 0.5, hit: 0.1, on: () => k.snd('plastic_tap', 0.3) }, { wait: 1.7, look: [-0.4, 0.4, -0.9] }, { to: [X, 0.95], v: 0.42, look: null }, { stance: 'stand', wait: 0.5, face: 0 }, { do: 'mo_catch_breath', dur: 1.6 }, { to: [X * 0.98, 1.5], v: 0.7 }, { to: [-X, 1.55], v: 1.0 }, { wait: 0.6, face: P / 2 }]);
    },
  },
  haggler: {
    dim: 0.7,
    make(k) {
      rug(k, 0, -0.3, 2.8, 1.7, 0x6a2a3a); table(k, 0, -0.45, 1.25, 0.62, 0.74, 0x8a5a38); k.b.add('sponge', cbox(0.62, 0.012, 0.36, 0.004), 0x2a5a44, at(0, 0.772, -0.42)); const w = k.item(['gold_watch', 'pocket_watch'], [0, 0.785, -0.4], [-0.5, 0.3, 0], 2.4, true); const gw = glow(k, 0, 0.86, -0.22, 0.5, 0.5, 0xffd060, 0.5);
      for (const q of [-1, 1]) k.glb('stool_tall', [q * 0.98, 0, -0.55], q * 30); k.item('coin_jar', [0.42, 0.768, -0.62], [0, 0, 0], 1.3, true); k.item('cash_roll', [-0.44, 0.768, -0.56], [0, 0.4, 0], 1.6, true); k.item('calculator', [0.34, 0.768, -0.28], [0, -0.3, 0], 1.3, true);
      // the coins that slide across, one, then another
      const coins = [0, 1, 2, 3].map(() => k.part((b) => b.add('brass', prism(0.035, 0.009, 12), 0xffd870), [-0.5, 0.778, -0.32])); let paid = 0; const sl = coins.map(() => 0); k.tick((dt, t) => { coins.forEach((c, i) => { const want = i < paid ? 1 : 0; sl[i] += Math.sign(want - sl[i]) * Math.min(Math.abs(want - sl[i]), dt * (want ? 2.2 : 9)); const u = 1 - (1 - sl[i]) ** 3; c.position.set(-0.52 + u * 0.72, 0.778 + (i % 2) * 0.01, -0.3 + i * 0.035); c.rotation.y = u * 5; }); gw.scale.setScalar(0.9 + Math.sin(t * 2.2) * 0.12); });
      shelfWall(k, 0, 1.65, 2.0, ['antique_figurine', 'crystal_decanter', 'gold_award', 'medal_case', 'cameo_brooch', 'opera_glasses']); bulb(k, 0, 1.95, -0.3, { shade: 0x2a5a44, k: 2.0 });
      const pay = (n: number) => () => { paid = n; k.snd('coins', 0.3, 0.9 + n * 0.08); };
      const a = k.unit(['shirt_office', 'slacks', 'dress_shoes', 'hat_cap'], { seed: 51, at: [-0.98, -0.5], yaw: P / 2 - 0.35, full: 'sit' }), b = k.unit(['jacket_denim', 'jeans', 'boots_work'], { seed: 640, at: [0.98, -0.5], yaw: -P / 2 + 0.35, full: 'sit' }); a.look = [0.9, 1.25, -0.5]; b.look = [-0.9, 1.25, -0.5]; a.g.position.y = b.g.position.y = 0;
      a.y = b.y = 0.16; a.play([{ do: 'pickup', dur: 0.9, on: pay(1) }, { wait: 2.6 }, { do: 'pickup', dur: 0.9, on: pay(2) }, { wait: 2.2 }, { do: 'emote:facepalm', dur: 1.4 }, { do: 'pickup', dur: 0.9, on: pay(4) }, { wait: 2.8 }, { wait: 0.3, start: () => { paid = 0; } }]);
      b.play([{ wait: 1.2 }, { do: 'emote:shrug', dur: 1.3 }, { wait: 2.2 }, { do: 'emote:mock', dur: 1.3 }, { wait: 2.9 }, { do: 'emote:clap', dur: 1.4 }, { wait: 1.6 }]); void w;
    },
  },
  // ---------------------------------------------------------------- the yard
  blunt: { make(k) { const s = onSet(k, 'combat'); const u = k.unit(['jacket_denim', 'jeans', 'boots_work', 'gloves_work'], { seed: 19, at: [s.at.x, s.at.z], yaw: s.yaw, hold: ['pipe'] }); const hit = (v: number) => () => { s.dummy!.w.kick(v); k.puff([-0.4, 1.3, 0.1], 0xe8d8a0, 0.8, 0.08); k.puff([-0.5, 1.2, 0.2], 0xe8d8a0, 0.9, 0.07); k.snd('hit_blunt', 0.35, 0.9 + Math.random() * 0.2); }; u.play([{ do: 'cb_club', dur: 0.5, hit: 0.5, weapon: 'blunt', on: hit(6) }, { wait: 0.35 }, { do: 'swing', dur: 0.55, hit: 0.5, weapon: 'blunt', on: hit(-6) }, { wait: 0.8 }, { do: 'cb_overhead', dur: 0.7, hit: 0.56, two: true, weapon: 'blunt', on: hit(11) }, { wait: 1.3 }]); } },
  blade: {
    shot: { x: -0.35, d: 4.3 },
    view: { w: 6 },
    make(k) {
      // a rail of hanging sides; he goes down the row
      const X = Math.min(3.2, k.w / 2 - 0.5), n = Math.floor((X * 2) / 0.95), hooks: { g: THREE.Group; cut: THREE.Group; x: number; a: number; v: number; off: number }[] = []; k.b.add('metal', prism(0.03, X * 2 + 0.6, 6), 0x9aa0a0, at(0, 2.35, -0.55, 0, 0, P / 2)); for (const x of [-X, 0, X]) k.b.add('metal', prism(0.02, k.h - 2.35, 5), 0x7a8080, at(x, (k.h + 2.35) / 2, -0.55));
      for (let i = 0; i < n; i++) { const x = -X + 0.45 + i * 0.95, big = 0.9 + ((i * 7) % 3) * 0.08; const g = k.part((b) => { for (let c = 0; c < 4; c++) b.add('chrome', cbox(0.02, 0.06, 0.008, 0.002), 0xffffff, at(0, -0.04 - c * 0.06, 0, 0, (c % 2) * P / 2)); b.add('chrome', tube([[0, -0.24, 0], [0.05, -0.32, 0], [0, -0.4, 0], [-0.05, -0.34, 0]], 0.01, 8, 5), 0xffffff); b.add('leather', hullSide(0.2 * big, 0.55 * big), 0xb84a3a, at(0, -0.66, 0), { rep: 0.3 }); for (let r = 0; r < 4; r++) b.add('bakelite', tube([[-0.15 * big, -0.56 - r * 0.09, 0.09], [0, -0.55 - r * 0.09, 0.14], [0.15 * big, -0.58 - r * 0.09, 0.08]], 0.014, 6, 5), 0xf0e4d0); }, [x, 2.35, -0.55]);
        const cut = k.part((b) => { b.add('leather', hullSide(0.2 * big, 0.5 * big), 0xc05442, at(0, -0.25, 0), { rep: 0.3 }); b.add('leather', prism(0.17 * big, 0.02, 10), 0xe8a090, at(0, 0.0, 0)); b.add('bakelite', prism(0.04, 0.03, 8), 0xf8f0e0, at(0.03, 0.005, 0.02)); }, [x, 1.42, -0.55]); hooks.push({ g, cut, x, a: 0, v: 0, off: 0 }); }
      const chop = (i: number) => (): void => { const h = hooks[i]; if (!h) return; h.v += 3.4; h.off = 0.001; k.snd('flesh_cut', 0.35, 0.9 + Math.random() * 0.2); for (let q = 0; q < 5; q++) k.puff([h.x, 1.42, -0.4], 0xc83a2a, 0.5, 0.04, -0.6); };
      k.tick((dt) => { for (const h of hooks) { h.v += (-h.a * 26 - h.v * 1.4) * dt; h.a += h.v * dt; h.g.rotation.z = h.a * 0.22; if (h.off > 0) { h.off += dt; const y = 1.42 - 4.4 * h.off * h.off, fl = 0.32; h.cut.position.y = Math.max(fl, y); h.cut.rotation.z = Math.min(1.45, h.off * 2.6); if (y < fl && h.off < 0.6) { h.off = 0.6; k.snd('body_thud', 0.25); } if (h.off > 9) { h.off = 0; h.cut.rotation.z = 0; } } else { h.cut.position.set(h.x + Math.sin(h.a * 0.22) * 0.9, 1.42, -0.55); h.cut.rotation.z = h.a * 0.22; } } });
      k.b.add('metal', cbox(X * 2, 0.05, 0.7, 0.01), 0x9aa0a0, at(0, 0.03, -0.55)); k.b.add('metal', cbox(X * 2 - 0.1, 0.02, 0.6, 0.006), 0x7a2a22, at(0, 0.06, -0.55)); pegs(k, 0, 1.5, 1.8, ['machete', 'knife_kitchen', 'knife_hunting', 'mantis_blade', 'saw']); k.prac(0, 2.0, 0.4, 0xffb080, 1.4, 4);
      const u = k.unit(['hoodie', 'jeans', 'boots_work', 'gloves_rubber'], { seed: 88, at: [-X + 0.45, 0.25], yaw: P, hold: ['machete'] }); const beats: import('./kit').Beat[] = []; for (let i = 0; i < n; i++) beats.push({ to: [-X + 0.35 + i * 0.95, 0.22], v: 1.2, face: P + 0.12 }, { do: i % 2 ? 'cb_cut' : 'swing', dur: 0.42, hit: 0.4, weapon: 'blade', on: chop(i) }, { wait: 0.45 }); beats.push({ do: 'emote:flex', dur: 1.8, face: 0.2 }, { to: [-X + 0.4, 0.9], v: 1.3, face: P }); u.play(beats);
    },
  },
  thrower: {
    view: { w: 6.6 }, post: 3.1,
    make(k) {
      // the far wall's ledge of bottles, a crate of more, an arm
      const X = Math.min(3.4, k.w / 2 - 0.7), wx = X - 0.1; k.b.add('wood', cbox(0.3, 0.9, 1.9, 0.012), 0x8a6a48, at(wx, 0.45, -0.7), { rep: 0.6 }); k.b.add('wood', cbox(0.36, 0.05, 2.0, 0.01), 0xa8845a, at(wx, 0.92, -0.7)); k.b.add('wood', cbox(0.05, 2.3, 2.2, 0.01), 0xb08a5a, at(wx + 0.42, 1.15, -0.7), { rep: 0.7 }); const tg = drawn(0.9, 0.9, 40, (c, W, H) => { for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#e8e0c8' : '#a83a28'; c.beginPath(); c.arc(W / 2, H / 2, (W / 2) * (1 - i * 0.2), 0, 7); c.fill(); } }); tg.m.position.set(wx + 0.385, 1.55, -0.7); tg.m.rotation.y = -P / 2; k.add(tg.m);
      const cols = [0x4aa85a, 0xc87a2a, 0x6ab8d8, 0x4aa85a, 0xd8d0a8], bot = (c: number) => (b: import('../monitor/props').FacetBuilder) => { b.add('glass', lathe([[0, 0], [0.05, 0], [0.052, 0.16], [0.02, 0.22], [0.02, 0.3], [0.026, 0.31], [0, 0.31]], 10), c); b.add('paint', prism(0.0535, 0.07, 10), 0xe8dcb8, at(0, 0.09, 0)); }, up = cols.map((c, i) => k.part(bot(c), [wx, 0.945, -1.4 + i * 0.35]));
      for (let i = 0; i < 4; i++) k.item('brick', [wx - 0.5, 0.0, -1.5 + i * 0.18], [0, i, 0], 1, true); crate(k, -X + 0.75, 0, 0.1, 0.55, 0.2); for (let i = 0; i < 6; i++) k.item(['empty_bottle', 'glass_bottle_throw'], [-X + 0.6 + (i % 3) * 0.14, 0.42, 0.0 + Math.floor(i / 3) * 0.2], [0, i, 0], 1, true); boxes(k, -X + 0.2, -1.35, 3, 6); k.glb('drum', [0.2, 0, -1.35]);
      for (let i = 0; i < 14; i++) k.b.add('glass', cbox(0.05, 0.012, 0.03, 0.003, 0.4), cols[i % 5], at(wx - 0.25 - ((i * 31) % 10) * 0.05, 0.008, -1.5 + ((i * 17) % 20) * 0.09, 0, i, 0));
      const shot = k.part(bot(0x4aa85a), [0, -5, 0]); let ft = -1, ti = 0; const a = new THREE.Vector3(), e = new THREE.Vector3(); const hidden = cols.map(() => 0);
      k.tick((dt) => { hidden.forEach((h, i) => { if (h > 0) { hidden[i] = h - dt; up[i].visible = hidden[i] <= 0; } }); if (ft < 0) return; ft += dt; const u = ft / 0.62; shot.position.lerpVectors(a, e, u); shot.position.y += Math.sin(u * P) * 0.42; shot.rotation.z = -u * 11; if (u < 1) return; ft = -1; shot.position.y = -5; up[ti].visible = false; hidden[ti] = 7; k.sparks([e.x, e.y, e.z], 22, 1.1, cols[ti], -0.6); k.puff([e.x, e.y, e.z + 0.1], 0xf0f0e0, 0.6, 0.12); k.snd('glass_break', 0.4, 0.9 + Math.random() * 0.25); });
      k.prac(wx - 0.6, 2.0, -0.2, 0xffd8a0, 2.0, 3.6);
      const u = k.unit(['tshirt_stripe', 'jeans', 'sneakers', 'hat_cap'], { seed: 301, at: [-X + 1.35, 0.1], yaw: P / 2 + 0.2, hold: ['empty_bottle'] }); const thr = (i: number): import('./kit').Beat[] => [{ do: 'throw', dur: 0.75, hit: 0.5, weapon: 'thrown', face: P / 2 + 0.18, on: (q) => { q.joint('handR', a); q.hold('R', null); ti = i; e.set(wx, 1.08, -1.4 + i * 0.35); ft = 0; k.snd('whoosh', 0.3); } }, { wait: 0.9 }, { do: 'pickup', dur: 0.9, hit: 0.55, face: -P / 2 - 0.4, on: (q) => { q.hold('R', ['empty_bottle']); k.snd('glass_clink', 0.2); } }, { wait: 0.25, face: P / 2 + 0.18 }]; u.play([...thr(2), ...thr(0), ...thr(4), ...thr(1), ...thr(3), { do: 'emote:cheer', dur: 1.7, face: 0.5 }]);
    },
  },
  // ---------------------------------------------------------------- the ward
  patch_up: {
    make(k) {
      // the edge of a ward bed, a tray, a roll of gauze going round and round
      const b = k.b; b.add('enamel', cbox(2.0, 0.08, 0.86, 0.02), 0xe8ece4, at(-0.1, 0.42, -0.85)); b.add('sponge', cbox(1.96, 0.14, 0.82, 0.05), 0xd0e8e0, at(-0.1, 0.53, -0.85), { rep: 0.4 }); b.add('sponge', cbox(0.42, 0.13, 0.62, 0.05), 0xffffff, at(-0.83, 0.65, -0.85)); for (const x of [-1.1, 0.9]) { b.add('chrome', tube([[x, 0, -1.24], [x, x < 0 ? 1.1 : 0.85, -1.24], [x, x < 0 ? 1.1 : 0.85, -0.46], [x, 0, -0.46]], 0.02, 14, 6, false), 0xffffff); b.add('enamel', cbox(0.03, 0.36, 0.7, 0.01), 0xe0f0e8, at(x, x < 0 ? 0.86 : 0.62, -0.85)); }
      b.add('chrome', cbox(0.55, 0.02, 0.4, 0.005), 0xffffff, at(1.35, 0.82, -0.5)); b.add('chrome', prism(0.016, 0.8, 6), 0xffffff, at(1.35, 0.41, -0.5)); b.add('metal', lathe([[0, 0], [0.2, 0], [0.18, 0.03], [0, 0.04]], 10), 0x8a9090, at(1.35, 0, -0.5)); for (const [n, x, z] of [['disinfectant', 1.2, -0.56], ['cotton_balls', 1.36, -0.42], ['gauze', 1.52, -0.55], ['scissors', 1.34, -0.6]] as [string, number, number][]) k.item(n, [x, 0.83, z], [0, x * 3, 0], 1.3, true);
      b.add('enamel', cbox(0.7, 0.9, 0.24, 0.02), 0xf0f4ec, at(1.25, 1.55, -1.66)); b.add('paint', cbox(0.26, 0.08, 0.01, 0.002), 0xd83a30, at(1.25, 1.55, -1.535)); b.add('paint', cbox(0.08, 0.26, 0.01, 0.002), 0xd83a30, at(1.25, 1.55, -1.534)); // the curtain on its rail, a drip
      b.add('chrome', prism(0.012, 2.6, 5), 0xffffff, at(-0.2, 2.25, -1.45, 0, 0, P / 2)); for (let i = 0; i < 12; i++) b.add('sponge', cbox(0.11, 1.7, 0.05 + (i % 2) * 0.05, 0.02), i % 2 ? 0x8ad0c4 : 0x9ae0d4, at(-1.45 + i * 0.1, 1.38, -1.45), { rep: 0.5 }); b.add('chrome', prism(0.012, 1.9, 6), 0xffffff, at(0.72, 0.95, -1.35)); b.add('glass', cbox(0.16, 0.24, 0.05, 0.02), 0xd8f4ff, at(0.72, 1.78, -1.32)); b.add('lamp', cbox(0.12, 0.12, 0.035, 0.01), 0xd84a3a, at(0.72, 1.73, -1.31));
      const roll = k.part((q) => { q.add('sponge', prism(0.05, 0.09, 12), 0xffffff, at(0, 0, 0, P / 2)); q.add('wood', prism(0.012, 0.092, 6), 0xb89a6a, at(0, 0, 0, P / 2)); }, [0, 1, 0]); const wrap = k.part((q) => { for (let i = 0; i < 4; i++) q.add('sponge', lathe([[0.052, -0.026], [0.058, 0], [0.052, 0.026]], 10), i % 2 ? 0xffffff : 0xe8e8e0, at(0, i * 0.036, 0)); }, [0, 0, 0]);
      const u = k.unit(['sweater', 'jeans', 'boots_work'], { seed: 45, at: [0.12, -0.52], yaw: 0.12, y: 0.1, full: 'sit' }); const E = new THREE.Vector3(), H = new THREE.Vector3(), R = new THREE.Vector3(); u.play([{ do: 'bandage', dur: 3.2, hit: 0.3, on: () => k.snd('bandage', 0.25) }, { do: 'bandage', dur: 3.2 }, { wait: 0.6 }, { do: 'emote:flex', dur: 1.6 }, { wait: 0.5 }]);
      k.tick((_d, t) => { u.joint('farmL', E); u.joint('handL', H); wrap.position.lerpVectors(E, H, 0.45); wrap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), H.clone().sub(E).normalize()); const on = u.beats[u.i]?.do === 'bandage'; roll.visible = on; u.joint('handR', R); roll.position.copy(R).y += 0.05; roll.rotation.z = t * 6; }); k.prac(0.2, 1.95, 0.2, 0xf4fffa, 1.0, 3);
    },
  },
  clean_sutures: {
    make(k) {
      const s = onSet(k, 'medic'); const u = k.unit(['scrubs_top', 'scrubs_pants', 'sneakers', 'gloves_rubber', 'face_mask'], { seed: 23, at: [s.at.x, s.at.z], yaw: s.yaw, y: 0, full: 'sit', hold: ['suture_needle', 'scalpel'] }); u.look = [-0.35, 0.82, -0.15];
      const p = k.unit(['tshirt_stripe', 'jeans', 'sneakers'], { seed: 977, at: [s.patient!.at.x, s.patient!.at.z], yaw: s.patient!.yaw, full: 'sit' }); p.pose = (r, t) => { r.j.uarmL.rotation.set(-1.25, 0.15, 0.55); r.j.farmL.rotation.set(-0.15, 0, 0); r.j.handL.rotation.set(0.1, 0, 0.2); r.j.head.rotation.set(0.05, 0.55 + Math.sin(t * 0.4) * 0.05, 0); r.j.uarmR.rotation.set(-0.35, 0, -0.25); r.j.farmR.rotation.set(-1.2, 0, 0); };
      const th = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), new THREE.LineBasicMaterial({ color: 0xf0f0ff })); th.frustumCulled = false; k.g.add(th); const H = new THREE.Vector3(); k.tick(() => { u.joint('handR', H); const q = th.geometry.attributes.position as THREE.BufferAttribute; q.setXYZ(0, -0.42, 0.87, -0.2); q.setXYZ(1, (H.x - 0.42) / 2, Math.min(0.92, H.y), H.z / 2 - 0.1); q.setXYZ(2, H.x, H.y, H.z); q.needsUpdate = true; });
      u.play([{ do: 'stitch', dur: 2.4, hit: 0.7, on: () => k.snd('cloth', 0.12, 1.5) }, { do: 'stitch', dur: 2.4 }, { do: 'pickup', dur: 1.0, face: 0.5, hit: 0.5, on: () => k.snd('tc_tick', 0.2) }, { wait: 0.3, face: s.yaw }]);
    },
  },
};
/** a side of meat: a faceted slab, wider at the shoulder */
export function hullSide(r: number, h: number): THREE.BufferGeometry { return extrude([[-r * 0.35, -h / 2], [r * 0.5, -h * 0.47], [r, -h * 0.2], [r * 0.8, h * 0.1], [r * 0.45, h * 0.38], [r * 0.1, h / 2], [-r * 0.25, h * 0.4], [-r * 0.8, h * 0.05], [-r * 0.95, -h * 0.28]], r * 0.75, r * 0.2).translate(0, 0, -r * 0.35); }
void bolt; void C; void legs;
