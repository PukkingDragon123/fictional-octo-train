// AN INHABITANT'S ROOM (round 41): a viewing cell. The live creature walks behind the glass; beside it is the record
// board with three nails. Every photograph the player took hangs there as the print it is, with its page of the file
// pinned next to it; a bare nail over a pale patch is one still to take. One maker for every inhabitant.
import * as THREE from 'three';
import { creatureFile, type CreatureCell } from '../../../game/archive';
import { file } from '../../../game/meridian';
import { drawn, type Beast, type Kit } from './kit';
import { hash, roomOf } from './plan';
import { FRAME } from './wall';
import type { Scene } from './scenes';
import { at, cbox, crate, gem, glow, lathe, prism, tube } from './stuff';

const P = Math.PI, GZ = 0.45, BW = 1.78;
type Ctx = CanvasRenderingContext2D;
const INK = '#2a2018', FAINT = '#7a6a4a';
const lines = (c: Ctx, s: string, w: number) => { const out: string[] = []; let l = ''; for (const q of s.split(/\s+/)) { if (l && c.measureText(l + ' ' + q).width > w) { out.push(l); l = q; } else l = l ? l + ' ' + q : q; } if (l) out.push(l); return out; };
function page(c: Ctx, W: number, H: number, head: string, body: string[], seed: number) {
  c.fillStyle = ['#efe4c2', '#ece0ba', '#f1e8cc'][seed % 3]; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(150,110,50,.13)'; for (let i = 0; i < 46; i++) c.fillRect((i * 71 + seed * 13) % W, (i * 43 + seed * 7) % H, 5, 2);
  c.fillStyle = 'rgba(110,130,150,.25)'; for (let y = 46; y < H - 6; y += 18) c.fillRect(10, y, W - 20, 1); c.fillStyle = 'rgba(120,80,30,.28)'; c.fillRect(0, H - 3, W, 3); c.fillRect(W - 2, 0, 2, H);
  c.textBaseline = 'alphabetic'; c.fillStyle = INK; let fs = 32; c.font = `${fs}px Alagard`; if (c.measureText(head).width > W - 24) { fs = 16; c.font = '16px Alagard'; } c.fillText(head, 12, fs === 32 ? 32 : 28);
  c.font = '16px Alagard'; let y = 60; for (const [i, b] of body.entries()) { c.fillStyle = i ? FAINT : INK; for (const l of lines(c, b, W - 24)) { if (y > H - 8) return; c.fillText(l, 12, y); y += 18; } y += 4; }
}
/** a print with its white border; the picture comes in when it has loaded */
function print(url: string, w: number, h: number) {
  const d = drawn(w, h, 360, (c, W, H) => { c.fillStyle = '#f6f1e2'; c.fillRect(0, 0, W, H); c.fillStyle = '#15140f'; c.fillRect(8, 8, W - 16, H - 34); });
  const im = new Image(); im.onload = () => d.redraw((c, W, H) => { c.fillStyle = '#f6f1e2'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(120,100,60,.2)'; c.fillRect(0, H - 2, W, 2); c.imageSmoothingEnabled = false; const pw = W - 16, ph = H - 34, k = Math.max(pw / im.width, ph / im.height), sw = pw / k, sh = ph / k; c.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, 8, 8, pw, ph); }); im.src = url; return d;
}
const GLASS = (() => { let t: THREE.CanvasTexture | null = null; return () => { if (t) return t; const cv = document.createElement('canvas'); cv.width = cv.height = 96; const c = cv.getContext('2d')!; c.clearRect(0, 0, 96, 96); for (const [x, w, a] of [[14, 16, 0.55], [34, 4, 0.7], [64, 9, 0.35]]) for (let y = 0; y < 96; y++) { c.fillStyle = `rgba(225,255,240,${a})`; c.fillRect(Math.round(x + (96 - y) * 0.42) % 96, y, w, 1); } for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(220,240,225,.5)'; c.fillRect((i * 37) % 96, (i * 59) % 96, 2 + (i % 3), 1); } t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.userData = { keep: true }; return t; }; })();

function make(k: Kit, c: CreatureCell) {
  const f = creatureFile(c.id)!, s = hash(c.id), b = k.b, w = k.w, h = k.h, th = c.threat, L = -w / 2 + 0.04, R = w / 2 - 0.04, X = R - BW, ew = X - L, mx = (L + X) / 2, top = Math.min(h - 0.28, 4.6);
  const col = [0xd8ffc0, 0xffe0a0, 0xffd090, 0xffb070, 0xff8a60, 0xff6a50][Math.min(5, th)], paint = [0x7aa88a, 0x8a9a6a, 0x6a94a0, 0xa89060][Math.floor(s * 4)];
  // ------------------------------------------------ the enclosure: its floor, what is in it, the frame and the glass
  b.add('sponge', cbox(ew, 0.1, 2.2, 0.01), [0x6a5a34, 0x5a6a3a, 0x7a6a4a, 0x55605a][Math.floor(s * 17) % 4], at(mx, 0.05, -0.68), { rep: 0.4 });
  b.add('metal', cbox(ew, 0.34, 0.16, 0.02), 0x8a9484, at(mx, 0.17, GZ)); b.add('hazard', cbox(ew, 0.07, 0.17, 0.004), 0xffffff, at(mx, 0.37, GZ)); b.add('paint', cbox(ew + 0.1, 0.2, 0.22, 0.02), paint, at(mx, top + 0.1, GZ)); if (h - top > 0.32) b.add('paint', cbox(ew, h - top - 0.2, 0.06, 0.004), 0x9aa890, at(mx, (h + top + 0.2) / 2, GZ));
  const np = Math.max(1, Math.round(ew / 3.4)); for (let i = 0; i <= np; i++) { const x = L + (i / np) * ew, end = !(i % np); b.add('paint', cbox(end ? 0.11 : 0.055, top, end ? 0.16 : 0.09, 0.012), paint, at(x, top / 2, GZ)); if (!end) continue; for (let q = 0; q < 6; q++) b.add('metal', gem(0.018, 5, 0.018), 0xe0e4d4, at(x, 0.55 + q * ((top - 0.7) / 5), GZ + 0.085)); }
  const gm = new THREE.MeshBasicMaterial({ map: GLASS(), transparent: true, opacity: 0.13, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xd8ffe8 }), gg = new THREE.PlaneGeometry(ew, top - 0.38), uv = gg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (ew / 2.6), uv.getY(i) * (top / 2.6)); const gl = new THREE.Mesh(gg, gm); gl.position.set(mx, (top + 0.38) / 2, GZ); gl.renderOrder = 5; k.g.add(gl);
  k.tick(() => { gm.opacity = 0.13 * k.lit * k.lit; });
  const lampY = top - 0.12; b.add('metal', cbox(Math.min(ew - 0.4, 1.8), 0.07, 0.16, 0.01), 0xb8c0ae, at(mx, lampY, -0.5)); b.add('lamp', cbox(Math.min(ew - 0.5, 1.7), 0.03, 0.09, 0.005), col, at(mx, lampY - 0.045, -0.5)); k.prac(mx, lampY - 0.35, -0.1, col, 4 + ew * 0.6, Math.max(4.6, ew * 1.2, top * 1.5)); glow(k, mx, lampY - 0.1, -0.35, Math.min(ew, 2.6), 0.8, col, 0.4); glow(k, mx, 0.12, -0.6, ew * 0.9, 1.9, col, 0.22, true);
  // the walls of it: scratches at the height of what made them, a bowl, what it was given
  const bx = (q: number) => L + 0.35 + q * (ew - 0.7); const kind = Math.floor(s * 91) % 5;
  if (kind === 0) { b.add('wood', prism(0.13, Math.min(1.7, ew * 0.45), 8), 0x7a5a38, at(bx(0.2), 0.22, -1.35, 0, 0.2, P / 2), { rep: 0.3 }); b.add('wood', prism(0.05, 0.6, 6), 0x8a6a44, at(bx(0.25), 0.55, -1.35, 0, 0, 0.4)); } else if (kind === 1) { for (let i = 0; i < 3; i++) b.add('rubber', new THREE.TorusGeometry(0.26, 0.09, 6, 12).toNonIndexed() as THREE.BufferGeometry, 0x3a3a34, at(bx(0.12) + (i % 2) * 0.06, 0.2 + i * 0.17, -1.3, P / 2)); } else if (kind === 2) { b.add('sponge', cbox(0.85, 0.42, 0.5, 0.05), 0xe0c068, at(bx(0.16), 0.3, -1.4, 0, 0.12), { rep: 0.25 }); for (let i = 0; i < 9; i++) b.add('sponge', cbox(0.34, 0.02, 0.03, 0.004), 0xe8cc70, at(bx(0.2) + ((i * 5) % 7) * 0.12, 0.11, -0.9 + ((i * 3) % 5) * 0.14, 0, i)); } else if (kind === 3) { b.add('glass', lathe([[0, 0], [0.62, 0], [0.6, 0.03], [0, 0.03]], 16), 0x5ab0c0, at(bx(0.8), 0.1, -0.9)); for (let i = 0; i < 9; i++) b.add('concrete', gem(0.11, 6, 0.08), 0x9a9a8a, at(bx(0.8) + Math.cos(i * 0.7) * 0.66, 0.13, -0.9 + Math.sin(i * 0.7) * 0.6)); } else { crate(k, bx(0.06), 0.1, -1.52, 0.42, 0.2); b.add('metal', tube([[bx(0.75), top - 0.1, -1.0], [bx(0.75), top - 0.9, -1.0]], 0.012, 1, 5, false), 0x9a9a8a); b.add('rubber', new THREE.TorusGeometry(0.28, 0.08, 6, 12).toNonIndexed() as THREE.BufferGeometry, 0x2a2a26, at(bx(0.75), top - 1.18, -1.0)); }
  b.add('enamel', lathe([[0, 0], [0.13, 0], [0.19, 0.08], [0.17, 0.08], [0.11, 0.015], [0, 0.015]], 12), 0xe8e4d4, at(bx(0.55), 0.1, 0.15)); if (th > 1) { const sc = drawn(0.9, 0.7, 60, (q, W, H) => { q.clearRect(0, 0, W, H); q.strokeStyle = 'rgba(30,20,14,.75)'; q.lineWidth = 2; for (let i = 0; i < 4; i++) { q.beginPath(); q.moveTo(6 + i * 9, 3 + i * 2); q.lineTo(16 + i * 9, H - 5 - i * 3); q.stroke(); } }); (sc.m.material as THREE.MeshLambertMaterial).transparent = true; sc.m.position.set(bx(0.66), Math.min(1.5, top * 0.45), -1.775); k.add(sc.m); }
  // ------------------------------------------------ the inhabitant
  let dz = -0.5, B: Beast | null = null; k.beast(liveKey(c), { at: [mx, dz], y: 0.1 + (SINK[c.species] ?? 0), hmax: Math.min(top - 0.35, th >= 5 ? 4.2 : 2.9), wmax: ew - 0.5, dmax: 1.95 }, (q) => { B = q; let y0b = 0.1; dz = Math.max(-0.62, Math.min(-0.25, GZ - 0.14 - Math.max(q.size.x, q.size.z) / 2)); q.g.position.z = dz; // (as near the glass as it fits)
    // a small thing is given a bench at the height of the eye; what flies is given the air
    if (q.size.y < 0.6) { const flat = q.size.y < Math.max(q.size.x, q.size.z) * 0.14 && q.size.z > 1; if (flat) { y0b = 1.45; q.g.rotation.order = 'YXZ'; q.g.rotation.z = 0.95; } else { const bw = Math.min(ew - 0.5, 2.8); y0b = 0.86; k.part((r) => { r.add('wood', cbox(bw, 0.07, 1.25, 0.01), 0x9a7a4c, at(0, 0.72, 0), { rep: 0.5 }); r.add('sponge', cbox(bw - 0.08, 0.06, 1.17, 0.02), 0x6a7a3a, at(0, 0.78, 0), { rep: 0.35 }); for (const a of [-1, 1]) for (const e of [-1, 1]) r.add('metal', cbox(0.07, 0.7, 0.07, 0.008), 0x7a8472, at(a * (bw / 2 - 0.1), 0.35, e * 0.5)); }, [mx, 0.02, dz]); } q.g.position.y = y0b; }
    const long = Math.max(q.size.x, q.size.z), side = q.size.z > 1.9 && q.size.z > q.size.x || y0b === 1.45; const span = Math.max(0, (y0b === 0.86 ? Math.min(ew - 0.5, 2.8) / 2 - 0.1 : ew / 2 - 0.28) - Math.min(long, 1.6) / 2);
    if (long > 1.75 || span < 0.2) { const y0 = side ? P / 2 - 0.18 : 0.18; k.tick((_d, t) => { const u = t * 0.35 + s * 9, m = Math.sin(u); q.g.rotation.y = y0 + m * 0.06; q.g.position.x = mx + Math.sin(u * 0.7) * Math.min(0.25, Math.max(0, ew / 2 - (side ? q.size.z : q.size.x) / 2 - 0.1)); q.g.position.z = dz + Math.max(0, Math.sin(u * 1.3)) * (side ? 0 : 0.12); }); return; }
    // it walks to one end, stands and looks out through the glass, turns, walks back
    const v = 0.34 + Math.min(0.3, q.size.y * 0.1), walk = (span * 2) / v, stop = 2.6, turn = 0.8, D = (walk + stop + turn) * 2; let yaw = P / 2, was = false; k.tick((d, t) => { const u = (t + s * 20) % D, half = D / 2, back = u >= half, p = u % half, e = Math.min(1, p / walk), x = (back ? 1 - 2 * e : 2 * e - 1) * span; const going = p < walk, want = going ? (back ? -P / 2 : P / 2) : p < walk + stop ? (back ? -0.35 : 0.35) : back ? P / 2 : -P / 2; let dy = want - yaw; dy = ((dy + P * 3) % (P * 2)) - P; yaw += dy * (1 - Math.exp(-4 * d)); if (going !== was) { was = going; q.gait(going); } const st = t * (5.2 / Math.max(0.6, q.size.y)); q.g.position.set(mx + x, y0b + (going ? Math.abs(Math.sin(st)) * 0.02 * q.size.y : 0), dz); q.g.rotation.set(0, yaw, going ? Math.sin(st) * 0.025 : 0); }); }); void B;
  // ------------------------------------------------ the record board
  const cx = X + BW / 2, z = GZ; b.add('paint', cbox(BW, h, 0.14, 0.01), 0xb8b494, at(cx, h / 2, z - 0.06), { rep: 0.8 }); b.add('wood', cbox(BW, 0.12, 0.17, 0.01), 0x7a5230, at(cx, 0.06, z - 0.04)); b.add('wood', cbox(BW - 0.08, 2.2, 0.05, 0.012), 0x8a6238, at(cx, 1.55, z + 0.02)); b.add('leather', cbox(BW - 0.18, 2.1, 0.03, 0.004), 0xd09a58, at(cx, 1.55, z + 0.04), { rep: 0.55 });
  b.add('brass', tube([[cx, 2.72, z + 0.02], [cx, 2.8, z + 0.2], [cx, 2.74, z + 0.34]], 0.014, 8, 5, false), 0xd8a848); b.add('brass', cbox(0.8, 0.06, 0.09, 0.02), 0xe0b458, at(cx, 2.72, z + 0.36)); b.add('lamp', cbox(0.72, 0.015, 0.05, 0.003), 0xffe0b0, at(cx, 2.685, z + 0.36)); glow(k, cx, 1.9, z + 0.09, 2.1, 2.2, 0xffd8a0, f.shots ? 0.16 : 0.34);
  const bz = z + 0.062, pw = 0.62, ph = 0.56, tw = 0.88, tt = 0.64; const files: [string, string[]][] = [[f.name ?? '', [f.what ?? '', f.cls ?? '']], [f.rule?.name ?? 'Rule', [f.rule?.text ?? '', ...f.notes]], ['Weakness', [f.weak ?? '', f.perk ? `Your blows land ${Math.round((f.perk.dmg - 1) * 100)}% harder on it. It notices you ${Math.round((1 - f.perk.notice) * 100)}% later.` : '']]];
  for (let i = 0; i < 3; i++) {
    const y = 2.23 - i * 0.69, px = X + 0.13 + pw / 2, tx = R - 0.1 - tw / 2, lean = (hash(c.id + i) - 0.5) * 0.07; b.add('chrome', prism(0.013, 0.07, 6), 0xf0f0e8, at(px, y + ph / 2 - 0.035, bz + 0.03, P / 2 - 0.25)); b.add('chrome', prism(0.03, 0.012, 8), 0xffffff, at(px, y + ph / 2 - 0.026, bz + 0.066, P / 2 - 0.25));
    if (i >= f.shots) { 
      // the board kept its colour where a print would hang; the nail's shadow falls across it
      const e = drawn(pw + 0.04, ph + 0.04, 60, (q, W, H) => { q.fillStyle = '#3a2412'; q.fillRect(0, 0, W, H); q.fillStyle = '#a87240'; q.fillRect(1, 1, W - 2, H - 2); for (let j = 0; j < 90; j++) { q.fillStyle = j % 3 ? '#96622f' : '#c08a50'; q.fillRect(1 + ((j * 37) % (W - 3)), 1 + ((j * 53) % (H - 3)), 1 + (j % 2), 1); } q.fillStyle = 'rgba(70,40,16,.75)'; for (let j = 0; j < 7; j++) q.fillRect(Math.round(W / 2 + j * 0.5), 2 + j, 2, 1); });
      e.m.position.set(px, y - 0.01, bz + 0.002); k.add(e.m); continue;
    }
    const pr = f.prints[i]; const m = print(pr?.url ?? '', pw, ph).m; (m.material as THREE.MeshLambertMaterial).color.setScalar(0.8); m.position.set(px, y, bz + 0.012); m.rotation.z = lean; k.add(m); k.spots.push({ at: [px, y, bz], w: pw, h: ph }); let sw = 0; k.tick((d, t) => { sw += d; m.rotation.z = lean + Math.sin(t * 0.9 + i * 2) * 0.012; }); void sw;
    const t = drawn(tw, tt, 300, (q, W, H) => page(q, W, H, files[i][0], files[i][1].filter(Boolean), i + Math.floor(s * 9))); t.m.position.set(tx, y, bz + 0.008); t.m.rotation.z = -lean * 0.4; k.add(t.m); k.spots.push({ at: [tx, y, bz], w: tw, h: tt }); b.add('paint', gem(0.022, 7, 0.016), [0xe04a2c, 0x3a8ac0, 0xe0b030][i], at(tx, y + tt / 2 - 0.035, bz + 0.026));
  }
  // ------------------------------------------------ this side of the glass: someone keeping count, where there is room
  if (w > 7 && f.shots > 0) { const u = k.unit(['lab_coat', 'slacks', 'boots_work', 'glasses'], { seed: Math.floor(s * 900) + 11, at: [L + ew * 0.3, GZ + 0.75], yaw: P - 0.3, hold: ['pencil', 'marker'], holdL: ['notebook'] }); u.look = [mx, 1.2, dz]; u.play([{ do: 'read', dur: 2.6 }, { wait: 1.8, look: [mx, 1.0, dz] }, { do: 'read', dur: 2.2 }, { wait: 1.2 }]); }
  const sx = Math.min(L + 0.5, X - 0.4); if (w > 5.6) { for (const q of [0, 1.15]) { b.add('metal', lathe([[0, 0], [0.13, 0], [0.12, 0.03], [0.02, 0.05]], 10), 0x3a3a34, at(sx + q, 0, 1.35)); b.add('brass', prism(0.02, 0.85, 6), 0xd8a848, at(sx + q, 0.45, 1.35)); b.add('brass', gem(0.04, 8, 0.04), 0xe8c060, at(sx + q, 0.9, 1.35)); } b.add('leather', tube([[sx, 0.84, 1.35], [sx + 0.57, 0.62, 1.35], [sx + 1.15, 0.84, 1.35]], 0.022, 10, 6), 0xa83a3a); }
}
/** the one wild room shows whichever of its animals was met */
const liveKey = (c: CreatureCell) => (c.species === 'wild' ? Object.keys(file().seen).find((q) => q.startsWith('wild_')) ?? 'wild_halls_0' : c.species);
/** what grows out of the floor stands in it */
const SINK: Record<string, number> = { ht_manager: -1.25 };
const memo = new Map<string, Scene>();
export function creatureScene(c: CreatureCell): Scene {
  let s = memo.get(c.id); if (s) return s; const r = roomOf(c.id), w = r ? FRAME[r.i].w : 5, h = r ? r.y1 - r.y0 : 3;
  const vh = Math.min(h + 0.05, 5.2); s = { view: { w: w > 7 ? Math.min(w, h * 1.75, 9) + 0.5 : Math.min(w, 5.2), x: 0, y: vh / 2 - 1.32, h: vh }, dim: 0.85, make: (k) => make(k, c) }; if (w > 7) s.view!.x = Math.max(0, w / 2 - s.view!.w! / 2 + 0.45); memo.set(c.id, s); return s;
}
