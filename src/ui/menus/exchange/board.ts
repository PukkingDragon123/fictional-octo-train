// THE FIELD EXCHANGE (round 44): co-op as a portable switchboard on the bench, modelled in tools/blender/ui/exchange.py.
// Every open line is a lit jack with its head count on the strip under it; a press sends the plug there and rolls the five
// letter wheels to that line's code. The code can be set by hand as well: roll a wheel, or type. The room's name and its
// password are typed onto paper strips in their holders, the relay's address onto the one behind the service hatch, the
// crank rings the relay for its open lines, and the telephone comes off its hook when a line is joined.
import * as THREE from 'three';
import { MenuStage, type StageRoom } from '../monitor/stage';
import { uiModel, uiLit, type UiModel } from '../../kit/uiModel';
import { Spring, damp, motion, snd } from '../../kit/feel';
import { Page } from '../../kit/px';
import { iconCv } from '../../kit/icons';
import { shopWall } from '../bench/shop';
import type { Line } from '../../../net/lobby';

const K = 0.001, FOV = 30, CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', NCH = CH.length + 1, R = 24.2, ARC = Math.PI * 0.86, LET = 26;
const JX = [6, 46, 86, 126, 166], JY = [62, 8], WX = [-176, -149, -122, -95, -68], WY = 62, REST = new THREE.Vector3(-52, -80, 14), LAMP = [-96, -80];
export type Field = 'room' | 'pass' | 'server';
export type Part = { k: 'jack'; i: number } | { k: 'wheel'; i: number } | { k: Field } | { k: 'crank' } | { k: 'hatch' } | { k: 'phone' } | null;
/** where each strip is: middle and size (mm) */
export const STRIP: Record<Field | 'code', [number, number, number, number]> = { code: [-122, 62, 140, 42], room: [-122, 4, 146, 19], pass: [-122, -34, 146, 19], server: [86, -74, 168, 22] };
const ICON: Record<Field, string> = { room: 'door', pass: 'key', server: 'plug' }, HINT: Record<Field, string> = { room: 'Name', pass: 'Password', server: 'Relay' };
const texOf = (cv: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; return t; };

export class ExchangeBoard implements StageRoom {
  readonly id = 'exchange'; readonly scene = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.05, 8); readonly hots = []; readonly grade = { exposure: 1.0, vig: 0.4, contrast: 1.15, haze: 0, scatter: 0.12, lift: [0.98, 1, 1.02] as [number, number, number], gain: [1.04, 1, 0.94] as [number, number, number], ao: 0.6, aoRad: 0.02, bounce: 0.18 };
  readonly ready: Promise<void>; lines: Line[] = []; sel = -1; text: Record<Field, string> = { room: '', pass: '', server: '' }; focus: Field | 'code' | null = null; open = false;
  /** the relay: not asked yet, being rung, there, or silent */
  state: 'idle' | 'ring' | 'on' | 'dead' = 'idle';
  private code = [0, 0, 0, 0, 0]; private wheels: { s: Spring; band: THREE.Texture }[] = []; private rims: THREE.Group[] = []; private jacks: { lamp: THREE.MeshStandardMaterial; halo: THREE.MeshBasicMaterial; pg: Page; tex: THREE.Texture }[] = []; private strips = {} as Record<Field, { pg: Page; tex: THREE.Texture; key: string }>;
  private hatch = new THREE.Group(); private hatchS = new Spring(0, 150, 0.6); private crank = new THREE.Group(); private crankV = 0; private phone = new THREE.Group(); private phoneS = new Spring(0, 140, 0.5); private phoneW = new Spring(0, 90, 0.16); private lifted = false; private plug = new THREE.Group(); private plugP = REST.clone(); private plugT = 1; private from = REST.clone(); private cord!: THREE.Mesh; private cordKey = ''; private lamp!: THREE.MeshStandardMaterial; private lampL = new THREE.PointLight(0xff4020, 0, 0.12, 2);
  private t = 0; private px = 0; private py = 0; private lx = 0; private ly = 0; private up = new Spring(0, 120, 0.8); private asp = 16 / 9; private hot: Part = null; private jolt = new Spring(0, 300, 0.2);
  constructor(private stage: MenuStage) { this.ready = Promise.all([uiModel('exchange'), document.fonts?.load('32px Alagard') ?? null]).then(([m]) => { if (stage.renderer) uiLit(m, stage.renderer); this.build(m); }); }
  private build(m: UiModel) {
    const sc = this.scene, at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, p: THREE.Object3D = sc) => { o.position.set(x * K, y * K, z * K); p.add(o); return o; }; shopWall(sc); at(m.part('case'), 0, -24, 0); const B = new THREE.Group(); at(B, 0, -24, 0);
    // the wheels: a lettered band a wheel, a brass rim between
    const H = 48, fp = new Page(44, NCH * H); fp.clear('#e9dfbe'); for (let i = 0; i < NCH; i++) { const y = i * H; fp.box(0, y, 44, 1, '#c0b083'); fp.box(0, y, 2, H, '#fff9e2'); fp.box(42, y, 2, H, '#b3a273'); if (i) fp.text(CH[i - 1], 22, y + 3, '#1d150a', { size: 32, align: 'c' }); else fp.box(15, y + 23, 14, 3, '#a4966c'); for (let n = 0; n < 7; n++) fp.dot(3 + ((i * 37 + n * 13) % 38), y + ((i * 19 + n * 29) % H), '#cfc296'); }
    const N = 14, pos: number[] = [], uv: number[] = [], nor: number[] = [], ix: number[] = []; for (let j = 0; j <= N; j++) { const a = (j / N - 0.5) * ARC; for (const x of [-11.6, 11.6]) { pos.push(x * K, Math.sin(a) * R * K, Math.cos(a) * R * K); nor.push(0, Math.sin(a), Math.cos(a)); uv.push(x < 0 ? 0 : 1, j / N); } if (j) { const q = j * 2; ix.push(q - 2, q - 1, q, q, q - 1, q + 1); } } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix);
    for (const x of WX) { const band = texOf(fp.cv); band.wrapT = THREE.RepeatWrapping; band.repeat.y = (ARC * R) / LET / NCH; at(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: band, roughness: 0.55 })), x, WY, -23, B); this.wheels.push({ s: new Spring(0, 130, 0.66), band }); } for (let i = 0; i < 6; i++) { const g = new THREE.Group(); g.add(m.part('rim')); at(g, WX[0] - 13.5 + i * 27, WY, -23, B); this.rims.push(g); }
    // the lines
    const glow = this.dot(); JY.forEach((y) => JX.forEach((x) => { const lamp = new THREE.MeshStandardMaterial({ color: 0x24301f, emissive: 0x46ff7a, emissiveIntensity: 0, roughness: 0.25 }); at(new THREE.Mesh(new THREE.SphereGeometry(3.6 * K, 10, 6, 0, 7, 0, 1.6), lamp), x, y + 19, 2.4, B).rotation.x = Math.PI / 2; const halo = new THREE.MeshBasicMaterial({ map: glow, color: 0x54ff8a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }); at(new THREE.Mesh(new THREE.PlaneGeometry(34 * K, 34 * K), halo), x, y + 19, 6, B); const pg = new Page(66, 20), tex = texOf(pg.cv); at(new THREE.Mesh(new THREE.PlaneGeometry(33 * K, 10 * K), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 })), x, y - 17.8, 2.7, B); this.jacks.push({ lamp, halo, pg, tex }); }));
    // the strips
    for (const f of ['room', 'pass', 'server'] as Field[]) { const [x, y, w, h] = STRIP[f], pg = new Page(Math.round(w * 2), Math.round(h * 2)), tex = texOf(pg.cv); at(new THREE.Mesh(new THREE.PlaneGeometry(w * K, h * K), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92 })), x, y, f === 'server' ? -11.2 : 1.1, B); this.strips[f] = { pg, tex, key: '' }; }
    this.hatch.add(m.part('hatch')); at(this.hatch, 86, -89, 0.6, B); const cr = new THREE.Group(); cr.rotation.y = Math.PI / 2; at(cr, 227, -20, -42, B); this.crank.add(m.part('crank')); this.crank.scale.setScalar(0.8); cr.add(this.crank); this.crank.rotation.z = -0.5;
    this.phone.add(m.part('phone')); at(this.phone, -240, 44, -22, B); this.plug.add(m.part('plug')); B.add(this.plug); this.cord = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ map: this.weave(), roughness: 0.85 })); B.add(this.cord);
    this.lamp = new THREE.MeshStandardMaterial({ color: 0x3a1a10, emissive: 0xff4a20, emissiveIntensity: 0, roughness: 0.2 }); at(new THREE.Mesh(new THREE.SphereGeometry(8.2 * K, 14, 8, 0, 7, 0, 1.6), this.lamp), LAMP[0], LAMP[1], 0, B).rotation.x = Math.PI / 2; at(this.lampL, LAMP[0], LAMP[1], 26, B);
    // the coil from the telephone into the case
    const c: THREE.Vector3[] = []; for (let i = 0; i <= 120; i++) { const u = i / 120, a = u * 40 * Math.PI, e = Math.sin(u * Math.PI); c.push(new THREE.Vector3((-240 + 30 * u + Math.cos(a) * 4 * e - e * 16) * K, (-20 - u * 58 - e * 34 + Math.sin(a) * 4 * e) * K, (-26 - u * 16 + Math.sin(a) * 2) * K)); } const coil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 260, 1.5 * K, 5), new THREE.MeshStandardMaterial({ color: 0x24251f, roughness: 0.6 })); B.add(coil);
    const amb = new THREE.HemisphereLight(0xf4f2ff, 0x5a4c3c, 0.85), key = new THREE.SpotLight(0xffecd0, 2.5, 0, 0.72, 0.7, 0), rim = new THREE.DirectionalLight(0x9fc0ff, 0.45), fill = new THREE.DirectionalLight(0xffe6c4, 0.32); key.position.set(-0.42, 0.78, 0.72); key.target.position.set(0.02, -0.06, 0.04); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.0006; key.shadow.camera.near = 0.2; key.shadow.camera.far = 2.4; rim.position.set(0.8, 0.3, 0.5); fill.position.set(0.1, 0.1, 1); sc.add(amb, key, key.target, rim, fill);
    sc.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh) { q.castShadow = !(q.material as THREE.Material).transparent; q.receiveShadow = true; } }); this.paint(); this.up.to = 1;
  }
  private dot() { const N = 20, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d')!; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = Math.max(0, 1 - Math.hypot(i - 9.5, j - 9.5) / 10) ** 1.6; x.fillStyle = `rgba(255,255,255,${Math.floor(v * 7) / 7})`; x.fillRect(i, j, 1, 1); } const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; return t; }
  private weave() { const p = new Page(8, 8); p.clear('#7a2a1c'); for (let i = 0; i < 8; i++) { p.dot(i, i, '#b8503a'); p.dot((i + 1) % 8, i, '#b8503a'); p.dot((i + 4) % 8, i, '#4a160e'); p.dot((i + 5) % 8, i, '#d8b060'); } const t = texOf(p.cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(26, 2); return t; }
  // ---------------------------------------------------------------- the code
  get codeNow() { return this.code.map((c) => (c ? CH[c - 1] : '')).join(''); }
  setCode(s: string) { const c = [...s.toUpperCase()].map((x) => CH.indexOf(x) + 1).filter((x) => x > 0); this.wheels.forEach((w, i) => { const v = c[i] ?? 0; if (v === this.code[i]) return; this.code[i] = v; this.roll(i, v); }); this.jolt.kick(0.6); this.match(); }
  /** a wheel goes the short way round */
  private roll(i: number, v: number) { const s = this.wheels[i]?.s; if (!s) return; const d = ((((v - s.to) % NCH) + NCH * 1.5) % NCH) - NCH / 2; s.to += d; snd('notch', 0.8); }
  spin(i: number, d: number) { this.code[i] = (this.code[i] + d + NCH) % NCH; this.roll(i, this.code[i]); this.match(); }
  private match() { const c = this.codeNow, i = c ? this.lines.findIndex((l) => l.room === c) : -1; if (i !== this.sel) this.go(i); }
  get line(): Line | null { return this.lines[this.sel] ?? null; }
  /** the plug to a line, or back to its rest */
  private go(i: number) { this.sel = i; this.from.copy(this.plugP); this.plugT = 0; snd(i < 0 ? 'back' : 'switch'); this.paint(); }
  pick(i: number) { const l = this.lines[i]; if (!l) { snd('no', 0.6); return; } this.setCode(l.room); }
  setLines(l: Line[], ok: boolean, quiet = false) { const was = this.line?.room; this.lines = l.slice(0, 10); this.state = ok || l.length ? 'on' : 'dead'; if (!quiet) { snd(this.state === 'on' ? 'ok' : 'no'); this.jolt.kick(1); } const i = was ? this.lines.findIndex((q) => q.room === was) : -1; if (i >= 0) this.sel = i; else { if (was) this.go(-1); this.match(); } this.paint(); }
  ring() { this.state = 'ring'; this.crankV = Math.max(this.crankV, 13); snd('turn', 1.4); this.paint(); }
  setOpen(v: boolean) { if (v === this.open) return; this.open = v; this.hatchS.to = v ? 1 : 0; snd(v ? 'click' : 'pin'); }
  shakePhone() { this.phoneW.kick(9); snd('click'); }
  /** the code is not all there: its wheels jump */
  nudge() { this.wheels.forEach((w, i) => { if (!this.code[i]) w.s.kick(6 + i); }); this.jolt.kick(1.4); }
  /** off the hook: the call is out, the lamp blinks until it is answered */
  lift() { this.lifted = true; this.refused = ''; this.phoneS.to = 1; snd('click', 1.2); }
  /** why the last call was turned away, and for how long the board still shows it */
  refused: '' | 'room' | 'pass' | 'full' | 'relay' = ''; private redT = 0;
  /** nobody there: the receiver drops, the lamp burns red, and the part that was wrong jumps (its wheels, or the password's strip in red) */
  refuse(no: 'room' | 'pass' | 'full' | 'relay') { this.lifted = false; this.phoneS.to = 0; this.refused = no; this.redT = 2.2; if (no === 'room') this.wheels.forEach((w, i) => w.s.kick(i % 2 ? 7 : -7)); if (no === 'relay') this.state = 'dead'; this.jolt.kick(1.6); this.paint(); }
  // ---------------------------------------------------------------- its paper
  paint() {
    this.jacks.forEach((j, i) => { const l = this.lines[i], p = j.pg, on = !!l && i === this.sel; p.clear(l ? (on ? '#ffe9a0' : '#ece2c4') : '#b9ae8c'); p.box(0, 0, 66, 1, l ? '#fffbe8' : '#cabf9c'); p.box(0, 19, 66, 1, '#7a6c4a'); if (l) { const w = p.text(`${l.players}/${l.max}`, l.locked ? 26 : 33, 0, '#2a1c10', { align: 'c' }); void w; if (l.locked) p.img(iconCv('key', 20), 46, 0); } else p.box(24, 9, 18, 2, '#998e6c'); j.tex.needsUpdate = true; });
    for (const f of ['room', 'pass', 'server'] as Field[]) this.strip(f, true);
  }
  private strip(f: Field, force = false) {
    const S = this.strips[f]; if (!S) return; const on = this.focus === f, v = f === 'pass' ? '*'.repeat(this.text.pass.length) : this.text[f], blink = on && this.t % 1 < 0.55, key = v + on + blink; if (key === S.key && !force) return; S.key = key; const p = S.pg, h = p.h, x0 = 40; p.clear(on ? '#fff6d8' : '#e9dfbf'); p.box(0, 0, p.w, 2, '#fffdf0'); p.box(0, h - 2, p.w, 2, '#9c8d64'); for (let i = 0; i < 40; i++) p.dot((i * 71) % p.w, 3 + ((i * 37) % (h - 6)), '#d6c99f'); p.img(iconCv(ICON[f], 32), 3, Math.round(h / 2 - 16)); p.box(x0 - 4, 5, 1, h - 10, '#c4b68a');
    const big = f === 'server' ? 16 : 32, y = Math.round(h / 2 - big * 0.62), c = p.c; c.save(); c.beginPath(); c.rect(x0, 0, p.w - x0 - 4, h); c.clip(); let w = 0; if (v || on) { const probe = p.para(v, 0, 0, 1e6, null, { size: big })[0]; w = this.wide(probe, big); const x = x0 + Math.min(0, p.w - x0 - 10 - w); p.text(v, x, y, f === 'pass' && this.redT > 0 && this.refused === 'pass' ? '#c02a14' : '#1c140a', { size: big }); if (blink) p.box(x + w + 2, 6, 2, h - 12, '#b0301c'); } else p.text(HINT[f], x0 + 2, Math.round(h / 2 - 10), '#a4966c'); c.restore(); S.tex.needsUpdate = true;
  }
  private mc = document.createElement('canvas').getContext('2d')!;
  private wide(s: string, size: number) { this.mc.font = `${size}px Alagard`; return Math.ceil(this.mc.measureText(s).width); }
  // ---------------------------------------------------------------- touching it
  private at(x: number, y: number): [number, number] | null { const r = this.stage.rayAt(x, y); if (!r) return null; const t = (3 * K - r.origin.z) / r.direction.z; return [(r.origin.x + r.direction.x * t) / K, (r.origin.y + r.direction.y * t) / K + 24]; }
  part(cx: number, cy: number): Part {
    const p = this.at(cx, cy); if (!p) return null; const [x, y] = p, inn = (r: readonly number[]) => Math.abs(x - r[0]) < r[2] / 2 + 3 && Math.abs(y - r[1]) < r[3] / 2 + 3;
    for (let i = 0; i < 10; i++) if (Math.abs(x - JX[i % 5]) < 19 && y > JY[+(i > 4)] - 26 && y < JY[+(i > 4)] + 27) return { k: 'jack', i };
    const w = WX.findIndex((q) => Math.abs(x - q) < 13.5); if (w >= 0 && Math.abs(y - WY) < 24) return { k: 'wheel', i: w }; if (inn(STRIP.room)) return { k: 'room' }; if (inn(STRIP.pass)) return { k: 'pass' };
    if (inn(STRIP.server)) return this.open && x < 158 ? { k: 'server' } : { k: 'hatch' }; if (x > 204 && x < 290 && y > -80 && y < 50) return { k: 'crank' }; if (x < -208 && x > -290 && y > -50 && y < 130) return { k: 'phone' }; return null;
  }
  move(cx: number, cy: number): Part { this.px = cx / innerWidth - 0.5; this.py = cy / innerHeight - 0.5; const h = this.part(cx, cy), a = JSON.stringify(h); if (a !== JSON.stringify(this.hot)) { this.hot = h; if (h && (h.k !== 'jack' || this.lines[h.i])) snd('hover'); if (h?.k === 'phone') this.phoneW.kick(2); } return h; }
  leave() { this.hot = null; }
  /** where a strip is on the screen (client px) */
  rect(f: Field | 'code'): { x: number; y: number; w: number; h: number } | null { const [x, y, w, h] = STRIP[f], v = new THREE.Vector3(), a = this.stage.project(v.set((x - w / 2) * K, (y + h / 2 - 24) * K, 0)), b = this.stage.project(v.set((x + w / 2) * K, (y - h / 2 - 24) * K, 0)); return a && b ? { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y } : null; }
  frame(a: number) { this.asp = a; }
  update(dt: number) {
    if (!this.lamp) return; this.t += dt; const t = this.t, mo = motion(), u = this.up.step(dt); this.lx = damp(this.lx, this.px, 4, dt); this.ly = damp(this.ly, this.py, 4, dt); const half = Math.tan((FOV * Math.PI) / 360), wide = this.asp > 1.2, d = Math.max(384 / 2, (wide ? 700 : 570) / 2 / this.asp) / half, OX = wide ? 58 : -20; this.cam.aspect = this.asp; this.cam.position.set((OX + this.lx * 70 * mo) * K, (-6 - this.ly * 44 * mo + (1 - u) * 34) * K, (d + (1 - u) * 90) * K); this.cam.lookAt(OX * K, (wide ? -22 : -52) * K, 0); this.cam.updateProjectionMatrix();
    this.wheels.forEach((w, i) => { const v = w.s.step(dt); w.band.offset.y = 1 - (v + 0.5) / NCH - w.band.repeat.y / 2; this.rims[i].rotation.x = -v * (LET / R); }); this.rims[5].rotation.x = this.rims[4].rotation.x;
    const J = this.jolt.step(dt) * 0.02; this.jacks.forEach((j, i) => { const l = this.lines[i], on = i === this.sel, hot = this.hot?.k === 'jack' && this.hot.i === i, ring = this.state === 'ring' ? Math.max(0, Math.sin(t * 9 - i * 0.7)) * 0.9 : 0, v = l ? (on ? 2.1 + 0.4 * Math.sin(t * 6) * mo : hot ? 1.9 : 1.15) : ring; j.lamp.emissive.set(l?.locked ? 0xffa030 : 0x46ff7a); j.halo.color.set(l?.locked ? 0xffa030 : 0x54ff8a); j.lamp.emissiveIntensity = damp(j.lamp.emissiveIntensity, v, 14, dt); j.halo.opacity = j.lamp.emissiveIntensity * 0.28; });
    if (this.redT > 0 && (this.redT -= dt) <= 0) this.strip('pass', true); const L = this.redT > 0 ? 0xff3018 : this.lifted ? 0xffb030 : this.state === 'on' ? 0x50ff80 : this.state === 'ring' ? 0xffb030 : 0xff4a20, k = this.redT > 0 ? (Math.sin(t * 22) > -0.4 ? 2.2 : 0.3) : this.state === 'idle' && !this.lifted ? 0.25 : this.state === 'ring' || this.lifted ? 0.6 + 1.6 * (Math.sin(t * 14) > 0 ? 1 : 0) : 1.7; this.lamp.emissive.set(L); this.lampL.color.set(L); this.lamp.emissiveIntensity = damp(this.lamp.emissiveIntensity, k, 18, dt); this.lampL.intensity = this.lamp.emissiveIntensity * 0.005;
    this.hatch.rotation.x = this.hatchS.step(dt) * 2.3 + (this.hot?.k === 'hatch' && !this.open ? 0.07 : 0); this.crankV = this.state === 'ring' ? Math.max(this.crankV, 9) : damp(this.crankV, 0, 2.4, dt); this.crank.rotation.z -= this.crankV * dt; if (this.hot?.k === 'crank' && this.crankV < 0.2) this.crank.rotation.z += (Math.sin(t * 7) * 0.012) * mo;
    const f = this.phoneS.step(dt), w = this.phoneW.step(dt); this.phone.position.set((-240 - f * 16) * K, (44 + f * 62) * K, (-22 + f * 60) * K); this.phone.rotation.set(w * 0.12 + f * 0.25, f * 0.7, w * 0.1 + f * 0.42 + (this.lifted ? Math.sin(t * 30) * 0.02 * mo : 0)); if (this.state === 'ring' && Math.sin(t * 5) > 0.2) this.phoneW.kick(Math.sin(t * 60) * 0.7);
    // the plug: up, over and home
    this.plugT = Math.min(1, this.plugT + dt / 0.34); const e = this.plugT * this.plugT * (3 - 2 * this.plugT), to = this.v.set(this.sel < 0 ? REST.x : JX[this.sel % 5], this.sel < 0 ? REST.y : JY[+(this.sel > 4)], 14); this.plugP.lerpVectors(this.from, to, e); const lift = Math.sin(e * Math.PI) * 46; this.plug.position.set(this.plugP.x * K, this.plugP.y * K, (this.plugP.z - 8 + lift) * K); this.plug.rotation.set(Math.sin(e * Math.PI) * 0.5 + J, J, 0);
    const o = Math.max(0, Math.min(1, this.hatchS.v)), key = `${o.toFixed(2)}${this.plug.position.x.toFixed(4)}${this.plug.position.y.toFixed(4)}${this.plug.position.z.toFixed(4)}`; if (key !== this.cordKey) { this.cordKey = key; const a = this.plug.localToWorld(this.v2.set(0, 0, 37 * K)); this.plug.parent!.worldToLocal(a); const b = new THREE.Vector3(-24 * K, -121 * K, 12 * K), c = new THREE.CatmullRomCurve3([a, new THREE.Vector3(a.x, a.y - 8 * K, a.z + 16 * K), new THREE.Vector3(Math.min(a.x, -14 * K) * 0.5 + (a.x * 0.6 + b.x * 0.4) * 0.5 * (1 - o) + -14 * K * 0.5 * o, Math.max(-126 * K, a.y * 0.4 + b.y * 0.6 - 24 * K) * (1 - o) + -44 * K * o, 54 * K), b]); this.cord.geometry.dispose(); this.cord.geometry = new THREE.TubeGeometry(c, 34, 2.6 * K, 7); }
    if (this.focus && this.focus !== 'code') this.strip(this.focus); else if (this.focus === null) for (const q of ['room', 'pass', 'server'] as Field[]) this.strip(q);
  }
  private v = new THREE.Vector3(); private v2 = new THREE.Vector3();
  dispose() { for (const w of this.wheels) w.band.dispose(); for (const j of this.jacks) j.tex.dispose(); for (const s of Object.values(this.strips)) s.tex.dispose(); this.cord?.geometry.dispose(); }
}
