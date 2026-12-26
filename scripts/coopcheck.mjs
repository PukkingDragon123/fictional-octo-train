// CO-OP, played by two units on a real relay (round 44): two browser pages, each a player of its own, and server/server.mjs
// between them on a port of its own.
//   A hosts a new world from the co-op switchboard → B rings, types a wrong code, then the right one, and joins → both stand in
//   the same place and see each other walk → A draws a crate, B carries its materials in and joins it, A walks up to the finished
//   crate and puts something in it, B finds it there → A leaves: B is told → A hosts its save again, with a password → B plugs
//   into the lit line, gives the wrong password, then the right one → the crate and what is in it are still there.
// The menus are the real ones; only the units' walks to a spot and the materials in B's pack are set by the script.
//   node scripts/coopcheck.mjs [baseUrl] [--shots dir] [--quick: past the menus, straight into the rooms]
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
const arg = (n) => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
const base = process.argv.find((a) => a.startsWith('http')) || 'http://127.0.0.1:5173', shots = arg('--shots'), quick = process.argv.includes('--quick');
const PORT = Number(process.env.RELAY_PORT || 8791), RELAY = `ws://127.0.0.1:${PORT}/ws`;
const CHROME = ['/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find((f) => existsSync(f));
const t0 = Date.now(), log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s]`, ...a);
if (shots) mkdirSync(shots, { recursive: true });

const relay = spawn(process.execPath, ['server/server.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const rooms = () => fetch(`http://127.0.0.1:${PORT}/rooms`).then((r) => r.json());
for (let i = 0; ; i++) { try { await rooms(); break; } catch { if (i > 40) { console.log('no relay'); process.exit(1); } await new Promise((r) => setTimeout(r, 250)); } }

const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
/** one player: its own storage, a small window, the plainest picture */
async function player(name) {
  const page = await (await browser.newContext({ viewport: shots ? { width: 1280, height: 720 } : { width: 640, height: 360 } })).newPage(); page.setDefaultTimeout(240000); page.nick = name;
  // (a page that only has to be there draws twice a second, and leaves the machine to the one that is being played: rest)
  await page.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => (window.__rest ? setTimeout(() => raf(f), 500) : raf(f)); });
  await page.addInitScript(([r]) => { if (location.protocol === 'about:') return; localStorage.setItem('noclip.server', r); if (!localStorage.getItem('noclip.gfx')) localStorage.setItem('noclip.gfx', JSON.stringify({ quality: 'low', pixelHeight: 270, renderScale: 0.5, camWork: 'off' })); }, [RELAY]);
  page.on('pageerror', (e) => console.log(`  <${name} pageerror>`, e.message, (e.stack || '').split('\n')[1] || ''));
  page.on('console', (m) => { if (m.type() === 'error' || /op failed|unknown op|replay/.test(m.text())) console.log(`  <${name} ${m.type()}>`, m.text().slice(0, 220)); });
  return page;
}
const until = (p, f, a = null, ms = 240000) => p.waitForFunction(f, a, { polling: 250, timeout: ms });
const shot = async (p, n) => { if (shots) await p.screenshot({ path: `${shots}/${n}.png` }); };
const press = (p, id) => p.evaluate((i) => document.querySelector(`.exch .fch-i[data-id=${i}]`).click(), id);
const rest = (p, on = true) => p.evaluate((v) => { window.__rest = v; }, on);
/** the hands of whoever sits at the page: what the steps below need of the game */
const hands = () => {
  const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, key: code.replace('Key', '').toLowerCase(), bubbles: true }));
  const C = window.C = {
    key, get g() { return window.__game; }, get p() { return window.__game.local; }, get z() { return C.g.getZone(C.p.zoneKey); }, get mate() { return [...C.g.players.values()].find((q) => !q.isLocal); },
    where: (q) => [q.zoneKey, +q.x.toFixed(2), +q.z.toFixed(2)], crate: () => [...C.z.objects.values()].find((o) => o.state?.built && o.inv), site: () => [...C.z.objects.values()].find((o) => o.key.startsWith('bld_frame')),
    give(l) { for (const [k, n] of l) for (let i = 0; i < n; i++) C.p.inv.add(window.__dev.newItem(k)); },
    /** a clear run of floor, `n` tiles wide, near the unit */
    clear(n) { const z = C.z, X = C.p.tileX(), Y = C.p.tileY(), ok = (x, y) => z.floor[z.idx(x, y)] && !z.objectsAt(x, y).length && z.solid[z.idx(x, y)] !== 1 && !z.wallN[z.idx(x, y)] && !z.wallW[z.idx(x, y)]; for (let r = 0; r < 14; r++) for (let y = Y - r; y <= Y + r; y++) for (let x = X - r; x <= X + r; x++) { let k = 0; while (k < n && ok(x + k, y) && ok(x + k, y + 1)) k++; if (k === n) return [x, y]; } throw new Error('no clear floor'); },
  };
};
const bad = []; let good = 0;
async function step(name, f) { try { const r = await f(); good++; log('ok  ', name, r === undefined ? '' : JSON.stringify(r)); return r; } catch (e) { bad.push(name); log('FAIL', name, '|', String(e.message || e).split('\n')[0].slice(0, 260)); for (const p of [A, B]) if (p && !p.isClosed()) { try { console.log(`   ${p.nick}:`, await p.evaluate(() => [location.search, window.__game?.role, window.__game?.local?.zoneKey, document.querySelector('.lx-note, .boot-text, .k-center-msg, .lost')?.textContent?.slice(0, 120), window.__exch?.board?.state])); await shot(p, 'fail_' + bad.length + '_' + p.nick); } catch { /* gone */ } } throw e; } }

const A = await player('A'), B = await player('B');
/** the co-op switchboard from the main menu */
async function board(p) {
  await p.goto(base + '/?notour&labintro=0'); await until(p, () => window.__title?.mode === 'menu' && window.__hall?.glass.live.some((l) => l.w.key === 'coop'));
  // (down the words on the hall's great screen to Co-op, and Enter, as a player does)
  for (let i = 0; i < 9 && await p.evaluate(() => { const g = window.__hall.glass; return g.live[g.sel].w.key !== 'coop'; }); i++) { await p.keyboard.press('ArrowDown'); await p.waitForTimeout(300); }
  await p.keyboard.press('Enter'); await until(p, () => document.querySelector('.exch.on') && window.__exch);
}
/** a unit out of the creator as it stands: Begin */
async function unit(p) { await until(p, () => window.__intake?.phase === 'look' && !window.__intake.busy); await p.evaluate(() => { const b = document.querySelector('.cz-next'); delete window.__intake; b.click(); }); }
async function inWorld(p, role) { await until(p, (r) => window.__game?.role === r && window.__game.local && window.__game.view && !document.querySelector('.exch'), role); await p.evaluate(hands); await p.evaluate(() => window.__intro?.skip?.()); await until(p, () => window.__game.local.zoneKey === 'lobby' && !window.__game.transitioning && (!window.__intro || window.__intro.phase === 'done')); }
const code = (p) => p.evaluate(() => window.__game.net.room);
async function type(p, c) { for (const ch of c) await p.keyboard.press(/\d/.test(ch) ? 'Digit' + ch : 'Key' + ch); }
/** past the menus: the launch the switchboard would have made */
async function go(p, cfg) { await p.goto(base + '/?notour&labintro=0&blank'); await until(p, () => window.__title); await p.evaluate(async ([c, r]) => { const L = await import('/src/game/launch.ts'), R = await import('/src/entities/humanRig.ts'); L.setLaunch({ server: r, app: R.randomAppearance(Math.random), occupation: 'unemployed', traits: [], sandbox: {}, seed: 0, directives: true, name: 'X', ...c }); }, [cfg, RELAY]); }
/** both see each other: the same place, and each one's walk shows on the other's page */
const together = async () => {
  await until(A, () => C.mate); await until(B, () => C.mate); const z = [await A.evaluate(() => C.p.zoneKey), await B.evaluate(() => C.p.zoneKey)]; if (z[0] !== z[1]) throw new Error('two places: ' + z); const out = {};
  for (const [p, q] of [[A, B], [B, A]]) {
    const at = await p.evaluate(() => { const [x, y] = C.clear(4); C.g.placePlayer(C.p, C.p.zoneKey, x, y, 0); return [C.p.x, C.p.z]; });
    await until(q, ([x, y]) => Math.hypot(C.mate.x - x, C.mate.z - y) < 0.5, at, 60000); await p.evaluate(() => C.key('keydown', 'KeyD')); await until(p, ([x, y]) => Math.hypot(C.p.x - x, C.p.z - y) > 1, at, 60000); await p.evaluate(() => C.key('keyup', 'KeyD')); await p.waitForTimeout(1500);
    const me = await p.evaluate(() => C.where(C.p)); await until(q, ([, x, y]) => Math.hypot(C.mate.x - x, C.mate.z - y) < 0.25, me, 60000); out[p.nick] = [at.map((n) => +n.toFixed(1)), me.slice(1)];
  }
  return out;
};

try {
  let room = '';
  await step('A hosts a new world', async () => { if (quick) await go(A, { mode: 'host', roomName: 'Night shift', public: true, pass: '', name: 'Ada' }); else { await board(A); await shot(A, 'a1_board'); await press(A, 'host'); await unit(A); } await inWorld(A, 'host'); room = await code(A); return [room, await rooms()]; });
  await rest(A);
  if (!quick) {
    await step('B rings the relay: the room is a lit line', async () => { await board(B); await until(B, () => window.__exch.board.lines.length > 0); return B.evaluate(() => window.__exch.board.lines.map((l) => [l.name, l.room, l.players])); });
    await step('a wrong code is refused at the board', async () => { await type(B, room === 'QQQQQ' ? 'WWWWW' : 'QQQQQ'); await until(B, () => /^(QQQQQ|WWWWW)$/.test(window.__exch.board.codeNow)); await press(B, 'join'); await until(B, () => window.__exch.board.refused, null, 20000); await shot(B, 'b1_wrong'); return B.evaluate(() => window.__exch.board.refused); });
  }
  await step('B joins by the code', async () => { if (quick) await go(B, { mode: 'join', room, pass: '', name: 'Bo' }); else { await type(B, room); await until(B, (r) => window.__exch.board.codeNow === r, room); await press(B, 'join'); await unit(B); } await inWorld(B, 'client'); return [await B.evaluate(() => C.where(C.p)), await A.evaluate(() => C.mate && C.where(C.mate))]; });
  await rest(A, false); await step('they see each other walk', together); await shot(A, 'a2_together'); await shot(B, 'b2_together');
  await step('A draws a crate, B sees the drawing', async () => {
    const at = await A.evaluate(() => { const [x, y] = C.clear(4), b = C.g.build; C.g.creatures.creatures.clear(); C.g.placePlayer(C.p, C.p.zoneKey, x, y, 0); C.p.knownRecipes?.add('bp:crate'); if (!b.active) b.toggle(true); b.select('crate'); if (!b.place(C.p, b.current(), { x: x + 1, y, side: 0, rot: 0, ok: true, why: '' })) throw new Error('not placed'); return [x + 1, y]; });
    await until(B, ([x, y]) => { const o = C.site(); return o && o.x === x && o.y === y; }, at, 30000); await shot(A, 'a3_site'); return at;
  });
  await step('B carries the materials in: both pages count them', async () => {
    await B.evaluate(async () => { const o = C.site(), pc = (await import('/src/build/pieces.ts')).piece('crate'); C.g.placePlayer(C.p, C.p.zoneKey, o.x + 1, o.y, 0); C.give([['hammer', 1], ...pc.cost]); C.cost = pc.cost; C.key('keydown', 'KeyE'); });
    await until(B, () => C.site()?.state.m?.some((n) => n > 0), null, 60000); await shot(B, 'b3_carry'); await until(B, () => !C.site() || C.cost.every((c, i) => C.site().state.m[i] >= c[1]), null, 90000); return [await A.evaluate(() => C.site()?.state.m ?? 'built'), await B.evaluate(() => C.site()?.state.m ?? 'built')];
  });
  await step('B joins it: the crate stands on both pages', async () => {
    await B.evaluate(() => { C.key('keyup', 'KeyE'); const o = C.site(); if (!o) return; let was = null; const t = setInterval(() => { if (!C.site()) { clearInterval(t); return; } const a = C.p.actions.current; if (!a?.ck) { C.g.build.tend(C.p, C.site()); return; } const r = a.ck.ready?.(); if (r === 'hit' && was !== a.ck) { was = a.ck; C.key('keydown', 'KeyE'); C.key('keyup', 'KeyE'); } else if (r === 'hold') C.key('keydown', 'KeyE'); else C.key('keyup', 'KeyE'); }, 60); });
    await until(B, () => C.crate(), null, 120000); await until(A, () => C.crate(), null, 20000); await shot(A, 'a4_crate'); await shot(B, 'b4_crate'); const o = await Promise.all([A, B].map((p) => p.evaluate(() => { const o = C.crate(); C.crateAt = [o.x, o.y]; return [o.uid, o.key, o.x, o.y, o.inv.uid]; }))); if (o[0].join() !== o[1].join()) throw new Error('not the same crate: ' + JSON.stringify(o)); return o[0];
  });
  await step('A puts a thing in, B finds it and takes it out', async () => {
    const uid = await A.evaluate(async () => { const { op } = await import('/src/game/ops.ts'), F = await import('/src/items/factory.ts'), it = window.__dev.newItem('canned_beans'); op('put', { z: C.p.zoneKey, ref: 'obj:' + C.crate().uid, item: F.serializeItem(it) }); return it.uid; });
    await until(B, (u) => C.crate().inv.items.some((i) => i.uid === u), uid, 20000); await B.evaluate(async (u) => { const { op } = await import('/src/game/ops.ts'); op('bldStoreTake', { z: C.p.zoneKey, ref: 'obj:' + C.crate().uid, uid: u, uses: null }); }, uid); await until(A, (u) => !C.crate().inv.items.some((i) => i.uid === u), uid, 20000);
  });
  await step('A goes on to a level B has never been to and drops a thing there; B follows and finds it', async () => {
    const [zone, uid] = await A.evaluate(async () => { const { op } = await import('/src/game/ops.ts'), F = await import('/src/items/factory.ts'), it = window.__dev.newItem('rope'), z = C.g.getZone('office'), [x, y] = C.g.nearestWalkable(z, ...(z.meta.spawn ?? [10, 10])); C.g.build.toggle(false); C.g.placePlayer(C.p, 'office', x, y, 0); op('dropFloor', { z: 'office', item: F.serializeItem(it), x: x + 0.5, zz: y + 0.5 }); return ['office', it.uid]; });
    await until(B, (z) => C.mate.zoneKey === z, zone, 30000); await B.evaluate(() => { C.g.placePlayer(C.p, C.mate.zoneKey, C.mate.tileX(), C.mate.tileY(), 0); }); await until(B, (z) => C.p.zoneKey === z && C.g.view.zone.key === z, zone);
    const there = await B.evaluate(async (u) => { const W = await import('/src/items/worldItems.ts'); return [...W.floorItems(C.z).values()].some((w) => w.item.uid === u); }, uid); if (!there) throw new Error('what A dropped is not there'); await together(); await shot(B, 'b5_level'); await Promise.all([A, B].map((p) => p.evaluate(() => { const [x, y] = [C.crateAt[0], C.crateAt[1]]; C.g.placePlayer(C.p, 'lobby', x, y + 1, 0); }))); return zone;
  });
  await step('A leaves: B is told', async () => { await A.evaluate(async () => { const { op } = await import('/src/game/ops.ts'), F = await import('/src/items/factory.ts'); op('put', { z: C.p.zoneKey, ref: 'obj:' + C.crate().uid, item: F.serializeItem(window.__dev.newItem('rope')) }); const S = await import('/src/game/save.ts'); if (!await S.saveGame()) throw new Error('not saved'); }); await A.goto('about:blank'); await until(B, () => document.querySelector('.lost, .k-center-msg'), null, 30000); await B.waitForTimeout(2500); await shot(B, 'b5_lost'); await B.goto('about:blank'); return rooms(); });
  let id = '';
  await step('A hosts the save again, with a password', async () => { await board(A); id = await A.evaluate(() => window.__title.saves[0].id); await A.evaluate(() => { const i = document.querySelector('.exch-in[aria-label=Password]'); i.value = 'umbra'; i.dispatchEvent(new Event('input')); }); await press(A, 'saved'); await inWorld(A, 'host'); room = await code(A); const c = await A.evaluate(() => C.crate()?.inv.items.map((i) => i.key)); if (c?.join() !== 'rope') throw new Error('the crate is not as it was left: ' + c); return [id, room, await rooms()]; });
  await rest(A); await step('B plugs into the lit, locked line; the wrong password is refused', async () => { await board(B); await until(B, () => window.__exch.board.lines.some((l) => l.locked)); await shot(B, 'b6_lines'); await B.evaluate(() => window.__exch.board.pick(window.__exch.board.lines.findIndex((l) => l.locked))); await until(B, (r) => window.__exch.board.codeNow === r, room); const say = (w) => B.evaluate((v) => { const i = document.querySelector('.exch-in[aria-label=Password]'); i.value = v; i.dispatchEvent(new Event('input')); }, w); await say('penumbra'); await press(B, 'join'); await until(B, () => window.__exch.board.refused, null, 20000); const no = await B.evaluate(() => window.__exch.board.refused); await say('umbra'); await press(B, 'join'); await unit(B); await inWorld(B, 'client'); return no; });
  await step('the save as B finds it: the crate, and what was left in it', async () => { await until(B, () => C.crate(), null, 20000); const c = await B.evaluate(() => C.crate().inv.items.map((i) => i.key)); if (c.join() !== 'rope') throw new Error('in the crate: ' + c); return c; });
  await rest(A, false); await step('they see each other again', together); await shot(A, 'a7_again'); await shot(B, 'b7_again');
  await step('B leaves: A is told, and B is gone from the world', async () => { await B.goto('about:blank'); await until(A, () => !C.mate, null, 30000); return rooms(); });
} catch { /* the step has said what failed; the rest hangs on it */ }
finally { await browser.close().catch(() => undefined); relay.kill(); log(bad.length ? `coop: ${good} ok, FAILED at "${bad[0]}"` : `coop ok (${good} steps)`); process.exit(bad.length ? 1 : 0); }
