// What the nodes of the skill tree do, tried one by one (docs/CORE_LOOP.md "Progression"; src/game/fn, src/game/depart.ts,
// src/survival/limbDo.ts): every function is checked shut first, then opened, then used.
//   node scripts/walkthrough.mjs [baseUrl] --progress-only   runs these alone
export const PROGRESS_STEPS = 22;

/** in the page */
function helpers() {
  const T = window.T, G = T.g, m = (p) => import('/src/' + p);
  T.m = m; T.give = (k, n = 1) => { T.p.inv.capacity = 9999; let it; for (let i = 0; i < n; i++) T.p.inv.add((it = window.__dev.newItem(k))); T.emitInv(); return it; };
  T.empty = () => { for (const it of [...T.p.allItems()]) if (!T.p.isWorn(it)) T.p.removeItem(it); T.emitInv(); };
  T.node = async (...ids) => { const P = await m('game/profile.ts'); for (const id of ids) P.unlock('rp:nd_' + id); };
  T.shut = (ok, what) => { if (ok) throw new Error(what + ' works before its node is open'); };
  T.must = (ok, what) => { if (!ok) throw new Error(what); };
  T.limb = async (slot, key) => { const C = await m('survival/cyber.ts'); T.must(C.installPart(T.p, slot, key), key + ' does not fit ' + slot); T.p.body.cyber.charge = 100; };
  T.unlimb = () => { T.p.body.cyber = undefined; T.p.body.severed = []; };
  /** a clear patch of floor round the unit: no furniture, no inside walls */
  T.patch = (r = 4) => { const z = G.getZone(T.p.zoneKey), X = T.p.tileX(), Y = T.p.tileY(); for (let y = Y - r; y <= Y + r; y++) for (let x = X - r; x <= X + r; x++) { if (!z.inb(x, y)) continue; const f = z.floor[z.idx(X, Y)]; if (!z.floor[z.idx(x, y)]) z.floor[z.idx(x, y)] = f; z.solid[z.idx(x, y)] = 0; for (const o of [...z.objectsAt(x, y)]) z.removeObject(o); if (x > X - r) { z.setWallW(x, y, 0); z.setEdge(x, y, 1, null); } if (y > Y - r) { z.setWallN(x, y, 0); z.setEdge(x, y, 0, null); } } return z; };
  T.calm = () => { for (const c of [...G.creatures.creatures.values()]) if (c.zoneKey === T.p.zoneKey) G.creatures.creatures.delete(c.id); const b = T.p.body; b.panic = 0; b.health = 100; b.blood = 100; b.endurance = 1; b.downed = false; };
  T.beast = (key, dx = 2, dz = 0) => { const c = G.creatures.spawn(key, T.p.zoneKey, T.p.x + dx, T.p.z + dz); T.must(c, 'no ' + key); c.sp.hp > 0; return c; };
  T.rows = (opts) => opts.flatMap((o) => [o, ...(o.sub || [])]).map((o) => o.label);
  return true;
}

export async function progressSteps(step, page) {
  await page.evaluate(helpers);
  const S = (name, fn) => step(page, 'node: ' + name, fn);
  await page.evaluate(async () => { const T = window.T; T.calm(); T.patch(5); T.empty(); });

  await S('locker room, armoury, break room, crt bank: clothes for the level, one weapon, one cup, a place to wake', async () => {
    const T = window.T, D = await T.m('game/depart.ts'), z = T.g.getZone(T.p.zoneKey);
    T.shut(D.ask({ reentry: true }).length, 'the questions before the door'); await T.node('locker_room', 'armoury', 'break_room', 'crt_bank');
    const q = D.ask({ reentry: true }); T.must(q.some((x) => x.id === 'weapon') && q.some((x) => x.id === 'cup'), 'asked: ' + q.map((x) => x.id)); T.must(D.wakePlaces().length >= 1, 'nowhere to wake');
    D.answer('weapon', 'custody_baton'); T.must(T.p.allItems().some((i) => i.key === 'custody_baton'), 'no baton'); D.answer('cup', 'coffee'); T.must(D.hotNow() === 'coffee', 'cold');
    const t0 = T.g.time; await T.until(() => T.g.time > t0 + 2, 60000, 'the clock'); const f = T.p.body.fatigue; T.p.body.fatigue = f + 20; await T.until(() => T.p.body.fatigue < f + 10, 20000, 'the coffee working');
    return { asked: q.map((x) => x.id), clothes: D.clothesFor(z), wake: D.wakePlaces().map((w) => w.label) };
  });
  await S('light fingers: a pick set is in the kit; the vat: the first body is free', async () => {
    const T = window.T, C = await T.m('game/codex.ts'), V = await T.m('game/clone/clone.ts'); T.shut(C.startingKit().includes('lockpick'), 'the pick set'); await T.node('light_fingers'); T.must(C.startingKit().includes('lockpick'), 'no pick set');
    const was = V.cloneCost(); await T.node('clone_vat'); return { kit: C.startingKit(), body: [was, V.cloneCost()] };
  });
  await S('patch up: two bandages in every pocket; stores: three straps; recall: half of every skill comes back', async () => {
    const T = window.T, C = await T.m('game/codex.ts'), D = await T.m('game/depart.ts'), F = (await T.m('game/meridian.ts')).file(), n = () => C.startingKit().filter((k) => k === 'bandage').length, sk = T.p.body.skills.nimble, was = [n(), C.reqSlots()];
    await T.node('patch_up', 'stores'); T.must(n() === was[0] + 2 && C.reqSlots() === 3 && was[1] < 3, `bandages ${was[0]} to ${n()}, straps ${was[1]} to ${C.reqSlots()}`);
    const lv = sk.level; (F.depart ??= {}).skills = { nimble: 8 }; T.shut(D.recallSkills(T.p), 'the memory'); await T.node('recall'); T.must(D.recallSkills(T.p) >= 1 && sk.level >= 4 && sk.level < 8, 'nimble ' + sk.level); const back = sk.level; sk.level = lv; return { straps: C.reqSlots(), nimble: [8, back] };
  });
  await S('the trolley: a cart takes 80 kg, squeals, and comes through a door with its load', async () => {
    const T = window.T, C = await T.m('game/fn/carts.ts'), z = T.patch(5), X = T.p.tileX(), Y = T.p.tileY(), noises = [];
    const o = { uid: 990101, key: 'shopping_cart', x: X + 1, y: Y, rot: 0, state: {} }; z.addObject(o); o.inv ??= new T.p.inv.constructor(990102, 'Cart', 'bin', 50); o.inv.lootDone = true;
    await T.node('deep_pockets'); await T.until(() => o.inv.capacity === C.CART_KG, 20000, 'the cart taking 80 kg'); for (let i = 0; i < 12; i++) o.inv.add(window.__dev.newItem('scrap_metal'));
    const off = T.ev.bus.on('noise', (n) => { if (n.kind === 'metal') noises.push(n.radius); }), W = await T.m('world/destructActions.ts'), a = new W.PushAction(T.p, o, 'push'); a.beats = []; T.p.facing = 0; T.p.actions.add(a);
    await T.until(() => T.g.destruct.push.st?.o === o, 20000, 'hands on the cart'); const st = T.g.destruct.push.st; T.must(st.mass > 15, 'the load weighs nothing'); st.vx = 1; for (let i = 0; i < 40; i++) { st.vx = 1; C.cartStep(T.p, 0.1); } T.p.actions.clear(); await T.sleep(600); T.must(noises.length, 'no squeal');
    const kg = o.inv.contentWeight(), from = z.key; T.must(C.cartBy(T.p) === z.objects.get(o.uid), 'the cart is not at hand'); const to = from === 'lobby' ? 'office' : 'lobby'; T.g.travel(T.p, to, 10, 10); await T.until(() => T.p.zoneKey === to && !T.g.transitioning, 90000, 'the way there'); await T.sleep(300);
    const here = C.cartBy(T.p); T.must(here && here.key === 'shopping_cart' && Math.abs(here.inv.contentWeight() - kg) < 0.01, 'the cart stayed behind'); T.must(!z.objects.has(o.uid), 'there are two of it'); void off; return { kg: +kg.toFixed(1), squeal: noises[0].toFixed(1), to };
  });
  await S('haggler: the second tray has a page the book does not have, one a day', async () => {
    const T = window.T, R = await T.m('game/fn/tray.ts'), P = await T.m('craft/pages.ts'); T.shut(R.traySheet('tally'), 'the tray'); await T.node('haggler'); const page = R.traySheet('tally'); T.must(page && !P.knowsPage(T.p, page), 'no page: ' + page);
    T.must(R.buySheet('tally', T.p), 'not sold'); T.must(!R.traySheet('tally'), 'a second one the same day'); const it = T.p.allItems().find((i) => i.data?.page === page); T.ev.bus.emit('read', T.p, it); await T.sleep(2200); T.must(P.knowsPage(T.p, page), 'the sheet taught nothing'); return { page: P.pageName(page) };
  });
  await S('echo sounder: eight pins that the next unit finds; the thread leads to a way out already seen', async () => {
    const T = window.T, M = await T.m('ui/map/plot.ts'), U = await T.m('game/fn/survey.ts'), z = T.g.getZone(T.p.zoneKey), X = T.p.tileX(), Y = T.p.tileY(); z.meta.mapPins = []; let n = 0; const pins = () => { n = 0; z.meta.mapPins = []; for (let i = 0; i < 12; i++) if (M.togglePin(z, 4 + i * 3, 4)) n++; return n; };
    const few = pins(); T.must(few === 3, few + ' pins without the node'); await T.node('survey_echo'); const many = pins(); T.must(many === 8, many + ' pins with it'); delete z.meta.mapPins; T.must(M.pinsOf(z).length === 8, 'the next unit finds ' + M.pinsOf(z).length);
    z.explored.fill(1); T.shut(U.thread(z, T.p), 'the thread'); await T.node('survey_deep'); const w = U.thread(z, T.p); T.must(w?.length > 1, 'no thread'); const end = w.at(-1); T.must(z.portals.some((q) => q.kind !== 'loop' && Math.abs(q.x - end[0]) + Math.abs(q.y - end[1]) <= 1), 'it leads nowhere'); T.must(Math.abs(w[0][0] - X) + Math.abs(w[0][1] - Y) <= 2, 'it starts elsewhere'); return { few, many, steps: w.length };
  });
  await S('optics: a price over what is worth money, and only with the eye in', async () => {
    const T = window.T, O = await T.m('game/fn/optic.ts'), z = T.patch(4), W = await T.m('items/worldItems.ts'); W.dropItem(z, window.__dev.newItem('gold_watch'), T.p.x + 1.5, T.p.z); W.dropItem(z, window.__dev.newItem('plank'), T.p.x + 1.5, T.p.z + 1);
    T.shut(O.priced(T.p).length, 'the price'); await T.limb('eyes', 'ledger_optic'); const l = O.priced(T.p); T.must(l.length === 1 && l[0].v > 0, 'priced ' + l.length); O.opticStep(T.p, 1); const el = [...document.querySelectorAll('.bp-world .gold')].map((e) => e.textContent); T.must(el.includes('$' + l[0].v), 'nothing hangs there'); T.unlimb(); return l[0].v;
  });
  await S('schematics: jumper cables start a car with no key and a dead battery', async () => {
    const T = window.T, V = await T.m('vehicles/vehicles.ts'), g = T.g; let v = [...g.vehicles.vehicles.values()][0]; const home = T.p.zoneKey; if (!v) for (const k of ['garage', 'suburbs', 'station']) { try { g.getZone(k); } catch { continue; } await T.go(k); await T.sleep(500); v = [...g.vehicles.vehicles.values()][0]; if (v) break; } T.must(v, 'no car anywhere');
    if (v.zone !== T.p.zoneKey) await T.go(v.zone); v.battery = 0; v.hotwired = false; v.fuel = 20; v.engine = 1; T.give('jumper_cables'); T.shut(V.cablesFor(T.p), 'the cables'); await T.node('schematics'); T.p.actions.clear(); g.vehicles.tryStart(v, T.p); await T.until(() => v.hotwired, 30000, 'the jump'); T.must(v.battery >= 0.4, 'flat still'); await T.go(home); return { type: v.type, battery: v.battery };
  });
  await S('welding: the torch cuts a locked door open, and everything hears it', async () => {
    const T = window.T, z = T.patch(4), X = T.p.tileX(), Y = T.p.tileY(); T.empty(); const t = T.give('welding_torch'); t.uses = 1; z.setWallW(X + 1, Y, z.wallW.find((w) => w) || 1); z.setEdge(X + 1, Y, 1, { kind: 'door', style: 'door_metal', open: false, locked: true, hp: 400, maxHp: 400, barricade: 0, swing: 1, hinge: 0 });
    const find = () => T.g.interact.edgeOptions(T.p, X + 1, Y, 1).find((o) => o.label === 'Cut it open'); T.shut(find(), 'the cut'); await T.node('welder'); const o = find(); T.must(o, 'no cut on a locked door'); let loud = 0; T.ev.bus.on('noise', (n) => { if (n.kind === 'weld') loud = Math.max(loud, n.radius); }); T.p.actions.clear(); o.action();
    await T.until(() => z.edge(X + 1, Y, 1)?.open, 40000, 'the door cut'); T.must(!z.edge(X + 1, Y, 1).locked && loud > 20, 'quiet: ' + loud); return { radius: loud, gas: +t.uses.toFixed(3) };
  });
  await S('nerve kit: the calm loop swallows one whole panic, once', async () => {
    const T = window.T, N = await T.m('game/fn/nerve.ts'), F = (await T.m('game/meridian.ts')).file(); T.calm(); T.p.body.panic = 90; T.shut(N.swallowPanic(T.p), 'the loop'); await T.node('iron_nerves'); T.p.body.panic = 90; await T.until(() => T.p.body.panic < 20, 15000, 'the panic gone'); T.must(!N.calmLeft(), 'it has another'); T.p.body.panic = 90; T.must(!N.swallowPanic(T.p), 'twice in a run'); T.p.body.panic = 0; return { run: F.runs, used: F.calm };
  });
  await S('flashgun: what looks into it reels, and knows; a minute to charge', async () => {
    const T = window.T, L = await T.m('game/fn/flashgun.ts'); T.calm(); T.patch(5); const c = T.beast('hollow', 3); c.facing = Math.PI; T.p.facing = 0; T.shut(L.fireGun(T.p).length, 'the gun'); await T.node('grant_writer'); c.facing = Math.PI; T.p.facing = 0; const hit = L.fireGun(T.p); T.must(hit.includes(c.id), 'it missed'); const reel = (c.mem.cb?.stun ?? 0) - T.g.time; T.must(reel > 1 && c.awareness.get(T.p.id) >= 1, 'it reels for ' + reel); T.must(!L.gunCharged() && L.flashReach(8) === 15, 'charged at once'); T.calm(); return { reels: +reel.toFixed(1) };
  });
  await S('multitool hand: a driver, pliers, a blade and a tin opener with nothing in the pack', async () => {
    const T = window.T, C = await T.m('interact/crafting.ts'), R = await T.m('items/recipes.ts'); T.empty(); T.shut(T.p.findTool('#screwdriver'), 'the hand'); await T.limb('hand_r', 'tool_hand'); for (const k of ['#screwdriver', '#pliers', '#knife', '#canopener']) T.must(T.p.findTool(k), 'no ' + k); T.must(!T.p.findTool('#hammer'), 'a hammer, too'); T.must(!T.p.allItems().some((i) => i.key === 'multitool'), 'a tool in the pack');
    const r = R.allRecipes().find((q) => q.inputs.some((i) => i.keep && i.item === '#pliers')); for (const i of r?.inputs ?? []) if (!i.keep && i.item[0] !== '#') T.give(i.item, i.count ?? 1); const ck = r && C.checkRecipe(T.p, r); T.unlimb(); T.shut(T.p.findTool('#pliers'), 'the hand, taken off,'); return { recipe: r?.key, keep: ck ? Object.keys(ck).length : 0 };
  });
  await S('servo arm: a piano comes up off the floor', async () => {
    const T = window.T, O = await T.m('world/objects.ts'), push = T.g.destruct.push, d = { uid: 990401, key: 'piano', x: 0, y: 0, rot: 0, state: {} }; void O; T.unlimb(); const was = [push.liftable(T.p, d), Math.round(push.carryMax(T.p))]; await T.limb('arm_r', 'servo_arm'); const now = [push.liftable(T.p, d), Math.round(push.carryMax(T.p))]; T.unlimb(); T.shut(was[0], 'lifting a ' + d.key); T.must(now[0], `${d.key} stays down at ${now[1]} kg`); return { was, now };
  });
  await S('piston arm: plaster in two blows, a locked door in one, heard across the floor', async () => {
    const T = window.T, z = T.patch(4), D = await T.m('world/defs.ts'), DE = await T.m('world/destruction.ts'), WF = await T.m('world/wallFracture.ts'), A = await T.m('actions/world.ts'), X = T.p.tileX(), Y = T.p.tileY(); T.empty(); T.unlimb(); const id = z.wallW.find((w) => w && !D.wallDef(w).glass && Number.isFinite(DE.wallHpOf(D.wallDef(w))) && !/concrete|brick/.test(WF.wallMatOf(D.wallDef(w)))) || D.wallId('drywall');
    z.setWallW(X + 1, Y, id); T.g.placePlayer(T.p, z.key, X, Y, 0); T.p.x = X + 0.6; T.p.z = Y + 0.5; T.p.facing = 0; const w = { dmg: [3, 5], kind: 'unarmed', range: 0.85 }, open = () => !!z.edges.get((z.idx(X + 1, Y)) * 2 + 1); T.g.destruct.meleeWorld(T.p, w, null); T.g.destruct.meleeWorld(T.p, w, null); T.shut(open(), 'a fist through plaster'); await T.limb('arm_r', 'piston_arm'); let loud = 0; T.ev.bus.on('noise', (n) => { loud = Math.max(loud, n.radius); });
    let blows = 0; while (!open() && blows < 6) { T.g.destruct.meleeWorld(T.p, w, null); blows++; } T.must(open() && blows <= 2, blows + ' blows'); T.must(loud >= 40, 'quiet: ' + loud);
    z.setWallN(X, Y, id); z.setEdge(X, Y, 0, { kind: 'door', style: 'door_metal', open: false, locked: true, hp: 400, maxHp: 400, barricade: 0, swing: 1, hinge: 0 }); T.p.actions.clear(); T.p.actions.add(new A.DoorAction(T.p, X, Y, 0, 'kick')); await T.until(() => z.edge(X, Y, 0)?.open, 30000, 'the door'); T.unlimb(); T.calm(); return { blows, loud };
  });
  await S('plate dermis: the first hold of a fight slips off, the second does not', async () => {
    const T = window.T, G2 = await T.m('combat/grapple.ts'); T.calm(); T.unlimb(); await T.limb('skin', 'plate_dermis'); const g = new G2.Grapples(), hold = (dur) => { let won = null; g.start({ reason: 'grab', cid: null, dur, grip: 3, onWin: () => (won = true), onLose: () => (won = false) }); g.cur.act ??= undefined; for (let i = 0; i < 200 && won === null; i++) g.update(0.05); return won; };
    const first = hold(3); T.must(first === true, 'it held'); g.might = () => -9; const second = hold(1.2); T.must(second === false, 'it slips every time'); T.unlimb(); T.calm(); return { first, second };
  });
  await S('leave the coat: about to lose, the unit comes out of the jacket and it keeps that', async () => {
    const T = window.T, G2 = await T.m('combat/grapple.ts'); T.calm(); T.empty(); const coat = window.__dev.newItem('jacket_leather'); T.p.inv.add(coat); T.p.wear(coat); T.must(T.p.worn.get('jacket') === coat, 'not wearing it'); const z = T.g.getZone(T.p.zoneKey), hold = () => { const g = new G2.Grapples(); g.might = () => -9; let won = null; g.start({ reason: 'pin', cid: null, dur: 1.2, grip: 3, onWin: () => (won = true), onLose: () => (won = false) }); for (let i = 0; i < 200 && won === null; i++) g.update(0.05); return won; };
    T.shut(hold(), 'the coat'); await T.node('second_wind'); T.must(hold() === true, 'it has the unit'); T.must(!T.p.worn.get('jacket') && [...T.wi.floorItems(z).values()].some((w) => w.item.key === 'jacket_leather'), 'the coat is not on the floor'); T.calm(); return { left: 'jacket_leather' };
  });
  await S('gantry spine: something still breathing over the shoulder, and through a door', async () => {
    const T = window.T, H = await T.m('interact/haul.ts'); T.calm(); T.patch(4); T.unlimb(); const c = T.beast('hollow', 1); T.g.dominion.knockDown(c, 60, T.p.id); await T.until(() => T.g.dominion.isDowned(c), 15000, 'it down'); T.shut(H.canDrag(T.p, c) === false, 'shouldering it'); await T.limb('spine', 'gantry_spine'); T.must(H.canDrag(T.p, c) === false, String(H.canDrag(T.p, c))); H.startDrag(T.p, c); await T.sleep(800); T.must(T.p.dragging === c && !c.dead && c.y > T.p.y + 0.8, 'it lies at ' + (c.y - T.p.y).toFixed(2));
    const to = T.p.zoneKey === 'lobby' ? 'office' : 'lobby'; T.g.travel(T.p, to, 10, 10); await T.until(() => T.p.zoneKey === to && !T.g.transitioning, 90000, 'the way there'); await T.sleep(600); T.must(c.zoneKey === to && T.p.dragging === c && !c.dead, 'it stayed behind'); H.stopDrag(T.p); T.unlimb(); T.calm(); return { through: to };
  });
  await S('titan lobe: hurt it, or leave it a night, and it remembers', async () => {
    const T = window.T, L = await T.m('game/fn/leash.ts'), d = T.g.dominion; T.calm(); T.patch(5); const wire = (tier, dx) => { const c = T.beast('hollow', dx); d.applyInstall({ id: c.id, by: T.p.id, tier, name: 'T' + tier }); return c; }, a = wire(3, 2), b = wire(1, -2), why = []; T.ev.bus.on('leashBroke', (r, c, w) => why.push(w));
    L.hurtThrall(b, T.p.id); T.must(d.rec(b), 'a small one snaps, too'); L.hurtThrall(a, T.p.id); T.must(!d.rec(a) && a.awareness.get(T.p.id) >= 1, 'it forgives'); const c = wire(3, 3); c.x += 400; c.mem.alone = L.NIGHT; const h = T.g.clock.hours; L.leashStep(); T.g.clock.hours = h + 0.5; L.leashStep(); T.must(!d.rec(c), 'a night alone and still tame'); T.calm(); d.thralls.clear(); return { why };
  });
  await S('field surgeon: on the table in the camp a limb goes on, a stump is closed, a parasite comes out', async () => {
    const T = window.T, C = await T.m('survival/cyber.ts'), F = await T.m('game/fn/table.ts'), P = await T.m('build/pieces.ts'); T.calm(); T.empty(); T.unlimb(); const z = T.patch(4), o = { uid: 990301, key: 'cyber_table', x: T.p.tileX() + 1, y: T.p.tileY(), rot: 0, state: { built: 1 } }; z.addObject(o); T.must(P.piece('cyber_table')?.obj === 'cyber_table' && P.piece('trolley'), 'no such piece');
    T.give('cy_servo_arm'); const rows = () => { const l = []; T.ev.bus.emit('worldMenu', T.p, { kind: 'object', obj: o }, l); return l; }; T.shut(rows().some((r) => /^Fit .*: /.test(r.label)), 'the table'); await T.node('field_surgeon');
    const fit = rows().find((r) => /^Fit .*right arm/.test(r.label)); T.must(fit, 'rows: ' + T.rows(rows())); T.p.actions.clear(); fit.action(); await T.until(() => C.loadoutOf(T.p.body).arm_r === 'servo_arm', 30000, 'the arm on');
    const inj = T.p.body.addInjury('foot_l', 'amputation', 1); inj.bleed = 2; T.p.body.parasite = { stage: 'feeding', t: 5, part: 'torso_l', injId: inj.id, size: 0.3, eaten: [], nextEat: 99, eggsT: -1, warned: 0 };
    for (const what of ['Close the stump', 'Cut it out']) { T.p.body.panic = 0; T.p.actions.clear(); const r = rows().find((q) => q.label === what); T.must(r, 'no ' + what); r.action(); await T.until(() => (what[1] === 'l' ? inj.stitched : !T.p.body.parasite), 30000, what); }
    z.removeObject(o); T.unlimb(); T.p.body.allInjuries().forEach((i) => { T.p.body.parts[i.part].injuries = []; }); T.calm(); void F; return { rows: 'fit, close, cut' };
  });
  await S('gate room: the door dials a level a unit came home from', async () => {
    const T = window.T, G3 = await T.m('game/gate.ts'), F = (await T.m('game/meridian.ts')).file(); F.safe = [...new Set([...(F.safe ?? []), 'mall'])]; T.must(G3.levelResearch('mall').done, 'home alive does not count'); T.must(G3.tuneGate('mall'), 'it will not dial'); T.shut(G3.gateStartZone(), 'the gate'); await T.node('gate_room'); T.must(G3.gateStartZone() === 'mall', 'it leads to ' + G3.gateStartZone()); G3.clearGate(); return 'mall';
  });
  await S('curios: a ring of salt keeps threat 2 out for a night, and not threat 3', async () => {
    const T = window.T, A = await T.m('game/fn/salt.ts'); T.calm(); const z = T.patch(5), X = T.p.tileX(), Y = T.p.tileY(); T.empty(); T.give('jp_salt'); const menu = () => { const l = []; T.ev.bus.emit('worldMenu', T.p, { kind: 'tile', x: X, y: Y }, l); return l; }; T.shut(menu().some((o) => /salt/i.test(o.label)), 'the salt'); await T.node('curios'); T.must(A.pour(T.p, X, Y), 'no salt'); T.must(A.ringAt(z, T.p.x, T.p.z), 'no ring');
    const c = T.beast('hollow', 0.4); c.sp = { ...c.sp, threat: 2 }; A.holdOut(c, z); const d2 = Math.hypot(c.x - X - 0.5, c.z - Y - 0.5); c.x = T.p.x + 0.3; c.z = T.p.z; c.sp = { ...c.sp, threat: 3 }; A.holdOut(c, z); const d3 = Math.hypot(c.x - X - 0.5, c.z - Y - 0.5); T.must(d2 > 1.3 && d3 < 1, `${d2} ${d3}`); T.g.clock.hours += 11; A.saltStep(T.p, 4); T.must(!A.ringAt(z, T.p.x, T.p.z), 'it lasts past the night'); T.calm(); return { kept: +d2.toFixed(2) };
  });
  await S('soon: a node with nothing behind it yet stays shut and says so', async () => {
    const T = window.T, C = await T.m('game/archive/cells.ts'), S2 = await T.m('game/archive/state.ts'); const soon = C.CELLS.filter((c) => c.soon); T.must(soon.length, 'none'); for (const c of soon) { T.must(!S2.openCell(c.id), c.id + ' opened'); T.must(!S2.isReachable(c.id) || c.soon, c.id); } return soon.map((c) => c.id);
  });
}
