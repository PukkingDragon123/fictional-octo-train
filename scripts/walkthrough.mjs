// Main-chain walkthrough for the Remittance contract (src/game/debt, src/missions):
//   quick start (band fitted at intake) → smash furniture → pick up a valuable → deposit it in a hopper
//   → pay the installments (scrip topped up through page JS for pacing; one deadline is missed on purpose)
//   → Dr. Calder's quest board (J, the broadcast) and its quests: a paid permit (Survey Licence) that uploads
//   suit-scanner firmware, a courier run to another level → clear the debt → buy passage at the kiosk
//   → the transport arrives → board → the ending,
// plus the BAILIFF band (warning at the Seam, detonation, a replacement band at a hopper) and, on a
// second page, the side chain (fuses → numbers → render nodes → root key → core → bands unlatch → exit).
// Timed actions and the transport's timeline are fast-forwarded once started.
//   node scripts/walkthrough.mjs [baseUrl] [--main-only]
import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://127.0.0.1:5173';
const mainOnly = process.argv.includes('--main-only');
// (the browser build moves between containers: the old fixed path, else the stable /opt/pw-browsers/chromium link)
const CHROME = ['/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find((f) => existsSync(f));
const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s]`, ...a);
let failed = 0, passed = 0;
/** steps in a full run (main chain + side chain); update when a step is added */
const EXPECT = 48;

async function session() {
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage();
  page.setDefaultTimeout(900000);
  page.on('pageerror', (e) => console.log('  <pageerror>', e.message, (e.stack || '').split('\n')[1] || ''));
  page.on('console', (m) => { if (m.type() === 'error') console.log('  <error>', m.text().slice(0, 200)); });
  // (?unlockall: every room of the facility is open, src/game/labUnlocks.ts)
  await page.goto(base + '/?quick&unlockall');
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
    // fast-forward any timed action once it has started (walks and the seat aboard excluded)
    setInterval(() => { const a = T.p.actions.current; if (a && a.started && !/Walk|Aboard/.test(a.constructor.name) && a.name !== 'Aboard') a.t = Math.max(a.t, a.effDuration); }, 100);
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

// ================================================================ main chain: the contract
{
  const page = await session();
  await step(page, 'intake: band fitted, contract running', async () => {
    const T = window.T;
    await T.until(() => T.g.debt?.on, 60000, 'ledger start');
    if (T.g.band.get(T.p.id) !== 'armed') throw new Error('band not armed: ' + T.g.band.get(T.p.id));
    const worn = T.p.worn.get('wrist');
    if (worn?.key !== 'bailiff_band') throw new Error('band not worn');
    await T.until(() => T.has('start:first_haul'), 30000, 'first_haul');
    return { debt: T.g.debt.state(), kit: [...T.p.worn.values()].map((i) => i.key), hopperBeacon: (T.g.getZone('lobby').meta.signals || []).some((s) => s.id === 'hopper_lobby') };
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
  await step(page, 'deposit it in the hopper (hopper menu)', async () => {
    const T = window.T;
    const h = T.obj('lobby', (o) => o.key === 'hopper', 'hopper');
    T.g.placePlayer(T.p, 'lobby', h.x + 1, h.y + 2, -Math.PI / 2);
    await T.sleep(300);
    await T.menu(h, 'Deposit all valuables');
    await T.until(() => T.has('contract:first_deposit'), 120000, 'first deposit');
    await T.done('first_haul');
    return T.g.debt.state();
  });
  // round 32: the field contracts (src/game/contracts.ts): a new operator's first contract is Haul Home, and the
  // valuable just fed to the hopper is the field's work done (the lab pays when the unit is back: the hub's step below)
  await step(page, 'contract: the deposit closes the first field contract (Haul Home); the tracker carries it', async () => {
    const T = window.T;
    const C = await import('/src/game/contracts.ts');
    await T.until(() => C.progress().achieved, 30000, 'contract achieved');
    const v = C.activeView();
    if (v?.key !== 'k1_start') throw new Error('not the first contract: ' + v?.key);
    await T.until(() => /Haul Home/.test(document.querySelector('.qtk')?.getAttribute('aria-label') || document.querySelector('.qtk')?.textContent || ''), 30000, 'tracker');
    return { contract: v.title, count: `${v.progress}/${v.goal}`, achieved: v.achieved };
  });
  await step(page, 'item menu offers "Deposit" at a hopper', async () => {
    const T = window.T;
    const it = window.__dev.newItem('pocket_watch'); T.p.inv.add(it); T.emitInv();
    const { itemMenuOptions } = await import('/src/interact/itemMenu.ts');
    const labels = itemMenuOptions(T.p, it, T.p.inv, [it]).map((o) => o.label);
    const dep = labels.find((l) => /^Deposit in (hopper|press)/.test(l));
    if (!dep) throw new Error('no deposit option: ' + labels.join(' | '));
    return dep;
  });
  await step(page, 'push furniture onto the plate: the hopper takes it', async () => {
    const T = window.T, z = T.g.getZone('lobby');
    const h = T.obj('lobby', (o) => o.key === 'hopper', 'hopper');
    const uidv = 970000050, paid0 = T.g.debt.paid + T.g.debt.surplus;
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
    await T.until(() => T.g.debt.paid + T.g.debt.surplus > paid0, 30000, 'credited');
    return { credited: T.g.debt.paid + T.g.debt.surplus - paid0 };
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
  await step(page, 'board: accept a permit, pay to complete it, scanner firmware is uploaded (Survey Licence)', async () => {
    const T = window.T, Q = T.Q, R = await import('/src/game/research.ts');
    await T.until(() => Q.status('rd_licence') === 'off', 30000, 'licence offered');
    const rp0 = R.researchPoints(), owed0 = T.g.debt.owed, range0 = T.g.scan.range();
    const e1 = Q.request('rd_licence', 'accept'); if (e1) throw new Error('accept: ' + e1);
    await T.until(() => Q.status('rd_licence') === 'ready', 30000, 'ready to pay');
    const e2 = Q.request('rd_licence', 'pay'); if (e2) throw new Error('pay: ' + e2);
    await T.until(() => Q.status('rd_licence') === 'done', 30000, 'licence done');
    await T.until(() => R.hasUnlock('tool_beam'), 10000, 'scanner beam uploaded');
    if (!(T.g.scan.range() > range0)) throw new Error('scan range did not grow');
    return { rp: R.researchPoints() - rp0, billed: T.g.debt.owed - owed0, range: [range0, T.g.scan.range()] };
  });
  await step(page, 'board: courier run (carry the sealed case to another level, hand it in)', async () => {
    const T = window.T, Q = T.Q;
    const { courierDest } = await import('/src/missions/researchQuests.ts');
    await T.until(() => Q.status('rd_courier') === 'off', 30000, 'courier offered');
    const credit0 = T.g.debt.paid + T.g.debt.surplus;
    const e1 = Q.request('rd_courier', 'accept'); if (e1) throw new Error('accept: ' + e1);
    await T.until(() => Q.status('rd_courier') === 'act' && T.p.allItems().some((i) => i.key === 'sealed_case'), 30000, 'case handed over');
    const dest = courierDest();
    await T.go(dest);
    await T.until(() => Q.status('rd_courier') === 'ready', 60000, 'delivered');
    const e2 = Q.request('rd_courier', 'pay'); if (e2) throw new Error('hand in: ' + e2);
    await T.until(() => Q.status('rd_courier') === 'done', 30000, 'courier done');
    const handed = !T.p.allItems().some((i) => i.key === 'sealed_case');
    await T.go('lobby', 10, 10);
    return { dest, handed, credited: T.g.debt.paid + T.g.debt.surplus - credit0, tally: [...Q.tallies] };
  });
  for (let n = 1; n <= 4; n++) {
    await step(page, `installment ${n}`, async (n) => {
      const T = window.T, d = T.g.debt;
      await T.until(() => T.has('start:installment_' + n), 60000, 'installment directive');
      if (n === 2) {
        // miss this deadline on purpose: penalty, a shock for the band, a fresh period
        const owed = d.owed, before = T.p.body.health;
        T.g.clock.hours = d.s.dueH + 0.05;
        await T.until(() => d.s.missed > 0, 60000, 'missed');
        if (!(d.owed > owed)) throw new Error('no penalty');
        void before;
      }
      d.credit(d.due, 'dev');
      await T.until(() => T.has('contract:installment:' + n), 30000, 'flag');
      await T.done('installment_' + n);
      return { n, paid: d.paid, owed: d.owed, missed: d.s.missed, dueDay: d.dueDay };
    }, n);
  }
  await step(page, 'clear the debt', async () => {
    const T = window.T, d = T.g.debt;
    await T.until(() => T.has('start:clear_debt'), 60000, 'clear_debt directive');
    d.credit(d.remaining + 4000, 'dev'); // the rest, and surplus for the ticket
    await T.done('clear_debt');
    if (!T.has('contract:debt_cleared')) throw new Error('flag');
    return d.state();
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
  // the facility (round 27): a valuable freighted home from the press to the lab's dock, then a facility upgrade
  // researched on the lattice, paid in RP and stores (matter off the press's bank, the valuable off the dock), its bonus
  // reaching the unit
  await step(page, 'facility: freight a valuable home, research an upgrade with its stores, the bonus eases tiredness', async () => {
    const T = window.T;
    const fr = await import('/src/game/economy/freight.ts'), cost = await import('/src/game/nodeCost.ts');
    const research = await import('/src/game/research.ts'), matter = await import('/src/game/economy/matter.ts'), tal = await import('/src/survival/talents.ts');
    await import('/src/game/facilityTree.ts');
    const it = window.__dev.newItem('gold_watch'); T.p.inv.add(it); T.emitInv();
    const d0 = fr.dock().length;
    if (fr.shipValuables(T.p, [it]) !== 1 || fr.dock().length !== d0 + 1 || T.p.containerOf(it)) throw new Error('the watch was not freighted');
    research.grantResearch(10, 'test'); matter.bankMatter({ metal: 4, fibre: 4 });
    const body = T.p.body, bare = tal.talentMul(body, 'fatigue');
    // the bunks wait for the cots; without the stores the lattice refuses
    if (research.canBuy('fq_bunk')) throw new Error('the bunks were open before the cots');
    if (!research.buyNode('fq_cot')) throw new Error('cots refused: ' + JSON.stringify(cost.costShort(cost.nodeCost('fq_cot'))));
    const gold0 = fr.dockCount('v_gold'), kg0 = matter.banked('metal');
    if (!research.buyNode('fq_bunk')) throw new Error('bunks refused: ' + JSON.stringify(cost.costShort(cost.nodeCost('fq_bunk'))));
    if (fr.dockCount('v_gold') !== gold0 - 1 || !(matter.banked('metal') < kg0)) throw new Error('the stores were not spent');
    const after = tal.talentMul(body, 'fatigue');
    if (!(after < bare)) throw new Error(`tiredness not eased: ${bare} -> ${after}`);
    return { fatigue: [bare, +after.toFixed(3)], dock: fr.dock().length, freightLeft: fr.freightLeft(), metal: matter.banked('metal') };
  });
  await page.context().close();
}

// ================================================================ side chain: the way out they don't want you to find
if (!mainOnly) {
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
    // what the Clearance Office asks for: an installment on the ledger, five inhabitants on file, three data records
    for (const f of ['contract:installment:1', 'scan:hollow', 'scan:driller', 'scan:hum_possum', 'scan:mulcher', 'scan:still_life', 'read:ht_card', 'read:ht_porter', 'read:ht_linen']) T.g.missions.set(f);
    await T.until(() => !!T.Q.status('ht_clearance'), 30000, 'clearance offered');
    if (T.Q.status('ht_clearance') === 'off') T.Q.request('ht_clearance', 'accept');
    await T.done('ht_clearance');
    await T.until(() => T.p.allItems().some((i) => i.key === 'ht_auth_card'), 15000, 'clearance card');
    await T.use(rd, 'Swipe a card');
    await T.until(() => T.g.missions.isUnlocked(pt.locked, T.p), 20000, 'door unlocked');
    await T.until(() => rd.state.ok === 1, 15000, 'reader lamp green');
    return { lampBefore, lampAfter: rd.state.ok };
  });
  await S('stairwell landing 3 → the Halcyon (hotel): the keeper walks its round, Late Checkout is posted', async () => {
    const T = window.T; await T.go('stairwell');
    const r = await T.through('p_stair_hotel', 'hotel');
    if (!r.walkable) throw new Error('arrived on an unwalkable tile');
    await T.until(() => [...T.g.creatures.creatures.values()].some((c) => c.zoneKey === 'hotel' && c.sp.key === 'unclaimed'), 60000, 'the Unclaimed');
    await T.until(() => !!T.Q.status('ht_checkout'), 30000, 'Late Checkout offered');
    const c = [...T.g.creatures.creatures.values()].find((c) => c.zoneKey === 'hotel' && c.sp.key === 'unclaimed');
    return { ...r, keeper: [Math.round(c.x), Math.round(c.z)], quest: T.Q.status('ht_checkout'), press: !!T.objs('hotel', (o) => o.key === 'hopper').length };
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
  await page.context().close();
}

// ================================================================ round 29: the hub (src/game/labUnlocks.ts, src/ui/menus/lab/doors.ts, title.ts)
if (!mainOnly) {
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage();
  page.setDefaultTimeout(900000);
  page.on('pageerror', (e) => console.log('  <pageerror>', e.message, (e.stack || '').split('\n')[1] || ''));
  await page.goto(base + '/?notour&labintro=0&hub');
  await step(page, 'hub: a new game has only the lab, the unit room and the airlock; the first contract, paid on the tray, opens the dock and the press', async () => {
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
    // round 32: the first contract is taken for a new operator; its field work done (the main chain does it for real,
    // at the hopper), the unit back: the lab pays on the debrief tray (dollars, points), then the rooms play in
    const C = await import('/src/game/contracts.ts'), M = await import('/src/game/economy/money.ts'), RS = await import('/src/game/research.ts');
    if (C.activeKey() !== 'k1_start') throw new Error('the first contract was not taken: ' + C.activeKey());
    const d0 = M.dollars(), rp0 = RS.researchPoints();
    if (!C.devAchieve()) throw new Error('the contract did not complete');
    // (the hub's own watch may start the tray first: either way it plays once)
    void T.debrief();
    await until(() => T.research.debrief.active, 60000, 'the tray');
    const pieces = T.research.debrief.pieces.length;
    await until(() => !T.research.debrief.active && !C.pendingDebrief(), 180000, 'the tray done');
    const paid = [M.dollars() - d0, RS.researchPoints() - rp0];
    if (paid[0] !== 60 || paid[1] !== 3) throw new Error('not paid: ' + paid.join(' / '));
    if (!L.facOpen('dock') || !L.facOpen('press')) throw new Error('the contract did not open the rooms');
    await until(() => !L.pendingReveal().length && !T.revealing && keys().includes('fac:dock') && keys().includes('fac:press'), 300000, 'the reveal');
    return { start, keys: keys0, paid, pieces, after: L.openRooms().join(), keysAfter: keys().join(), tier: C.currentTier() };
  });
  // round 32: the contract tree on the lattice's fourth deck: tier II offers the easy, the profession and the hard
  // contract; the lever takes one and the other two are barred; the deck's key is on the lab's bar
  await step(page, 'hub: the contract deck offers easy, profession and hard; taking the hard one bars the others', async () => {
    const until = async (fn, ms = 120000, what = '') => { const t = performance.now(); while (!fn()) { if (performance.now() - t > ms) throw new Error('timeout ' + what); await new Promise((r) => setTimeout(r, 250)); } };
    const T = window.__title, C = await import('/src/game/contracts.ts');
    const keys = () => [...document.querySelectorAll('.mr-hud .mr-bar [data-k]')].map((b) => b.dataset.k);
    if (!T.research.actions.some((a) => a.key === 'contracts')) throw new Error('no contracts key: ' + T.research.actions.map((a) => a.key).join());
    T.research.actions.find((a) => a.key === 'contracts').run();
    const lat = T.research.lattice;
    await until(() => lat.active && lat.cur?.key === 'k_field', 60000, 'the deck');
    const tier = lat.cur.nodes.filter((v) => /^k2_/.test(v.n.key));
    if (tier.map((v) => v.n.key).sort().join() !== 'k2_easy,k2_hard,k2_prof' || !tier.every((v) => v.vis === 'open')) throw new Error('tier II: ' + tier.map((v) => v.n.key + ':' + v.vis).join());
    const hard = tier.find((v) => v.n.key === 'k2_hard');
    hard.hot.press(); hard.hot.press();
    await until(() => C.activeKey() === 'k2_hard', 20000, 'taken');
    lat.refresh();
    await until(() => tier.filter((v) => v.vis === 'locked').length === 2, 20000, 'barred');
    const st = Object.fromEntries(['k2_easy', 'k2_prof', 'k2_hard'].map((k) => [k, C.cState(k)]));
    lat.close();
    await until(() => !lat.active, 20000, 'closed');
    return { states: st, pay: C.contract('k2_hard').cash, danger: C.contract('k2_hard').danger, keys: keys().join() };
  });
  await page.context().close();
}

// ================================================================ round 29: the opening film starts, and a held key skips it
if (!mainOnly) {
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
  await page.context().close();
}

await browser.close();
console.log(`${passed} OK` + (mainOnly ? '' : ` of ${EXPECT} expected`));
if (!mainOnly && !failed && passed !== EXPECT) { console.log(`expected ${EXPECT} steps, ran ${passed}`); failed++; }
console.log(failed ? `${failed} step(s) failed` : 'walkthrough complete');
process.exit(failed ? 1 : 0);
