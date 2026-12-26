// The core loop, played (docs/CORE_LOOP.md):
//   quick start (band fitted at intake) → smash furniture → pick up a valuable → sell it to a press ($, at once)
//   → the Archive's first quest cells count by themselves in the field → a photograph that counts (P)
//   → Dr. Calder's quest board (J, the broadcast): a paid permit that uploads suit-scanner firmware, a courier run
//   → the BAILIFF band (warning at the Seam, detonation, a replacement) → buy passage at the kiosk → the transport
//   arrives → board → the ending;
// on a second page, the side chain (fuses → numbers → render nodes → root key → core → bands unlatch → exit);
// on a third, death: the report's "Go back in", waking in the same world, the body on the map, taking it all back,
// an inhabitant at the body, dying again, "To the lab" and out through the airlock into the same world;
// then the hub, the skill tree (its flights, a node opened by holding, a quest claimed, an inhabitant's home) and the opening film.
// Timed actions and the transport's timeline are fast-forwarded once started.
// round 43: building and crafting on a page of their own (scripts/walkBuild.mjs).
//   node scripts/walkthrough.mjs [baseUrl] [--main-only | --build-only]
import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
import { BUILD_STEPS, buildSteps } from './walkBuild.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://127.0.0.1:5173';
const mainOnly = process.argv.includes('--main-only'), buildOnly = process.argv.includes('--build-only');
// (the browser build moves between containers: the old fixed path, else the stable /opt/pw-browsers/chromium link)
const CHROME = ['/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find((f) => existsSync(f));
const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s]`, ...a);
let failed = 0, passed = 0;
/** steps in a full run (main chain + side chain); update when a step is added */
const EXPECT = 58 + BUILD_STEPS;

async function session(q = '') {
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage();
  page.setDefaultTimeout(900000);
  page.on('pageerror', (e) => console.log('  <pageerror>', e.message, (e.stack || '').split('\n')[1] || ''));
  page.on('console', (m) => { if (m.type() === 'error') console.log('  <error>', m.text().slice(0, 200)); });
  // (?unlockall: every room of the facility is open, src/game/labUnlocks.ts)
  await page.goto(base + '/?quick&unlockall' + q);
  await page.waitForFunction(() => window.__game?.local && window.__game.view, null, { polling: 1000 });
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

const step = async (page, name, fn, arg) => {
  try { const r = await page.evaluate(fn, arg); passed++; log('OK  ', name, r !== undefined ? JSON.stringify(r) : ''); return true; }
  catch (e) { failed++; log('FAIL', name, e.message.split('\n')[0]); return false; }
};
if (!mainOnly && !buildOnly) {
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
  // round 43: the skill tree (src/ui/menus/archive): opened from the lab, walked from node to node by its flights, a node
  // opened by holding, a quest claimed, an inhabitant's home with its prints; and back in the lab the room it opened plays in
  const E = async (what, fn, ms = 240000, arg = null) => { await page.waitForFunction(fn, arg, { polling: 250, timeout: ms }).catch(() => { throw new Error('timeout ' + what); }); };
  const eye = async (id) => { await page.evaluate((id) => window.__archive.go(id), id); await E('the scene of ' + id, (id) => { const W = window.__archive, s = W.room.cur; return W.sel === id && !W.room.flight && s?.c.id === id && s.ready; }, 240000, id); };
  await step(page, 'tree: the hub\'s key flies up to the model and into the first scene; the tree stands on the right', async () => {
    void window.__title.openLattice();
    const until = async (fn, ms, what) => { const t = performance.now(); while (!fn()) { if (performance.now() - t > ms) throw new Error('timeout ' + what); await new Promise((r) => setTimeout(r, 250)); } };
    await until(() => window.__archive?.room.cur?.ready, 120000, 'the scene'); const W = window.__archive, w = W.room.web;
    await until(() => window.__title.stage.paused, 20000, 'the lab going still'); await until(() => w.get(W.sel)?.load === 2, 60000, 'the chosen node\'s model');
    if (!w.screen(W.sel)) throw new Error('the chosen node is not on the screen');
    return { at: W.sel, branch: w.emb.on };
  });
  const s0 = await page.evaluate(() => { const W = window.__archive; W.go('light_fingers'); return W.sel; });
  await E('the first flight', () => !window.__archive.room.flight && window.__archive.room.cur?.c.id === 'light_fingers' && window.__archive.room.cur.ready);
  await page.keyboard.press('KeyD'); await E('a step to the right', () => window.__archive.sel === 'keen_eye'); await E('that flight', () => !window.__archive.room.flight && window.__archive.room.cur?.c.id === 'keen_eye');
  await page.keyboard.press('Tab'); await E('the next branch', () => window.__archive.room.web.emb.on === 'combat'); await E('that flight', () => !window.__archive.room.flight && window.__archive.room.cur?.ready);
  const spot = await page.evaluate(() => { const W = window.__archive, w = W.room.web, r = W.hud.el.getBoundingClientRect(), id = [...w.nodes.values()].find((n) => n.b === 'combat' && n.id !== W.sel && w.screen(n.id)).id, q = w.screen(id); return { id, x: r.left + ((q.x + 1) / 2) * r.width, y: r.top + ((1 - q.y) / 2) * r.height }; });
  await page.mouse.move(spot.x, spot.y); await page.waitForTimeout(300); await page.mouse.down(); await page.mouse.up();
  await step(page, 'tree: keys step to a neighbour, Tab turns to the next branch, a click on a node flies there', async ([s0, id]) => {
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
  await page.context().close();
}
await browser.close(); console.log("steps", passed, "failed", failed); process.exit(failed ? 1 : 0);
