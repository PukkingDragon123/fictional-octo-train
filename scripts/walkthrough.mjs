// The core loop, played (docs/CORE_LOOP.md):
//   quick start (band fitted at intake) → smash furniture → pick up a valuable → sell it to a press ($, at once)
//   → the Archive's first quest cells count by themselves in the field → a photograph that counts (P)
//   → Dr. Calder's quest board (J, the broadcast), the first node bought
//   → the BAILIFF band (warning at the Seam, detonation, a replacement) → buy passage at the kiosk → the transport
//   arrives → board → the ending;
// on a second page, the side chain (fuses → numbers → render nodes → root key → core → bands unlatch → exit);
// on a third, death: the report's "Go back in", waking in the same world, the body on the map, taking it all back,
// an inhabitant at the body, dying again, "To the lab" and out through the airlock into the same world;
// then the hub, the skill tree (its flights, a node opened by holding, a quest claimed, an inhabitant's home) and the opening film.
// Timed actions and the transport's timeline are fast-forwarded once started.
// round 43: building and crafting on a page of their own (scripts/walkBuild.mjs).
// round 50: what each node of the skill tree does, on a page of its own (scripts/walkProgress.mjs).
//   node scripts/walkthrough.mjs [baseUrl] [--main-only | --build-only | --progress-only]
import { chromium } from 'playwright-core';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { BUILD_STEPS, buildSteps, siteSteps } from './walkBuild.mjs';
import { PROGRESS_STEPS, progressSteps } from './walkProgress.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://127.0.0.1:5173';
const mainOnly = process.argv.includes('--main-only'), progOnly = process.argv.includes('--progress-only'), buildOnly = progOnly || process.argv.includes('--build-only');
// (the browser build moves between containers: the old fixed path, else the stable /opt/pw-browsers/chromium link)
const CHROME = ['/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find((f) => existsSync(f));
const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s]`, ...a);
let failed = 0, passed = 0;
/** steps in a full run (main chain + side chain); update when a step is added */
const EXPECT = 61 + BUILD_STEPS + PROGRESS_STEPS;

/** --blind: the picture is not drawn (the rules are what is tried): half the time on a loaded machine */
const blind = process.argv.includes('--blind');
async function session(q = '') {
  const page = await (await browser.newContext({ viewport: blind ? { width: 480, height: 270 } : { width: 960, height: 540 } })).newPage();
  page.setDefaultTimeout(900000);
  page.on('pageerror', (e) => console.log('  <pageerror>', e.message, (e.stack || '').split('\n')[1] || ''));
  page.on('crash', () => { console.log('the page crashed (out of memory?)'); process.exit(2); });
  page.on('console', (m) => { if (m.type() === 'error') console.log('  <error>', m.text().slice(0, 200)); });
  // (?unlockall: every room of the facility is open, src/game/labUnlocks.ts)
  await page.goto(base + '/?quick&unlockall' + q);
  await page.waitForFunction(() => window.__game?.local && window.__game.view, null, { polling: 1000 });
  if (blind) await page.evaluate(() => { window.__game.pr.render = () => {}; });
  await page.evaluate(async () => {
    const ev = await import('/src/core/events.ts');
    const wi = await import('/src/items/worldItems.ts');
    const T = window.T = {
      ev, wi,
      get g() { return window.__game; }, get p() { return window.__game.local; }, get D() { return window.__debt; },
      sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
      /** wait for a condition; the timeout counts game time (a loaded machine runs the game slowly), with a real-time backstop */
      async until(fn, ms = 120000, what = '') {
        const t = performance.now(), g0 = T.g?.time ?? 0;
        while (!fn()) {
          const real = performance.now() - t, game = ((T.g?.time ?? 0) - g0) * 1000;
          if ((game > ms && real > ms * 0.25) || real > ms * 6) throw new Error('timeout ' + what);
          await T.sleep(200);
        }
      },
      /** throw a press machine's lever (the press agent's G.press.pull, else the hopper system's) */
      pull(o) { const P = T.g.press; return P?.pull ? P.pull(T.p, o) : T.D.hop.pull(T.p, o); },
      objs(zone, pred) { return [...T.g.getZone(zone).objects.values()].filter(pred); },
      obj(zone, pred, what) { const o = T.objs(zone, pred)[0]; if (!o) throw new Error('no object: ' + what + ' in ' + zone); return o; },
      near(o) { const g = T.g, z = g.getZone(T.p.zoneKey); const [x, y] = g.nearestWalkable(z, o.x, o.y); g.placePlayer(T.p, z.key, x, y, 0); },
      async use(o, label) {
        T.near(o); await T.sleep(300);
        const opts = T.g.missions.objectOptions(T.p, o);
        const op = opts.find((q) => q.label.startsWith(label));
        if (!op) throw new Error(`no option "${label}" on ${o.key}; has ${opts.map((q) => q.label).join(' | ')}`);
        if (op.disabled) throw new Error(`"${label}" disabled: ${op.disabled}`);
        op.action();
      },
      /** pick an option from the full world menu of an object (interact + mission + contract hooks) */
      async menu(o, label) {
        const opts = T.g.interact.objectOptions(T.p, o);
        const flat = opts.flatMap((q) => [q, ...(q.sub || [])]);
        const op = flat.find((q) => q.label.startsWith(label));
        if (!op) throw new Error(`no option "${label}" on ${o.key}; has ${opts.map((q) => q.label).join(' | ')}`);
        if (op.disabled) throw new Error(`"${label}" disabled: ${op.disabled}`);
        op.action();
      },
      portal(id) { const z = T.g.getZone(T.p.zoneKey); const pt = z.portals.find((q) => q.id === id); if (!pt) throw new Error('no portal ' + id + ' in ' + z.key); return pt; },
      async through(id, expectZone) {
        const pt = T.portal(id);
        if (pt.locked && !T.g.missions.isUnlocked(pt.locked, T.p)) throw new Error(`${id} still locked (${pt.locked})`);
        T.g.usePortal(T.p, pt);
        await T.until(() => T.p.zoneKey === expectZone && !T.g.transitioning, 90000, 'travel ' + id);
        await T.sleep(500);
        const z = T.g.getZone(expectZone), i = z.idx(T.p.tileX(), T.p.tileY());
        return { zone: T.p.zoneKey, at: [T.p.tileX(), T.p.tileY()], walkable: z.floor[i] !== 0 && z.solid[i] !== 1 };
      },
      async go(zone, x = 10, y = 10) { if (T.p.zoneKey === zone) return; T.g.travel(T.p, zone, x, y); await T.until(() => T.p.zoneKey === zone && !T.g.transitioning, 90000, 'go ' + zone); await T.sleep(500); },
      take(zone, key) {
        const z = T.g.getZone(zone);
        for (const o of z.objects.values()) { const it = o.inv?.items.find((i) => i.key === key); if (it) { o.inv.remove(it); T.p.inv.add(it); ev.bus.emit('inventoryChanged', T.p); return 'container ' + o.key; } }
        return null;
      },
      takeFloor(zone, key, data) { const z = T.g.getZone(zone); for (const [, w] of wi.floorItems(z)) if (w.item.key === key && (!data || Object.entries(data).every(([k, v]) => w.item.data?.[k] === v))) { wi.removeFloorItem(z, w.item); T.p.inv.add(w.item); T.emitInv(); return [Math.round(w.x), Math.round(w.z)]; } return null; },
      lore(id) { ev.bus.emit('loreRead', T.p, id); },
      flags() { return [...T.g.missions.flags]; },
      has(f) { return T.g.missions.flags.has(f); },
      emitInv() { ev.bus.emit('inventoryChanged', T.p); },
      /** the quest runtime (Calder's board, J) */
      get Q() { return window.__game.missions.quests; },
      /** a quest (or old directive) finished (the host evaluates twice a second of game time) */
      async done(key, ms = 120000) { await T.until(() => T.has('done:' + key), ms, 'done:' + key); },
    };
    // fast-forward any timed action once it has started (walks, the seat aboard and a building site's joints excluded)
    setInterval(() => { const a = T.p.actions.current; if (a && a.started && !/Walk|Aboard/.test(a.constructor.name) && a.name !== 'Aboard' && !a.beats) a.t = Math.max(a.t, a.effDuration); }, 100);
    // headless software GL runs a few frames a second: keep the slow game-time timers moving
    // (directive checks, the ledger's deadline check, the hopper's 1.5 s weighing)
    setInterval(() => {
      const g = T.g; if (!g) return;
      if (g.missions) g.missions.checkT = 0;
      if (g.debt) g.debt.checkT = 0;
      if (T.D?.hop) T.D.hop.hostT = 0;
      for (const pd of T.D?.hop?.pending?.values?.() || []) pd.since -= 0.5;
    }, 100);
  });
  return page;
}

/** --resume=<file>: what already passed is not played again (a page killed for memory): the progression steps one by one, the rest page by page */
const resume = process.argv.find((a) => a.startsWith('--resume='))?.slice(9), before = new Set(resume && existsSync(resume) ? readFileSync(resume, 'utf8').split('\n').filter(Boolean) : []);
const step = async (page, name, fn, arg) => {
  if (before.has(name)) { passed++; return true; }
  try { const r = await page.evaluate(fn, arg); passed++; if (resume && name.startsWith('node: ')) appendFileSync(resume, name + '\n'); log('OK  ', name, r !== undefined ? JSON.stringify(r) : ''); return true; }
  catch (e) { failed++; log('FAIL', name, e.message.split('\n')[0]); return false; }
};

let at = { id: '', passed: 0, failed: 0 };
const part = (id) => { const d = [...before].find((l) => l.startsWith(`part:${id}:`)); if (d) { passed += Number(d.split(':')[2]); log('SKIP', id); return false; } at = { id, passed, failed }; return true; };
const partDone = () => { if (resume && failed === at.failed) appendFileSync(resume, `part:${at.id}:${passed - at.passed}\n`); };

// ================================================================ main chain: the contract
if (!buildOnly && part('contract')) {
  const page = await session();
  await step(page, 'intake: band fitted, contract running', async () => {
    const T = window.T;
    await T.until(() => T.g.debt?.on, 60000, 'ledger start');
    if (T.g.band.get(T.p.id) !== 'armed') throw new Error('band not armed: ' + T.g.band.get(T.p.id));
    const worn = T.p.worn.get('wrist');
    if (worn?.key !== 'bailiff_band') throw new Error('band not worn');
    await T.until(() => T.has('start:first_haul'), 30000, 'first_haul');
    return { money: T.g.debt.surplus, kit: [...T.p.worn.values()].map((i) => i.key), hopperBeacon: (T.g.getZone('lobby').meta.signals || []).some((s) => s.id === 'hopper_lobby') };
  });
  await step(page, 'band will not come off normally', async () => {
    const T = window.T, it = T.p.worn.get('wrist');
    const { itemMenuOptions } = await import('/src/interact/itemMenu.ts');
    const labels = itemMenuOptions(T.p, it, T.p.inv, [it]).map((o) => o.label);
    if (labels.some((l) => /^(Take off|Drop)/.test(l))) throw new Error('band can be taken off: ' + labels.join(' | '));
    return labels.filter((l) => l !== '-');
  });
  await step(page, 'lobby: smash furniture next to the hopper', async () => {
    const T = window.T, z = T.g.getZone('lobby');
    const h = T.obj('lobby', (o) => o.key === 'hopper', 'hopper');
    // a sofa to wreck, a few tiles in front of the plate; the cushions are guaranteed to hide something today
    const vals = await import('/src/game/debt/values.ts');
    vals.STASH.cushions.chance = 1; vals.STASH.cushions.n = [2, 2];
    vals.STASH.cushions.items = [['wedding_ring', 1], ['cash_roll', 1], ['gold_watch', 1]];
    let spot = null;
    for (let dy = 3; dy < 9 && !spot; dy++) for (let dx = -2; dx < 3 && !spot; dx++) { const x = h.x + dx, y = h.y + dy; if ([0, 1].every((k) => z.floor[z.idx(x + k, y)] && !z.solid[z.idx(x + k, y)] && !z.objectsAt(x + k, y).length)) spot = [x, y]; }
    if (!spot) throw new Error('no space for the sofa');
    const uidv = 970000001;
    window.__dev.op('objAdd', { z: 'lobby', obj: { uid: uidv, key: 'sofa', x: spot[0], y: spot[1], rot: 0, state: {} } });
    T.g.placePlayer(T.p, 'lobby', spot[0], spot[1] + 2, -Math.PI / 2);
    await T.sleep(400);
    T.D.smash(z.objects.get(uidv));
    await T.until(() => T.has('tut:smash'), 60000, 'tut:smash');
    await T.until(() => [...T.wi.floorItems(z).values()].some((w) => ['wedding_ring', 'cash_roll', 'gold_watch'].includes(w.item.key)), 60000, 'valuables spilled');
    return { spilled: [...T.wi.floorItems(z).values()].filter((w) => Math.hypot(w.x - T.p.x, w.z - T.p.z) < 5).map((w) => w.item.key) };
  });
  await step(page, 'pick up a valuable', async () => {
    const T = window.T, z = T.g.getZone('lobby');
    // let the toss land, then pick it up through the real floor → inventory transfer
    // (a valuable that has come to rest: other spilled things may still be bouncing or getting kicked about)
    const VAL = ['wedding_ring', 'cash_roll', 'gold_watch'];
    await T.until(() => [...T.wi.floorItems(z).values()].some((w) => VAL.includes(w.item.key) && w.vy === undefined), 60000, 'landed');
    const w = [...T.wi.floorItems(z).values()].find((q) => VAL.includes(q.item.key) && q.vy === undefined);
    const { transferItem } = await import('/src/game/worldOps.ts');
    const fc = T.wi.floorContainer(z, w.x, w.z, 0.5);
    transferItem(T.p, w.item, fc, T.p.inv);
    await T.until(() => T.has('tut:valuable'), 30000, 'tut:valuable');
    return T.p.allItems().filter((i) => (window.__game.debt.valueOf(i) || 0) >= 100).map((i) => i.key);
  });
  await step(page, 'sell it to the press (press menu): dollars, at once', async () => {
    const T = window.T;
    const h = T.obj('lobby', (o) => o.key === 'hopper', 'hopper');
    const cash0 = T.g.debt.surplus;
    T.g.placePlayer(T.p, 'lobby', h.x + 1, h.y + 2, -Math.PI / 2);
    await T.sleep(300);
    await T.menu(h, 'Sell all valuables');
    await T.until(() => T.has('contract:first_deposit'), 120000, 'first deposit');
    await T.done('first_haul');
    if (!(T.g.debt.surplus > cash0)) throw new Error('the press did not pay: $' + T.g.debt.surplus);
    return { paid: T.g.debt.surplus - cash0 };
  });
  // round 40: the Archive's quest cells count by themselves in the field (src/game/archive): the sale is Haul Home's
  await step(page, 'archive: the sale finishes the first quest cell (Haul Home); nothing opens until it is claimed', async () => {
    const T = window.T, A = await import('/src/game/archive/index.ts');
    await T.until(() => A.progressOf('q_haul').done, 30000, 'Haul Home counted');
    if (A.cellState('q_haul') !== 'claimable') throw new Error('not claimable: ' + A.cellState('q_haul'));
    if (A.cellState('q_big_haul') !== 'dark') throw new Error('the room behind it is not dark');
    const near = A.CELLS.filter((c) => A.cellState(c.id) === 'reachable').map((c) => c.id);
    return { haul: A.progressOf('q_haul'), reachable: near };
  });
  await step(page, 'photograph: P raises the camera, the shutter files a print of a living inhabitant (once an encounter)', async () => {
    const T = window.T, A = await import('/src/game/archive/index.ts'), R = await import('/src/game/research.ts'), los = (await import('/src/world/collision.ts')).lineOfSight;
    const G = T.g, q = T.p, z = G.zone, F = G.camera.finder;
    // a clear line to stand something on
    let best = null;
    for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; for (let d = 2.2; d < 4.4; d += 0.4) { const x = q.x + Math.cos(a) * d, y = q.z + Math.sin(a) * d; if (!los(z, q.x, q.z, x, y) || z.objectsAt(Math.floor(x), Math.floor(y)).length) break; if (!best || d > best.d) best = { a, d }; } }
    if (!best) throw new Error('nowhere to stand it');
    const c = G.creatures.spawn('stalker', q.zoneKey, q.x + Math.cos(best.a) * best.d, q.z + Math.sin(best.a) * best.d);
    const pin = { x: c.x, z: c.z }; const hold = setInterval(() => { c.x = pin.x; c.z = pin.z; c.facing = best.a + Math.PI; }, 30);
    q.facing = q.targetFacing = best.a;
    const rp0 = R.researchPoints();
    try {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP', key: 'p', bubbles: true })); setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyP', key: 'p', bubbles: true })), 400);
      await T.until(() => F.up, 30000, 'camera up');
      await T.until(() => F.rise >= 1, 30000, 'camera at the eye');
      F.shoot();
      await T.until(() => A.shotsOf('stalker') === 1, 30000, 'print filed');
      await T.until(() => !F.print, 60000, 'print pocketed');
      F.shoot(); await T.sleep(3000);
      if (A.shotsOf('stalker') !== 1) throw new Error('the same one counted twice');
    } finally { clearInterval(hold); F.lower(); G.creatures.remove(c); }
    const pr = A.printsOf('c_stalker')[0];
    if (!pr?.url?.startsWith('data:image')) throw new Error('no thumbnail');
    if (!A.progressOf('q_print').done) throw new Error('First Print did not count');
    return { rp: R.researchPoints() - rp0, grade: pr.grade, risky: pr.risky, thumb: pr.url.length };
  });
  await step(page, 'item menu offers "Deposit" at a hopper', async () => {
    const T = window.T;
    const it = window.__dev.newItem('pocket_watch'); T.p.inv.add(it); T.emitInv();
    const { itemMenuOptions } = await import('/src/interact/itemMenu.ts');
    const labels = itemMenuOptions(T.p, it, T.p.inv, [it]).map((o) => o.label);
    const dep = labels.find((l) => /^(Sell|Deposit) (in|to|at)/.test(l));
    if (!dep) throw new Error('no deposit option: ' + labels.join(' | '));
    return dep;
  });
  await step(page, 'push furniture onto the plate: the hopper takes it', async () => {
    const T = window.T, z = T.g.getZone('lobby');
    const h = T.obj('lobby', (o) => o.key === 'hopper', 'hopper');
    const uidv = 970000050, paid0 = T.g.debt.surplus;
    window.__dev.op('objAdd', { z: 'lobby', obj: { uid: uidv, key: 'filing_cabinet', x: h.x + 1, y: h.y + 3, rot: 0, state: {} } });
    // the push ends with the cabinet released on the plate (the destruction system's objRelease op)
    window.__dev.op('objRelease', { z: 'lobby', uid: uidv, x: h.x + 1, y: h.y + 1, by: T.p.id });
    // then the lever (the press only goes when somebody pulls it)
    await T.sleep(300);
    // (the lever is locked while the ram from the last deposit is still moving)
    await T.until(() => !(T.g.press ?? T.D.hop).busy(h), 60000, 'press idle');
    if (!T.pull(h)) throw new Error('lever would not pull');
    // (pull again if a cycle ran before the cabinet had settled on the bed)
    let nextPull = T.g.time + 6;
    await T.until(() => { if (!z.objects.has(uidv)) return true; if (T.g.time > nextPull) { nextPull = T.g.time + 6; T.pull(h); } return false; }, 120000, 'cabinet taken');
    await T.until(() => T.g.debt.surplus > paid0, 30000, 'credited');
    return { credited: T.g.debt.surplus - paid0 };
  });
  await step(page, 'quest board: J puts up Calder\'s broadcast; quests are listed (no wrist watch)', async () => {
    const T = window.T, b = T.g.broadcast, fp = await import('/src/fp/fp.ts');
    if (T.g.watch) throw new Error('the wrist watch is still installed');
    b.toggle(true);
    await T.until(() => b.open && fp.fpOwner() === 'broadcast', 60000, 'board up');
    const active = T.Q.list('active').map((v) => v.key), offers = T.Q.list('offers').map((v) => v.key);
    b.toggle(false);
    await T.until(() => fp.fpOwner() !== 'broadcast', 60000, 'board down');
    if (!T.Q.completed('first_haul')) throw new Error('first_haul not completed');
    return { active, offers };
  });
  // round 45: the wrist terminal, the projector and the control cabinet
  await step(page, 'watch: Tab raises it, 1 to 5 are its programs, the lamp key works, Tab puts it away', async () => {
    const T = window.T, w = T.g.bandos, key = (code) => { for (const t of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(t, { code, bubbles: true, cancelable: true })); }, seen = [];
    key('Tab'); await T.until(() => w.open && w.body && w.pages, 90000, 'the arm up');
    for (let i = 5; i >= 1; i--) { key('Digit' + i); await T.until(() => w.at === i - 1, 20000, 'page ' + i); await T.sleep(250); seen.push(w.at); }
    const light = () => JSON.stringify([T.g.suitLamp.on, T.p.flashlightOn, T.p.lightItem?.key ?? '']), was = light(); key('KeyF'); await T.sleep(400); const lamp = light() !== was; key('KeyF'); if (!lamp) throw new Error('the lamp key does nothing'); key('Tab'); await T.until(() => !w.open, 20000, 'the arm down');
    return { pages: seen.length, lamp };
  });
  await step(page, 'map: M throws the level up; flat, home, a pin in and out, Esc puts it away', async () => {
    const T = window.T, m = T.g.surveyMap, P = await import('/src/ui/map/plot.ts'), key = (code) => { for (const t of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(t, { code, bubbles: true, cancelable: true })); };
    m.toggle(true); await T.until(() => m.open && m.holo && m.view, 90000, 'the level in light');
    key('KeyF'); await T.until(() => m.flat, 20000, 'laid flat'); key('KeyF'); key('KeyC');
    const n = P.pinsOf(m.view).length; key('Enter'); await T.until(() => P.pinsOf(m.view).length !== n, 20000, 'a pin'); key('Enter'); await T.until(() => P.pinsOf(m.view).length === n, 20000, 'the pin out');
    const marks = m.stands.size; key('Escape'); await T.until(() => !m.open, 20000, 'put away'); return { marks };
  });
  await step(page, 'settings: the cabinet opens on its own, a key is moved and put back, Esc hands back', async () => {
    const T = window.T, M = await import('/src/ui/menus/bench/index.ts'), B = await import('/src/ui/menus/bench/binds.ts'), C = await import('/src/ui/menus/bench/controls.ts'); let back = 0;
    M.open(() => { back++; }); await T.until(() => document.querySelector('.bench.on'), 120000, 'the cabinet');
    const kinds = {}; for (const q of C.pages(() => {})) for (const c of q.ctls()) kinds[c.k] = (kinds[c.k] ?? 0) + 1;
    const vol = C.pages(() => {})[0].ctls()[0], v0 = vol.get(); vol.set(0.4); if (Math.abs(vol.get() - 0.4) > 0.01) throw new Error('the master fader does nothing'); C.makersOwn(C.pages(() => {})[0]); if (Math.abs(vol.get() - 0.85) > 0.01) throw new Error('Reset did not put the fader back'); vol.set(v0);
    if (!B.moveTo('flashlight', 0, 'Semicolon') || B.useOf('Semicolon')?.a !== 'flashlight') throw new Error('the lamp would not move to ;'); B.resetKeys(); if (B.useOf('KeyF')?.a !== 'flashlight') throw new Error('the keys did not go back');
    document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true, cancelable: true })); await T.sleep(400); if (T.g.paused) throw new Error('Esc paused the game behind it'); await T.until(() => back === 1 && !document.querySelector('.bench'), 20000, 'handed back'); return kinds;
  });
  // round 41: no permit sells a design any more (the old Survey Licence): the scanner's beam is behind Keen Eye's door
  await step(page, 'archive: no permit sells what a room holds; Keen Eye opens and uploads the scanner\'s beam', async () => {
    const T = window.T, R = await import('/src/game/research.ts'), A = await import('/src/game/archive/index.ts');
    if (T.Q.list('offers').some((v) => v.key === 'rd_licence')) throw new Error('the licence is still on offer');
    const range0 = T.g.scan.range();
    if (R.hasUnlock('tool_beam')) throw new Error('the beam was given away already');
    // First Print leads to it (the photograph above finished it)
    if (A.cellState('q_print') === 'claimable') A.claimQuest('q_print');
    R.grantResearch(10, 'test');
    if (!A.openCell('keen_eye')) throw new Error('Keen Eye is ' + A.cellState('keen_eye'));
    await T.until(() => R.hasUnlock('tool_beam'), 10000, 'scanner beam uploaded');
    if (!(T.g.scan.range() > range0)) throw new Error('scan range did not grow');
    return { range: [range0, T.g.scan.range()] };
  });
  // round 50: one list of goals. The board keeps the story, the lessons and errands; research points come from the tree's quest cells
  await step(page, 'board: nothing on it pays research points, and the retired field quests are gone', async () => {
    const T = window.T, l = [...T.Q.list('offers'), ...T.Q.list('active')];
    const rp = l.filter((v) => /\bRP\b/.test(v.rewardText ?? '')).map((v) => v.key), old = l.filter((v) => /^(rd_|res_)/.test(v.key)).map((v) => v.key);
    if (rp.length || old.length) throw new Error('still there: ' + [...rp, ...old].join());
    return { offers: l.map((v) => v.key) };
  });
  await step(page, 'band: warning at the Seam, detonation, refit', async () => {
    const T = window.T, b = T.g.band;
    const s = T.obj('lobby', (o) => o.key === 'seam_door', 'seam');
    b.graceT = 0;
    const r = s.rot, nx = r === 1 ? -1 : r === 3 ? 1 : 0, nz = r === 0 ? 1 : r === 2 ? -1 : 0;
    const warned = [];
    const off = T.ev.bus.on('bandWarning', (w) => warned.push(w.countdown));
    T.g.placePlayer(T.p, 'lobby', s.x + nx, s.y + nz, 0);
    await T.until(() => b.warn.on, 60000, 'warning');
    // back off: the countdown stops
    T.g.placePlayer(T.p, 'lobby', s.x + nx * 4, s.y + nz * 4, 0);
    await T.until(() => !b.warn.on, 60000, 'stand down');
    // and come back for good
    T.g.placePlayer(T.p, 'lobby', s.x + nx, s.y + nz, 0);
    await T.until(() => b.warn.on, 60000, 'warning again');
    b.warn.countdown = 0.3;
    await T.until(() => b.get(T.p.id) === 'blown', 60000, 'detonation');
    off();
    const sev = [...T.p.body.severed];
    // a replacement band from the hopper
    const h = T.obj('lobby', (o) => o.key === 'hopper', 'hopper');
    T.g.placePlayer(T.p, 'lobby', h.x + 1, h.y + 2, 0);
    await T.sleep(300);
    await T.menu(h, 'Take a replacement band');
    await T.until(() => b.get(T.p.id) === 'armed', 60000, 'refit');
    return { beeps: warned.length, severed: sev, dead: T.p.body.dead, refit: b.get(T.p.id) };
  });
  await step(page, 'passage: reach the kiosk, buy a ticket', async () => {
    const T = window.T;
    await T.until(() => T.has('start:transport'), 60000, 'transport directive');
    const zk = T.D.tr.kioskZone();
    T.g.debt.credit(4000, 'dev');
    let k = T.objs(zk, (o) => o.key === 'ticket_kiosk')[0];
    if (!k) throw new Error('no kiosk in ' + zk);
    await T.go(zk, k.x, k.y + 1);
    k = T.objs(zk, (o) => o.key === 'ticket_kiosk')[0];
    T.near(k); await T.sleep(300);
    // keep the survivor alive for the ride (the blast took a forearm)
    for (const part of Object.values(T.p.body.parts)) for (const i of part.injuries) { i.bleed = 0; i.bandage = { clean: true, soak: 0, sterile: true }; }
    T.p.body.blood = 100; T.p.body.health = 100;
    await T.menu(k, 'Night Coach 0400');
    await T.until(() => T.D.tr.ride, 60000, 'ride called');
    return { zone: zk, kiosk: [k.x, k.y], ride: T.D.tr.ride.kind, surplus: T.g.debt.surplus, ticket: T.p.allItems().some((i) => i.key === 'passage_ticket') };
  });
  await step(page, 'the coach arrives; board; it leaves; the ending', async () => {
    const T = window.T, tr = T.D.tr;
    // fast-forward the arrival
    const ff = setInterval(() => { const r = tr.ride; if (r && (r.phase === 'arrive' || r.phase === 'depart' || (r.phase === 'wait' && r.boarded.size))) r.t += 0.5; }, 100);
    await T.until(() => tr.ride.phase === 'wait', 120000, 'arrived');
    const [dx, dz] = tr.doorPos(tr.ride);
    T.p.x = dx; T.p.z = dz;
    await T.until(() => tr.ride.boarded.has(T.p.id), 60000, 'boarded');
    await T.until(() => tr.ride.phase === 'depart', 120000, 'departed');
    await T.until(() => document.querySelector('.dbt-end'), 120000, 'ending overlay');
    clearInterval(ff);
    await T.until(() => T.has('contract:transport'), 30000, 'contract:transport');
    await T.done('transport', 60000);
    return { ending: document.querySelector('.dbt-end .l5')?.textContent, flags: T.flags().filter((f) => f.startsWith('contract') || f.startsWith('done:')) };
  });
  await page.screenshot({ path: 'scripts/out/walk_end.png' });
  // round 40: a node costs research points and nothing else, opens every old node in it, and leads on
  await step(page, 'archive: a cell costs RP only; opening one gives its effects and lights the next rooms', async () => {
    const T = window.T, A = await import('/src/game/archive/index.ts'), R = await import('/src/game/research.ts'), tal = await import('/src/survival/talents.ts');
    await import('/src/game/facilityTree.ts');
    const body = T.p.body, bare = tal.talentMul(body, 'fatigue'), M = await import('/src/game/economy/money.ts'), cash = M.dollars();
    if (A.openCell('sentry')) throw new Error('a dark cell opened');
    const c = A.claimQuest('q_haul'); if (!c || c.rp !== 5 || c.cash !== 60) throw new Error('Haul Home did not pay: ' + JSON.stringify(c));
    // go down the tree until the bunks are open, paying for each node on the way
    R.grantResearch(400, 'test');
    const path = [];
    for (let i = 0; i < 30 && !A.isOpen('bunks'); i++) { const next = A.canOpen('bunks') ? 'bunks' : A.nextUpgrades().find((u) => !path.includes(u.id))?.id; if (!next) break; const rp0 = R.researchPoints(), price = A.cell(next).rp; if (!A.openCell(next)) throw new Error('refused ' + next); if (rp0 - R.researchPoints() !== price) throw new Error(`${next} cost ${rp0 - R.researchPoints()}, not ${price}`); path.push(next); }
    if (!A.isOpen('bunks')) throw new Error('never reached the bunks: ' + path.join());
    const keys = A.cell('bunks').keys.filter((k) => !R.hasUnlock(k)); if (keys.length) throw new Error('not granted: ' + keys.join());
    const after = tal.talentMul(body, 'fatigue');
    if (!(after < bare)) throw new Error(`tiredness not eased: ${bare} -> ${after}`);
    if (M.dollars() !== cash + 60) throw new Error('a cell cost dollars');
    return { opened: path.length, fatigue: [bare, +after.toFixed(3)] };
  });
  await page.context().close(); partDone();
}

// ================================================================ side chain: the way out they don't want you to find
if (!mainOnly && !buildOnly && part('side')) {
  const page = await session();
  await page.evaluate(() => { for (const k of ['screwdriver', 'fuse', 'fuse', 'fuse']) window.T.p.inv.add(window.__dev.newItem(k)); });
  await step(page, 'side: First Haul done (the side chain hangs off it)', async () => {
    const T = window.T;
    await T.until(() => T.has('start:first_haul'), 60000, 'first_haul');
    for (const f of ['tut:smash', 'tut:valuable', 'contract:first_deposit']) T.g.missions.set(f);
    await T.done('first_haul');
    // the side chain's first quest is offered on the board and has to be accepted
    await T.until(() => T.Q.status('first_light') === 'off', 30000, 'side chain offered');
    T.Q.request('first_light', 'accept');
    await T.until(() => T.has('start:first_light'), 30000, 'side chain');
  });
  const S = (name, fn) => step(page, 'side: ' + name, fn);
  // round 25: the lattice's trades level by doing the work (src/game/professions.ts): skill XP feeds the trade
  await S('professions: a club blow trains Combat, fuses train Engineer', async () => {
    const T = window.T, m = await import('/src/game/professions.ts');
    const c0 = m.profTotal('combat'), e0 = m.profTotal('engineer');
    T.p.body.addXp('blunt', 12); T.p.body.addXp('electrical', 9);
    const c1 = m.profTotal('combat'), e1 = m.profTotal('engineer');
    if (!(c1 > c0) || !(e1 > e0)) throw new Error(`no trade xp: combat ${c0}->${c1}, engineer ${e0}->${e1}`);
    return { combat: [c0, c1, m.profLevel('combat')], engineer: [e0, e1] };
  });
  // round 25: the farm and the yard (src/build/farm.ts, src/game/economy/homestead.ts)
  await S('farm: a hydroponic tray of exit-sign peppers sown, grown under its own tubes, harvested by hand (peppers, seed, Botanist xp)', async () => {
    const T = window.T, pm = await import('/src/game/professions.ts'), ops = await import('/src/game/ops.ts'), rng = await import('/src/core/rng.ts');
    const farm = T.g.systems.find((s) => s.name === 'build').farm;
    const z = T.g.getZone(T.p.zoneKey), uid = rng.uid();
    const [x, y] = T.g.nearestWalkable(z, T.p.tileX() + 2, T.p.tileY());
    ops.op('objAdd', { z: z.key, obj: { uid, key: 'bld_hydro_tray', x, y, rot: 0, state: { built: 1 } } });
    const o = z.objects.get(uid); if (!o) throw new Error('no tray');
    T.p.inv.add(window.__dev.newItem('seeds_pepper')); T.emitInv();
    T.near(o); await T.sleep(300);
    const b0 = pm.profTotal('botanist');
    await T.menu(o, 'Pepper Seed');
    await T.until(() => o.state.crop === 'exit_pepper', 30000, 'sown');
    // a few game days under the tubes (kept watered, kept clean)
    let i = 0;
    for (; i < 60 && Math.floor(o.state.stage ?? 0) < 4; i++) { o.state.water = 100; o.state.pest = 0; o.state.blight = 0; farm.update(4); }
    if (Math.floor(o.state.stage ?? 0) < 4) throw new Error('did not ripen: stage ' + o.state.stage);
    const n0 = T.p.allItems().filter((it) => it.key === 'exit_pepper').length;
    await T.menu(o, 'Harvest');
    await T.until(() => !o.state.crop, 30000, 'harvested');
    const n1 = T.p.allItems().filter((it) => it.key === 'exit_pepper').length, b1 = pm.profTotal('botanist');
    if (!(n1 > n0)) throw new Error('no peppers');
    if (!(b1 > b0)) throw new Error('no botanist xp');
    return { peppers: n1 - n0, hours: i * 4, botanist: [b0, b1] };
  });
  await S('yard: a pallid hen tamed by hand, led into a pen, fed and watered, lays; eggs collected (Handler xp)', async () => {
    const T = window.T, pm = await import('/src/game/professions.ts'), ops = await import('/src/game/ops.ts'), rng = await import('/src/core/rng.ts'), hs = await import('/src/game/economy/homestead.ts');
    const z = T.g.getZone(T.p.zoneKey), uid = rng.uid();
    const [x, y] = T.g.nearestWalkable(z, T.p.tileX() - 4, T.p.tileY());
    ops.op('objAdd', { z: z.key, obj: { uid, key: 'bld_pen', x, y, rot: 0, state: { built: 1 } } });
    const pen = z.objects.get(uid); if (!pen) throw new Error('no pen');
    for (const k of ['strip_cress', 'strip_cress', 'strip_cress', 'feed_mash', 'water_bottle']) T.p.inv.add(window.__dev.newItem(k));
    T.emitInv();
    // she is set down at the unit's feet (a walkable spot: no wall between the hand and the hen)
    const hen = T.g.creatures.spawn('pale_hen', z.key, T.p.x + 0.25, T.p.z + 0.1, {}); if (!hen) throw new Error('no hen');
    const h0 = pm.profTotal('handler');
    for (let i = 0; i < 4 && !hen.tamedBy; i++) {
      const f0 = hen.feeds;
      const op = T.g.creatures.menuOptions(T.p, hen).find((q) => q.label === 'Offer food');
      if (!op || op.disabled) throw new Error('cannot offer food: ' + (op && op.disabled));
      op.action();
      await T.until(() => hen.feeds > f0, 30000, 'fed by hand');
    }
    if (!hen.tamedBy) throw new Error('not tamed');
    T.near(pen); await T.sleep(300);
    await T.menu(pen, 'Lead the pallid hen in');
    if (hen.mem.pen !== pen.uid) throw new Error('not penned');
    await T.menu(pen, 'Fill the trough');
    await T.until(() => (pen.state.feed ?? 0) > 0, 30000, 'trough');
    await T.menu(pen, 'Fill the water pan');
    await T.until(() => (pen.state.water ?? 0) > 0, 30000, 'water');
    hs.homesteadUpdate(12);
    const eggs = (pen.state.store || {}).pallid_egg | 0;
    if (!eggs) throw new Error('nothing laid: ' + JSON.stringify(pen.state.store));
    const e0 = T.p.allItems().filter((it) => it.key === 'pallid_egg').length;
    await T.menu(pen, 'Collect from the straw');
    await T.until(() => T.p.allItems().filter((it) => it.key === 'pallid_egg').length > e0, 30000, 'collected');
    const h1 = pm.profTotal('handler');
    if (!(h1 > h0)) throw new Error('no handler xp');
    return { eggs: T.p.allItems().filter((it) => it.key === 'pallid_egg').length - e0, feed: Math.round(pen.state.feed), water: Math.round(pen.state.water), handler: [h0, h1] };
  });
  await S('lobby: fit fuse 1', async () => { const T = window.T, o = T.obj('lobby', (o) => o.state.mission === 'first_light', 'panel'); await T.use(o, 'Fit a fuse'); await T.until(() => o.state.fuses >= 1); });
  await S('lobby: fit fuse 2', async () => { const T = window.T, o = T.obj('lobby', (o) => o.state.mission === 'first_light', 'panel'); await T.use(o, 'Fit a fuse'); await T.until(() => o.state.fuses >= 2); });
  await S('lobby: fit fuse 3', async () => { const T = window.T, o = T.obj('lobby', (o) => o.state.mission === 'first_light', 'panel'); await T.use(o, 'Fit a fuse'); await T.until(() => o.state.fuses >= 3); });
  await S('lobby: main switch', async () => { const T = window.T, o = T.obj('lobby', (o) => o.state.mission === 'first_light', 'panel'); await T.use(o, 'Throw the main switch'); await T.until(() => T.g.getZone('lobby').circuitPowered(99)); return T.has('first_light'); });
  await S('lobby → office (elevator)', async () => window.T.through('p_office', 'office'));
  await S('office: numbers terminal', async () => { const T = window.T, o = T.obj('office', (o) => o.state.lore === 'terminal_numbers', 'numbers terminal'); T.near(o); T.lore('terminal_numbers'); return [o.key, o.x, o.y]; });
  await S('office: facilities keycard', async () => { const T = window.T; const r = T.take('office', 'keycard_facilities') || T.takeFloor('office', 'keycard_facilities'); if (!r) throw new Error('keycard not found'); await T.sleep(1500); return [r, T.has('got:keycard_facilities')]; });
  await S('office: swipe server closet reader', async () => { const T = window.T, o = T.obj('office', (o) => o.state.card === 'keycard_facilities', 'reader'); await T.use(o, 'Swipe a card'); const d = o.state.door; await T.until(() => !T.g.getZone('office').edge(d[0], d[1], d[2])?.locked); });
  await S('office: disable SRV-1', async () => { const T = window.T, o = T.obj('office', (o) => o.state.node === 'SRV-1', 'SRV-1'); await T.use(o, 'Disable node SRV-1'); await T.until(() => T.has('node:SRV-1')); return { stage: T.g.missions.stage }; });
  await S('fields → house: attic key + birthday card → lab code', async () => { const T = window.T; await T.go('house'); const k = T.takeFloor('fields', 'house_key') || T.take('fields', 'house_key'); T.lore('card_birthday'); return { key: !!k, lab_code: T.has('lab_code') }; });
  await S('house: basement keypad', async () => { const T = window.T, o = T.obj('house', (o) => o.state.codeFlag === 'lab_code', 'keypad'); await T.use(o, 'Enter the code'); const d = o.state.door; if (d) await T.until(() => !T.g.getZone('house').edge(d[0], d[1], d[2])?.locked); return d; });
  await S('house → lab (basement stairs)', async () => window.T.through('p_house_lab', 'lab'));
  await S('lab: director\'s log + keycard', async () => { const T = window.T; T.lore('log_director'); const r = T.take('lab', 'keycard_lab') || T.takeFloor('lab', 'keycard_lab'); if (!r) throw new Error('keycard_lab not found'); return r; });
  await S('lab: swipe SRV-2 reader', async () => { const T = window.T, o = T.obj('lab', (o) => o.state.card === 'keycard_lab', 'reader'); await T.use(o, 'Swipe a card'); const d = o.state.door; if (d) await T.until(() => !T.g.getZone('lab').edge(d[0], d[1], d[2])?.locked); });
  await S('lab: disable SRV-2', async () => { const T = window.T, o = T.obj('lab', (o) => o.state.node === 'SRV-2', 'SRV-2'); await T.use(o, 'Disable node SRV-2'); await T.until(() => T.has('node:SRV-2')); return { stage: T.g.missions.stage }; });
  await S('Halcyon gate: sealed until the Institute clears the unit; the clearance card at the reader opens it', async () => {
    const T = window.T; await T.go('stairwell');
    const pt = T.portal('p_stair_hotel');
    if (T.g.missions.isUnlocked(pt.locked, T.p)) throw new Error('the Halcyon is open without clearance');
    const rd = T.obj('stairwell', (o) => o.key === 'ht_reader', 'clearance reader');
    const lampBefore = rd.state.ok | 0;
    // what the Clearance Office asks for: a thousand dollars through the press, five inhabitants on file, three data records
    T.g.debt.credit(1000, 'deposit');
    for (const f of ['scan:hollow', 'scan:driller', 'scan:hum_possum', 'scan:mulcher', 'scan:still_life', 'read:ht_card', 'read:ht_porter', 'read:ht_linen']) T.g.missions.set(f);
    await T.until(() => !!T.Q.status('ht_clearance'), 30000, 'clearance offered');
    if (T.Q.status('ht_clearance') === 'off') T.Q.request('ht_clearance', 'accept');
    await T.done('ht_clearance');
    await T.until(() => T.p.allItems().some((i) => i.key === 'ht_auth_card'), 15000, 'clearance card');
    await T.use(rd, 'Swipe a card');
    await T.until(() => T.g.missions.isUnlocked(pt.locked, T.p), 20000, 'door unlocked');
    await T.until(() => rd.state.ok === 1, 15000, 'reader lamp green');
    return { lampBefore, lampAfter: rd.state.ok };
  });
  await S('stairwell landing 3 → the Halcyon (hotel): the keeper walks its round, its press is there', async () => {
    const T = window.T; await T.go('stairwell');
    const r = await T.through('p_stair_hotel', 'hotel');
    if (!r.walkable) throw new Error('arrived on an unwalkable tile');
    await T.until(() => [...T.g.creatures.creatures.values()].some((c) => c.zoneKey === 'hotel' && c.sp.key === 'unclaimed'), 60000, 'the Unclaimed');
    if (!T.objs('hotel', (o) => o.key === 'hopper').length) throw new Error('the Halcyon has no press (the quest cell Late Checkout needs it)');
    const c = [...T.g.creatures.creatures.values()].find((c) => c.zoneKey === 'hotel' && c.sp.key === 'unclaimed');
    return { ...r, keeper: [Math.round(c.x), Math.round(c.z)], press: !!T.objs('hotel', (o) => o.key === 'hopper').length };
  });
  await S('Level 0 sub-stages: lobby doorway → the Long Hall → the Tall Stairwell → the Void → down the chute', async () => {
    const T = window.T; await T.go('lobby');
    const hops = [];
    hops.push((await T.through('p_lobby_hall', 'lobby_hall')).zone);
    hops.push((await T.through('p_hall_stair', 'lobby_stair')).zone);
    hops.push((await T.through('p_stair_void', 'lobby_void')).zone);
    const z = T.g.getZone('lobby_void'), d = z.meta.slides[0];
    const top = z.heightAt(T.p.tileX(), T.p.tileY());
    T.g.placePlayer(T.p, 'lobby_void', d.start[0][0] - 1, d.start[0][1], 0);
    await T.sleep(400);
    if (!window.__slide.start('chute')) throw new Error('the chute would not take the unit');
    await T.until(() => T.has('lv:slid') && !window.__slide.active, 60000, 'slid down the chute');
    const low = z.heightAt(T.p.tileX(), T.p.tileY());
    if (!(low < top - 3)) throw new Error('not on the floor below: ' + low);
    return { hops, top, low: +low.toFixed(1), at: [T.p.tileX(), T.p.tileY()] };
  });
  await S('stairwell landing 13 → corrupt: root key', async () => { const T = window.T; await T.go('stairwell'); await T.through('p_stair_13', 'corrupt'); const r = T.takeFloor('corrupt', 'root_key') || T.take('corrupt', 'root_key'); if (!r) throw new Error('root_key not found'); await T.sleep(1500); return [r, T.has('got:root_key')]; });
  await S('lab → core: disable SRV-3, the bands go dead', async () => { const T = window.T; await T.go('lab'); await T.through('p_lab_core', 'server'); const o = T.obj('server', (o) => o.state.node === 'SRV-3', 'SRV-3'); await T.use(o, 'Disable node SRV-3'); await T.until(() => T.has('node:SRV-3')); await T.until(() => T.has('band:removed'), 60000, 'band:removed'); return { band: T.g.band.get(T.p.id), cut: T.p.allItems().some((i) => i.key === 'bailiff_band_cut') }; });
  await S('server → exit → the ending (no band, no detonation)', async () => { const T = window.T; await T.through('p_core_exit', 'exit'); const pt = T.portal('p_exit_final'); T.g.usePortal(T.p, pt); await T.sleep(1500); return { escaped: T.has('escaped'), overlay: !!document.querySelector('.k-ending'), band: T.g.band.get(T.p.id) }; });
  await page.context().close(); partDone();
}

// ================================================================ round 40: death and the body (src/game/body)
if (!buildOnly && part('death')) {
  // (a seed of its own: waking in the same world is only proved where the default one would not do)
  const page = await session('&seed=4242');
  /** the same page after a reload: the helper object again */
  const again = async () => {
    await page.waitForFunction(() => window.__game?.local && window.__game.view && window.__body && window.__death && !window.__game.transitioning, null, { polling: 1000 });
    await page.evaluate(() => { const until = async (fn, ms = 120000, what = '') => { const t = performance.now(); while (!fn()) { if (performance.now() - t > ms) throw new Error('timeout ' + what); await new Promise((r) => setTimeout(r, 200)); } }; window.U = { until, get g() { return window.__game; }, get p() { return window.__game.local; } }; });
  };
  const report = async () => {
    await page.waitForSelector('.dz-root', { timeout: 120000 });
    for (let i = 0; i < 90 && !(await page.$('.dz-keys')); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(1500); }
    return page.evaluate(() => [...document.querySelectorAll('.dz-keys button')].map((b) => b.innerText.split('\n')[0].trim()));
  };
  await again();
  await step(page, 'death: everything carried stays with the body, the world is saved as it stands', async () => {
    const { until, g, p } = window.U;
    g.creatures.creatures.clear();
    for (const k of ['crowbar', 'gold_watch', 'canned_beans']) p.inv.add(window.__dev.newItem(k));
    const t = g.nearestWalkable(g.zone, p.tileX() + 14, p.tileY() + 6); g.placePlayer(p, p.zoneKey, t[0], t[1], 0);
    localStorage.setItem('walk.was', JSON.stringify({ seed: g.worldSeed, name: p.name, n: p.allItems().length, at: [p.x, p.z] }));
    window.__death.kill('driller');
    const id = await window.__body.kept();
    if (!id) throw new Error('the world was not saved');
    const b = window.__body.bodies();
    if (b.length !== 1 || !(b[0].n >= 10)) throw new Error('no body: ' + JSON.stringify(b.map((x) => x.n)));
    void until;
    return { save: id, left: b[0].n, at: [b[0].z, b[0].x, b[0].y] };
  });
  const keys = await report();
  await step(page, 'death report: "Go back in" first, then the lab; no checkpoint rewind', async (keys) => { if (keys.join() !== 'Go back in,To the lab') throw new Error(keys.join()); return keys; }, keys);
  await page.evaluate(() => { window.__gone = true; [...document.querySelectorAll('.dz-keys button')][0].click(); });
  await page.waitForFunction(() => !window.__gone, null, { polling: 500 });
  await again();
  await step(page, 'go back in: a new unit in the same world, with fresh issue; the map marks the body', async () => {
    const { g, p } = window.U, was = JSON.parse(localStorage.getItem('walk.was')), b = window.__body.bodies();
    if (g.worldSeed !== was.seed) throw new Error(`another world: ${was.seed} -> ${g.worldSeed}`);
    if (p.name === was.name || p.body.dead) throw new Error('not a new unit');
    if (b.length !== 1) throw new Error('the body is gone');
    if (p.allItems().some((i) => i.key === 'gold_watch')) throw new Error('the dead unit kept its things');
    const { plotMarks } = await import('/src/ui/map/plot.ts'), marks = plotMarks(g.zone, p);
    if (!marks.some((m) => m.kind === 'body' && m.far > 0)) throw new Error('not on the map');
    return { unit: p.name, seed: g.worldSeed, woke: [Math.round(p.x), Math.round(p.z)], body: [Math.round(b[0].x), Math.round(b[0].y)], marks: marks.map((m) => m.name) };
  });
  await step(page, 'the body: an inhabitant can be bent over it, and leaves off when it notices the unit', async () => {
    const { until, g, p } = window.U, V = window.__body.dev(), b = window.__body.bodies()[0];
    await until(() => V.shown.get(b.id), 30000, 'the body in the level');
    // (one that has the unit in sight already never settles to it: another is sent)
    let c = null;
    for (let k = 0; ; k++) {
      c = V.bring(b.id); if (!c) throw new Error('nothing came');
      try { await until(() => c.state === 'eat' && Math.hypot(c.x - b.x, c.z - b.y) < 1.8, 15000, 'at the body, ' + c.sp.key); break; } catch (e) { g.creatures.remove(c); if (k >= 3) throw e; }
    }
    // held, as real noticing is: one nudge can fade under the threshold in a think tick before the body view reads it
    await until(() => { c.awareness.set(p.id, 1.2); return c.state !== 'eat'; }, 20000, 'it noticed');
    g.creatures.remove(c);
    return { what: c.sp.key };
  });
  await step(page, 'the body: one press takes everything back, worn and carried; the quest cell counts it', async () => {
    const { until, g, p } = window.U, A = await import('/src/game/archive/index.ts'), b = window.__body.bodies()[0], n0 = p.allItems().length;
    const sh = window.__body.dev().shown.get(b.id), t = g.nearestWalkable(g.zone, Math.floor(sh.x + 0.9), Math.floor(sh.z + 0.6));
    g.creatures.creatures.clear(); g.placePlayer(p, p.zoneKey, t[0], t[1], 0);
    let act = null;
    await until(() => (act = (g.ctxHooks || []).flatMap((f) => f(p, false)).find((a) => a.id === 'body')), 20000, 'the prompt');
    act.run();
    await until(() => !window.__body.bodies().length, 60000, 'taken');
    const have = p.allItems().map((i) => i.key);
    for (const k of ['crowbar', 'gold_watch', 'canned_beans']) if (!have.includes(k)) throw new Error('missing ' + k);
    if (!A.progressOf('q_home').done) throw new Error('Go Back In did not count');
    return { items: [n0, have.length], worn: [...p.worn.keys()].length };
  });
  await step(page, 'a base bed is where the next unit wakes', async () => {
    const { g, p } = window.U, ops = await import('/src/game/ops.ts'), F = await import('/src/game/body/fallen.ts'), W = await import('/src/game/body/world.ts');
    const z = g.zone, t = g.nearestWalkable(z, p.tileX() - 8, p.tileY() - 5), uid = 970000300;
    if (W.wakeSpot().why !== 'entrance') throw new Error('woke at ' + W.wakeSpot().why);
    ops.op('objAdd', { z: z.key, obj: { uid, key: 'sleeping_bag', x: t[0], y: t[1], rot: 0, state: { built: 1 } } });
    const o = z.objects.get(uid); if (!o) throw new Error('no bed');
    F.noteBed(z.key, o);
    const w = W.wakeSpot(); if (w.why !== 'bed') throw new Error('not the bed: ' + w.why);
    localStorage.setItem('walk.bed', JSON.stringify([w.x, w.y]));
    window.__death.kill('driller'); await window.__body.kept();
    return { bed: [w.x, w.y], bodies: window.__body.bodies().length };
  });
  await report();
  await page.evaluate(() => { window.__gone = true; [...document.querySelectorAll('.dz-keys button')][1].click(); });
  await page.waitForFunction(() => !window.__gone && window.__title?.mode === 'hub' && window.__title.doors && window.__title.saves.length, null, { polling: 500, timeout: 400000 });
  await step(page, 'to the lab, then out through the airlock: the same world, awake in the bed, the body still there', async () => {
    const T = window.__title, v = T.saves[0].vacant;
    if (!v || v.how !== 'died' || v.bodies !== 1) throw new Error('not left standing: ' + JSON.stringify(v));
    window.__gone = true;
    // (the reveals play out first)
    const t0 = performance.now();
    const go = setInterval(() => { if (window.__title && !T.busy && !T.revealing && !T.moving) void T.goOut?.(); if (performance.now() - t0 > 400000) clearInterval(go); }, 3000);
    return v;
  });
  await page.waitForFunction(() => !window.__gone, null, { polling: 500, timeout: 500000 });
  await again();
  await step(page, 'awake in the bed', async () => {
    const { g, p } = window.U, was = JSON.parse(localStorage.getItem('walk.was')), bed = JSON.parse(localStorage.getItem('walk.bed'));
    if (g.worldSeed !== was.seed) throw new Error('another world');
    if (Math.hypot(p.x - bed[0], p.z - bed[1]) > 3) throw new Error(`woke at ${p.x},${p.z}, the bed is at ${bed}`);
    if (window.__body.bodies().length !== 1) throw new Error('bodies: ' + window.__body.bodies().length);
    return { at: [Math.round(p.x), Math.round(p.z)], bed };
  });
  await page.context().close(); partDone();
}

// ================================================================ round 29: the hub (src/game/labUnlocks.ts, src/ui/menus/lab/doors.ts, title.ts)
if (!mainOnly && !buildOnly && part('hub')) {
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage();
  page.setDefaultTimeout(900000);
  page.on('pageerror', (e) => console.log('  <pageerror>', e.message, (e.stack || '').split('\n')[1] || ''));
  await page.goto(base + '/?notour&labintro=0&hub');
  await step(page, 'hub: a new game has only the lab, the unit room and the airlock', async () => {
    const until = async (fn, ms = 300000, what = '') => { const t = performance.now(); while (!fn()) { if (performance.now() - t > ms) throw new Error('timeout ' + what); await new Promise((r) => setTimeout(r, 250)); } };
    await until(() => window.__title?.mode === 'hub' && window.__title.research && window.__title.doors, 300000, 'hub');
    const T = window.__title;
    const keys = () => [...document.querySelectorAll('.mr-hud .mr-bar [data-k]')].map((b) => b.dataset.k).sort();
    await until(() => keys().length > 0, 60000, 'keys');
    const L = await import('/src/game/labUnlocks.ts');
    const start = L.openRooms().join(), keys0 = keys().join(), acts = T.research.actions.map((a) => a.key).join();
    if (start !== 'unit,lab' || keys0 !== 'fac:unit,sec:door' || acts !== 'tree' || T.view !== 'research') throw new Error(`not the small start: ${start} / ${keys0} / ${acts} / ${T.view}`);
    // the door wall: the camera turns to it
    T.section('door');
    await until(() => keys().join() === 'exit,fac:unit,sec:room', 20000, 'the door wall');
    T.section('room');
    return { start, keys: keys0 };
  });
  // round 43: the skill tree (src/ui/menus/archive): opened from the lab, walked from node to node, a node
  // opened by holding, a quest claimed, an inhabitant's home with its prints; and back in the lab the room it opened plays in
  const E = async (what, fn, ms = 240000, arg = null) => { await page.waitForFunction(fn, arg, { polling: 250, timeout: ms }).catch(() => { throw new Error('timeout ' + what); }); };
  const eye = async (id) => { await page.evaluate((id) => window.__archive.go(id), id); await E('the scene of ' + id, (id) => { const W = window.__archive, s = W.room.cur; return W.sel === id && !W.room.flight && s?.c.id === id && s.ready; }, 240000, id); };
  await step(page, 'tree: the hub\'s key opens it: a branch stands there as a whole, with nothing chosen', async () => {
    void window.__title.openLattice();
    const until = async (fn, ms, what) => { const t = performance.now(); while (!fn()) { if (performance.now() - t > ms) throw new Error('timeout ' + what); await new Promise((r) => setTimeout(r, 250)); } };
    await until(() => window.__archive?.up && window.__archive.room.web.whole && window.__archive.hud.board.level.ready, 120000, 'the branch and its level'); const W = window.__archive, w = W.room.web;
    await until(() => window.__title.stage.paused, 20000, 'the lab going still'); W.branch('unit'); await until(() => w.emb.on === 'unit' && w.whole, 60000, 'the unit branch');
    if (W.sel || W.hud.view.down) throw new Error('something is chosen: ' + W.sel); if (!w.screen('light_fingers')) throw new Error('its nodes are not on the screen');
    return { branch: w.emb.on, nodes: w.cur.ns.length };
  });
  const s0 = await page.evaluate(() => { const W = window.__archive; W.go('light_fingers'); return W.sel; });
  await E('the first flight', () => !window.__archive.room.flight && window.__archive.room.cur?.c.id === 'light_fingers' && window.__archive.room.cur.ready);
  await page.keyboard.press('KeyD'); await E('a step to the right', () => window.__archive.sel === 'soft_soles'); await E('that flight', () => !window.__archive.room.flight && window.__archive.room.cur?.c.id === 'soft_soles');
  await page.keyboard.press('Tab'); await E('the next branch', () => window.__archive.room.web.emb.on === 'combat'); await E('the combat branch', () => window.__archive.room.web.whole && !window.__archive.sel); await page.waitForTimeout(2500);
  const spot = await page.evaluate(() => { const W = window.__archive, w = W.room.web, r = W.hud.el.getBoundingClientRect(), id = [...w.nodes.values()].find((n) => n.b === 'combat' && n.id !== W.sel && w.screen(n.id)).id, q = w.screen(id); return { id, x: r.left + ((q.x + 1) / 2) * r.width, y: r.top + ((1 - q.y) / 2) * r.height }; });
  await page.mouse.move(spot.x, spot.y); await page.waitForTimeout(300); await page.mouse.down(); await page.mouse.up();
  await step(page, 'tree: keys step to a neighbour, Tab turns to the next branch, a click on a node chooses it', async ([s0, id]) => {
    const W = window.__archive, t = performance.now(); while (W.sel !== id || W.room.flight || W.room.cur?.c.id !== id) { if (performance.now() - t > 120000) throw new Error(`clicked ${id}, at ${W.sel}`); await new Promise((r) => setTimeout(r, 250)); }
    return { from: s0, to: id };
  }, [s0, spot.id]);
  await page.evaluate(async () => { const R = await import('/src/game/research.ts'), A = await import('/src/game/archive/index.ts'); R.grantResearch(8 - R.researchPoints(), 'test'); A.deed('photo', 1); });
  await eye('light_fingers'); await page.waitForTimeout(1500);
  const act = await page.evaluate(() => { const r = document.querySelector('.arc-act').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await page.mouse.move(...act); await page.mouse.down();
  await E('the hold', () => window.__archive.drama.p > 0.4 || window.__archive.drama.busy); await page.screenshot({ path: 'scripts/out/walk_archive_hold.png' });
  await E('the eruption', () => window.__archive.drama.busy); await page.mouse.up();
  await step(page, 'tree: holding the switch opens a node: paid in points, its neighbours wake', async () => {
    const A = await import('/src/game/archive/index.ts'), R = await import('/src/game/research.ts'), W = window.__archive;
    if (!A.isOpen('light_fingers')) throw new Error('not open'); if (R.researchPoints() !== 0) throw new Error('points left: ' + R.researchPoints());
    const t = performance.now(); while (W.drama.busy) { if (performance.now() - t > 120000) throw new Error('the current never got there'); await new Promise((r) => setTimeout(r, 250)); }
    if (W.room.web.get('soft_soles').st !== 'reachable') throw new Error('the next node is ' + W.room.web.get('soft_soles').st);
    return { next: W.room.web.get('light_fingers').links.map((n) => n.id + ' ' + n.st) };
  });
  await eye('soft_soles'); await page.waitForTimeout(1500); await page.keyboard.down('KeyE'); await page.waitForTimeout(4000); await page.keyboard.up('KeyE');
  await step(page, 'tree: without the points it fizzles', async () => { const A = await import('/src/game/archive/index.ts'); if (A.isOpen('soft_soles')) throw new Error('opened for nothing'); return A.cellState('soft_soles'); });
  await eye('q_print'); await page.waitForTimeout(1500);
  const purse = await page.evaluate(async () => { const M = await import('/src/game/economy/money.ts'), R = await import('/src/game/research.ts'), A = await import('/src/game/archive/index.ts'); if (A.cellState('q_print') !== 'claimable') throw new Error('First Print is ' + A.cellState('q_print')); return [M.dollars(), R.researchPoints()]; });
  await page.keyboard.down('KeyE'); await E('the claim', () => window.__archive.drama.busy); await page.keyboard.up('KeyE'); await page.screenshot({ path: 'scripts/out/walk_archive_claim.png' });
  await step(page, 'tree: a done quest is claimed on it, paid in dollars and points', async ([d0, rp0]) => {
    const A = await import('/src/game/archive/index.ts'), M = await import('/src/game/economy/money.ts'), R = await import('/src/game/research.ts'), L = await import('/src/game/labUnlocks.ts'), want = A.cell('q_print').reward;
    const paid = [M.dollars() - d0, R.researchPoints() - rp0]; if (paid[0] !== want.cash || paid[1] !== want.rp) throw new Error('not paid: ' + paid.join(' / '));
    if (!L.facOpen('archive')) throw new Error('the quest did not open the room');
    const t = performance.now(); while (window.__archive.drama.busy) { if (performance.now() - t > 120000) throw new Error('never settled'); await new Promise((r) => setTimeout(r, 250)); }
    return { paid };
  }, purse);
  const beast = await page.evaluate(async () => { const A = await import('/src/game/archive/index.ts'), c = A.creatureCellOf('mulcher'); if (!c) throw new Error('no node for the mulcher'); if (window.__archive.room.web.get(c.id).st !== 'dark') throw new Error('lit before it was met'); (await import('/src/game/meridian.ts')).discover('mulcher'); return c.id; });
  await eye(beast);
  await step(page, 'tree: an inhabitant\'s home: the live creature; a print and its page hang once it is photographed', async (id) => {
    const A = await import('/src/game/archive/index.ts'), W = window.__archive, until = async (fn, ms, what) => { const t = performance.now(); while (!fn()) { if (performance.now() - t > ms) throw new Error('timeout ' + what); await new Promise((r) => setTimeout(r, 250)); } };
    await until(() => W.room.cur.kit.beasts.length === 1, 60000, 'the creature'); const prints = () => W.hud.files.has.filter((r) => r === 'print').length; if (prints() !== 0) throw new Error('something hangs there already: ' + prints());
    A.fileShot('mulcher'); await until(() => prints() === 1, 60000, 'the first print and its page'); return { room: id, prints: prints() };
  }, beast);
  await page.screenshot({ path: 'scripts/out/walk_archive_creature.png' });
  await page.evaluate(() => window.__archive.close());
  await step(page, 'tree: closed, the lab is back and the room the quest opened plays in', async () => {
    const until = async (fn, ms, what) => { const t = performance.now(); while (!fn()) { if (performance.now() - t > ms) throw new Error('timeout ' + what); await new Promise((r) => setTimeout(r, 250)); } };
    const T = window.__title, L = await import('/src/game/labUnlocks.ts'), keys = () => [...document.querySelectorAll('.mr-hud .mr-bar [data-k]')].map((b) => b.dataset.k).sort();
    await until(() => !document.querySelector('.arc') && !T.stage.paused, 20000, 'the lab');
    await until(() => !L.pendingReveal().length && !T.revealing && keys().includes('fac:archive'), 300000, 'the reveal');
    return { after: L.openRooms().join(), keysAfter: keys().join() };
  });
  await page.context().close(); partDone();
}

// ================================================================ round 29: the opening film starts, and a held key skips it
if (!mainOnly && !buildOnly && part('film')) {
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage();
  page.setDefaultTimeout(900000);
  page.on('pageerror', (e) => console.log('  <pageerror>', e.message, (e.stack || '').split('\n')[1] || ''));
  await page.goto(base + '/?notour&labintro=0&opening=1');
  await page.waitForFunction(() => window.__opening && window.__opening.time > -0.06 && document.body.classList.contains('op-on'), null, { polling: 250, timeout: 300000 });
  const before = await page.evaluate(() => window.__opening.time);
  await page.keyboard.down('Escape'); await page.waitForTimeout(1600); await page.keyboard.up('Escape');
  await step(page, 'opening: it plays over the title and a held Esc skips it into the lab', async (t0) => {
    const until = async (fn, ms = 60000, what = '') => { const t = performance.now(); while (!fn()) { if (performance.now() - t > ms) throw new Error('timeout ' + what); await new Promise((r) => setTimeout(r, 250)); } };
    await until(() => !window.__opening && !document.body.classList.contains('op-on'), 60000, 'the skip');
    await until(() => window.__title?.mode === 'hub' && window.__title.view === 'research', 60000, 'the lab');
    return { started: t0, seen: localStorage.getItem('lp.opening.seen') };
  }, before);
  await page.context().close(); partDone();
}

// ================================================================ round 43: building and crafting
if (!mainOnly && !progOnly && part('build')) {
  const page = await session();
  await buildSteps(step, page);
  await page.context().close(); partDone();
}
if (!mainOnly && !progOnly && part('sites')) {
  const page2 = await session('&seed=4343');
  await siteSteps(step, page2);
  await page2.context().close(); partDone();
}

// ================================================================ round 50: what the nodes do
if (!mainOnly && (progOnly || !buildOnly)) { const page = await session('&seed=5050'); await progressSteps(step, page); await page.context().close(); }

await browser.close();
console.log(`${passed} OK` + (mainOnly ? '' : ` of ${progOnly ? PROGRESS_STEPS : buildOnly ? BUILD_STEPS : EXPECT} expected`));
if (!mainOnly && !buildOnly && !failed && passed !== EXPECT) { console.log(`expected ${EXPECT} steps, ran ${passed}`); failed++; }
console.log(failed ? `${failed} step(s) failed` : 'walkthrough complete');
process.exit(failed ? 1 : 0);
