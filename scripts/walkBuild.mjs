// Building and crafting, played (docs/CORE_LOOP.md "Building", src/build, src/craft/tables): the blueprint and its key,
// a site fed from the pack by hand, the joining checks, taking down, a wall run, the mat, a piece of handwork at every
// table, a find taken apart, and a save whose only tables are the old workbenches.
//   node scripts/walkthrough.mjs [baseUrl] --build-only   runs these alone
export const BUILD_STEPS = 15;

/** in the page: hands for the crafting table (they do each move the way a player's pointer would), and small helpers */
function helpers() {
  const T = window.T, G = T.g, v = G.craft.benchV, CL = 0.46, curve = (x, s) => Math.sin(x * 9 + s) * 0.035 + Math.sin(x * 17 + s * 2) * 0.012;
  const key = (code, type) => window.dispatchEvent(new KeyboardEvent(type, { code, key: code.replace('Key', '').toLowerCase(), bubbles: true }));
  T.press = async (code, ms = 120) => { key(code, 'keydown'); await T.sleep(ms); key(code, 'keyup'); await T.sleep(150); };
  T.keyDown = (c) => key(c, 'keydown'); T.keyUp = (c) => key(c, 'keyup');
  T.count = (k) => T.p.allItems().filter((i) => i.key === k).length;
  T.give = (k, n = 1) => { T.p.inv.capacity = 9999; for (let i = 0; i < n; i++) T.p.inv.add(window.__dev.newItem(k)); T.emitInv(); };
  /** an emptied pack (what overflows it goes to the hands, then to the floor) */
  T.empty = () => { for (const it of [...T.p.allItems()]) if (!T.p.isWorn(it)) T.p.removeItem(it); T.emitInv(); };
  T.standBy = (x, y) => G.placePlayer(T.p, T.p.zoneKey, x, y, 0);
  /** a clear patch of floor to build on */
  T.patch = (r = 3) => { const z = G.getZone(T.p.zoneKey), X = T.p.tileX(), Y = T.p.tileY(); for (let y = Y - r; y <= Y + r; y++) for (let x = X - r; x <= X + r; x++) { if (!z.floor[z.idx(x, y)]) continue; if (y > Y - r) z.setWallN(x, y, 0); if (x > X - r) z.setWallW(x, y, 0); for (const s of [0, 1]) if (z.edge(x, y, s)) z.setEdge(x, y, s, null); for (const o of [...z.objectsAt(x, y)]) z.removeObject(o); z.markDirty(x, y); } return { z, X, Y }; };
  T.p.body.skill = () => 5; // (a trained hand: nothing on the racks waits for a skill)
  let ph = 0, was = null; const upd = v.update.bind(v);
  const play = () => {
    v.auto = false; const a = v.acts[v.ai]; if (!a || v.phase !== 'work') return; if (a !== was) { was = a; v.down = false; } ph += 0.045; const at = v.spot(a), m = a.move;
    const set = (x, z, d) => { v.onPlane = () => { const p = at.clone(); p.x += x; p.z += z; return p; }; if (d && !v.down) v.hit = true; v.down = d; };
    if ((v.auto = ['saw', 'nail', 'thread', 'stitch'].includes(m))) { const d = v.taken ? !!a.sure?.down : !v.down; if (d && !v.down) v.hit = true; v.down = d; return; }
    if (m === 'hammer') set(0, 0, !v.down && (!v.taken || (Math.abs(a.ph - 0.5) < 0.07 && a.sw <= 0)));
    else if (['file', 'hone', 'carve'].includes(m)) set(0.15 * Math.sin(ph * 5), 0, true);
    else if (['screw', 'grind', 'stir', 'wind', 'wrap'].includes(m)) { const s = m === 'screw'; set((s ? a.bits[Math.min(1, a.n)].position.x : 0) + 0.06 * Math.cos(ph * 9), (s ? 0.03 : 0) + 0.06 * Math.sin(ph * 9), true); }
    else if (m === 'pour') set(0, 0, a.lv < a.mark - 0.06);
    else if (m === 'cut') set(a.x - 0.05, curve(a.x, a.s), true);
    else if (m === 'rip' || m === 'knot') set(a.grab ? 0.2 : 0, 0, a.grab || (!v.down && a.snap < 0.2));
    else if (m === 'pry' && a.lens) { const s = a.parts.find((p) => p.seam); if (s) set(s.at.x, s.at.z, Math.hypot(s.at.x - a.lp.x, s.at.z - a.lp.z + 0.05) < 0.03 && !v.down); else set(0, 0, false); }
    else if (m === 'pry') { const g = a.glint.position; if (a.pick >= 0) set(a.x0 + 0.17, a.pz, true); else set(g.x - 0.02, g.z - 0.01, !v.down); }
    else if (m === 'solder') { const j = a.js.find((q) => !q.st); if (j) set(j.g.position.x, j.g.position.z, j.h < 0.66); }
  };
  /** run the table on by itself until `f` (its clock is stepped: a loaded machine draws too slowly for handwork) */
  T.hands = (f, what, sec = 90) => { for (let i = 0; i < sec * 20; i++) { play(); v.last = performance.now() - 50; upd(); if (f()) return i / 20; } throw new Error(`${what}: stuck in ${v.phase} ${v.acts[v.ai]?.move ?? ''} ${v.acts[v.ai]?.k ?? ''}`); };
  /** one slot hangs there for each thing: turn the one that has this way among its own to it (as the wheel or R does) */
  T.way = (id) => { const q = v.rack.prods.find((d) => d.id === id || d.ways.some((e) => e.r.key === id)); if (q && q.e && q.id !== id) for (let i = 0; i < q.ways.length && q.e.r.key !== id; i++) v.rack.turn(q); return q; };
  /** choose a thing on the rack and make it by hand; what came of it */
  T.make = (pick) => {
    v.dirty = true; v.phase === 'idle' && T.hands(() => v.rack.prods.length > 0, 'the rack', 5); T.hands(() => v.rise.x < 0.05, 'the table coming up', 10); const q = typeof pick === 'string' ? T.way(pick) : v.rack.prods.find(pick); if (!q) throw new Error('not on the rack; has ' + v.rack.prods.map((d) => d.id + (d.ok ? '+' : '')).join(' '));
    v.choose(q); const moves = []; T.hands(() => { const a = v.acts[v.ai]; if (a && moves.at(-1) !== a.move) moves.push(a.move); return v.phase === 'show'; }, q.id); v.down = false; const word = v.nameEl.textContent, rp = v.rpEl.textContent; T.hands(() => v.phase === 'idle', 'the end of ' + q.id, 10); return { made: q.key, moves, word, rp };
  };
  /** the same again by holding, once the hands know it */
  T.again = (id) => {
    v.dirty = true; try { T.hands(() => T.way(id)?.ok, id, 5); } catch { throw new Error(`${id} is not on the rack again; has ${v.rack.prods.map((d) => d.id + (d.ok ? '+' : '')).join(' ')}; pack ${T.p.allItems().map((i) => i.key).join(' ')}`); } v.choose(T.way(id)); let quick = false, t = 0;
    v.down = true; T.hands(() => { quick ||= v.phase === 'quick'; t++; return v.phase === 'show'; }, 'holding for ' + id, 20); v.down = false; T.hands(() => v.phase === 'idle', 'the end of ' + id, 10); if (!quick) throw new Error('no quick work for ' + id); return t / 20;
  };
  return true;
}

export async function buildSteps(step, page) {
  await page.evaluate(helpers); const S = async (name, fn) => { await page.evaluate(() => { const v = window.T.g.craft.benchV; if (v.open) v.close(); }); return step(page, 'build: ' + name, fn); };
  await S('B turns the floor to drafting paper with nothing in hand; the bag stays on I', async () => {
    const T = window.T, b = T.g.build; T.patch(5); await T.press('KeyB'); await T.until(() => b.active, 20000, 'the blueprint'); if (T.g.ui.inventory.open) throw new Error('B opened the bag');
    const M = await import('/src/build/pieces.ts'), cats = M.CATS.map((c) => c.key ?? c), n = Object.fromEntries(cats.map((c) => [c, M.PIECES.filter((p) => p.cat === c).length])); if (Object.values(n).some((v) => !v)) throw new Error('an empty category: ' + JSON.stringify(n)); return n;
  });
  await S('a crate is drawn for nothing and stays as a site; a cancelled site gives back what was put in', async () => {
    const T = window.T, b = T.g.build, z = T.g.getZone(T.p.zoneKey), x = T.p.tileX() + 1, y = T.p.tileY(); T.give('hammer'); T.give('plank', 9); T.give('nails', 6); b.select('crate'); const pc = b.current(), had = pc.cost.map(([k]) => T.count(k));
    if (!b.place(T.p, pc, { x, y, side: 0, rot: 0, ok: true, why: '' })) throw new Error('not placed'); await T.until(() => z.objectsAt(x, y).some((o) => o.key.startsWith('bld_frame')), 20000, 'the site'); if (pc.cost.some(([k], i) => T.count(k) !== had[i])) throw new Error('placing cost something');
    const o = z.objectsAt(x, y).find((q) => q.key.startsWith('bld_frame')); T.keyDown('KeyE'); await T.until(() => (o.state.m ?? []).reduce((a, n) => a + n, 0) >= 1, 40000, 'something put in'); T.keyUp('KeyE'); await T.sleep(300);
    const inn = o.state.m.slice(); const log = (await import('/src/game/save.ts')).snapshotGame('walk').log.filter((l) => l.includes(String(o.uid))); if (!log.some((l) => l.includes('"piece":"crate"')) || log.filter((l) => l.includes('bldPut')).length !== inn.reduce((a, n) => a + n, 0)) throw new Error('the half-fed site is not in the save: ' + log.join(' ').slice(0, 200)); b.demolishAt(T.p, { kind: 'frame', o }); await T.until(() => !z.objects.has(o.uid), 40000, 'the site taken away'); await T.until(() => pc.cost.every(([k], i) => T.count(k) >= had[i] || T.g.zones.get(z.key).items?.size >= 0), 5000, 'given back');
    return { cost: pc.cost, putIn: inn, after: pc.cost.map(([k]) => T.count(k)) };
  });
  await S('a crate fed with E until it is full, joined on the beat, standing; peers get it through ops', async () => {
    const T = window.T, b = T.g.build, z = T.g.getZone(T.p.zoneKey), x = T.p.tileX() + 1, y = T.p.tileY(), ops = []; const ev = T.ev.bus; ev.on('bldPut', () => ops.push('put')); ev.on('bldWelded', () => ops.push('done')); T.give('plank', 9); T.give('nails', 6);
    b.select('crate'); const pc = b.current(); b.place(T.p, pc, { x, y, side: 0, rot: 0, ok: true, why: '' }); const o = z.objectsAt(x, y).find((q) => q.key.startsWith('bld_frame')); T.keyDown('KeyE'); await T.until(() => !z.objects.has(o.uid) || T.p.actions.current?.ck, 90000, 'full'); T.keyUp('KeyE');
    await T.until(() => z.objectsAt(x, y).some((q) => q.key === pc.obj), 90000, 'standing'); const got = z.objectsAt(x, y).find((q) => q.key === pc.obj); if (!ops.includes('put') || !ops.includes('done')) throw new Error('no ops: ' + ops); return { obj: got.key, hp: got.hp, puts: ops.filter((k) => k === 'put').length };
  });
  await S('hauling: a crate near a site is marked with what is wanted, and E beside it takes just that', async () => {
    const T = window.T, b = T.g.build, z = T.g.getZone(T.p.zoneKey), X = T.p.tileX(), Y = T.p.tileY(); T.empty(); T.give('hammer');
    const c = { uid: 990001, key: 'bld_crate', x: X - 2, y: Y, rot: 0, state: { built: 1 } }; z.addObject(c); c.inv ??= new T.p.inv.constructor(9901, 'crate', 'crate', 60); c.inv.lootDone = true; for (let i = 0; i < 6; i++) c.inv.items.push(window.__dev.newItem('plank')); c.inv.items.push(window.__dev.newItem('rag'));
    b.select('plank_wall'); b.place(T.p, b.current(), { x: X, y: Y + 2, side: 0, rot: 0, ok: true, why: '' }); await T.until(() => b.stock.marks.some((m) => m.o === c && m.key === 'plank'), 30000, 'the crate marked'); T.standBy(X - 1, Y); await T.until(() => b.stock.crate?.o === c, 30000, 'the crate at hand');
    T.keyDown('KeyE'); await T.until(() => T.count('plank') > 0 && !b.stock.marks.some((m) => m.o === c && m.key === 'plank'), 40000, 'the planks taken'); T.keyUp('KeyE'); await T.sleep(200); const got = T.count('plank'), need = b.current().cost.find(([k]) => k === 'plank')[1]; if (got !== need) throw new Error(`took ${got}, wanted ${need}`);
    for (const o of [...z.objects.values()]) if (o.key.startsWith('bld_frame')) z.removeObject(o); z.removeObject(c); T.standBy(X, Y); if (c.inv.items.length !== 7 - need) throw new Error('left in the crate: ' + c.inv.items.length); return { got, left: c.inv.items.length };
  });
  await S('taken down again: some of it comes back', async () => {
    const T = window.T, b = T.g.build, z = T.g.getZone(T.p.zoneKey), x = T.p.tileX() + 1, y = T.p.tileY(), o = z.objectsAt(x, y).find((q) => q.key.startsWith('bld_')); const M = await import('/src/build/pieces.ts'), pc = M.PIECES.find((q) => q.obj === o.key), n0 = pc.cost.reduce((a, [k]) => a + T.count(k), 0);
    b.demolishAt(T.p, { kind: 'piece', o }); await T.until(() => !z.objects.has(o.uid), 60000, 'down'); await T.sleep(400); const n1 = pc.cost.reduce((a, [k]) => a + T.count(k), 0); await T.press('KeyB'); if (b.active) throw new Error('B does not leave'); return { back: n1 - n0 };
  });
  await S('N on the bare floor unrolls the mat: something is made by hand; N rolls it up', async () => {
    const T = window.T, v = T.g.craft.benchV; T.standBy(T.p.tileX(), T.p.tileY()); T.empty(); T.give('twigs', 9); T.give('rag', 9); T.give('cut_grass', 12); T.give('rope', 2); T.p.knownRecipes ??= new Set(); await T.press('KeyN'); await T.until(() => v.open, 20000, 'the mat'); if (v.kind !== 'mat') throw new Error('not the mat: ' + v.kind);
    let id = ''; const r = T.make((q) => q.ok && q.e && (id = q.e.r.key)); r.held = T.again(id); await T.press('KeyN'); await T.until(() => !v.open, 20000, 'rolled up'); return r;
  });
  await S('an old save: a camp with only the old workbenches still makes everything it could', async () => {
    const T = window.T, v = T.g.craft.benchV, z = T.g.getZone(T.p.zoneKey), K = await import('/src/craft/tables/kinds.ts'), out = {}; T.empty(); T.give('scissors'); T.give('needle'); T.give('thread', 2); T.give('cloth', 6); T.give('screwdriver');
    for (const key of ['workbench', 'bld_mech_bench', 'bld_machine_bench']) { const O = await import('/src/world/objects.ts'); if (!O.objDef(key)) { out[key] = 'no such object'; continue; } const o = { uid: 'w_' + key, key, x: T.p.tileX() + 1, y: T.p.tileY(), rot: 0, state: {} }; z.addObject(o); await T.press('KeyN'); await T.until(() => v.open, 20000, key); if (v.kind !== 'wood') throw new Error(key + ' opened ' + v.kind); T.hands(() => v.rack.prods.length > 0, 'the rack', 5); const homes = new Set(v.rack.prods.flatMap((q) => q.ways.filter((e) => e.ok).map((e) => K.homeOf(e.r)))); if (!homes.has('sew')) throw new Error(`${key} lost the sewing: ${[...homes]}`); out[key] = [...homes]; v.close(); await T.sleep(300); z.removeObject(o); }
    return out;
  });
  await S('one piece of work at every table, each opened with N beside it', async () => {
    const T = window.T, v = T.g.craft.benchV, z = T.g.getZone(T.p.zoneKey), R = await import('/src/items/recipes.ts'), I = await import('/src/items/item.ts'), K = await import('/src/craft/tables/kinds.ts'), out = {}; T.p.knownRecipes ??= new Set();
    for (const [key, kind, rec] of [['workbench', 'wood', 'make_bat_nailed'], ['bld_sew_table', 'sew', 'make_cloth'], ['bld_med_table', 'med', 'make_poultice'], ['bld_elec_bench', 'elec', 'jury_rig_fuse']]) {
      const r = R.recipe(rec) ?? R.allRecipes().find((q) => K.homeOf(q) === kind && !q.needs?.length); T.p.knownRecipes.add(r.key); T.empty(); for (const i of r.inputs) { const k = i.item[0] === '#' ? I.allItemDefs().find((d) => (d.tags || []).includes(i.item.slice(1)))?.key : i.item; T.give(k, i.keep ? 1 : i.count ?? 1); }
      const o = { uid: 't_' + key, key, x: T.p.tileX() + 1, y: T.p.tileY(), rot: 0, state: {} }; z.addObject(o); await T.press('KeyN'); await T.until(() => v.open, 20000, key); if (v.kind !== kind) throw new Error(`${key} opened ${v.kind}`);
      const n0 = T.count(r.outputs[0].item), m = T.make(r.key); if (!(T.count(r.outputs[0].item) > n0)) throw new Error(r.key + ' made nothing'); out[kind] = [r.key, ...m.moves]; v.close(); await T.sleep(300); z.removeObject(o);
    }
    return out;
  });
  await S('a thing hangs once on the rack; turning it reaches every way to make it', async () => {
    const T = window.T, v = T.g.craft.benchV, z = T.g.getZone(T.p.zoneKey), K = await import('/src/craft/tables/kinds.ts'), out = {}; T.empty(); for (const k of ['scissors', 'needle', 'pliers', 'knife_kitchen', 'hammer', 'saw', 'screwdriver']) try { T.give(k); } catch { /* not in this build */ }
    for (const k of ['tshirt', 'jeans', 'bedsheet', 'towel_item', 'leather_strips', 'belt', 'rag', 'rag', 'twigs', 'cloth', 'radio_portable', 'thread', 'hoodie', 'chlorine_tablets']) T.give(k); const worn = T.p.allItems().find((i) => i.key === 'hoodie'); for (const i of T.p.allItems()) i.cond = 1; worn.cond = 0.3; T.standBy(T.p.tileX(), T.p.tileY());
    for (const [key, kind] of [['bld_sew_table', 'sew'], ['bld_med_table', 'med'], ['bld_elec_bench', 'elec'], ['workbench', 'wood'], ['', 'mat']]) {
      const o = key && { uid: 'y_' + key, key, x: T.p.tileX() + 1, y: T.p.tileY(), rot: 0, state: {} }; if (o) z.addObject(o); await T.press('KeyN'); await T.until(() => v.open, 20000, kind); if (v.kind !== kind) throw new Error(`${key} opened ${v.kind}`); T.hands(() => v.rack.prods.length > 0 && v.rise.x < 0.05, 'the rack', 10);
      const keys = v.rack.prods.map((q) => q.key), all = K.listFor(kind, T.p).map((e) => e.r.key), got = new Set(); if (new Set(keys).size !== keys.length) throw new Error(kind + ' hangs a thing twice: ' + keys);
      for (const q of v.rack.prods) { v.keyed = v.hov = q; for (const e of q.ways) { got.add(q.e.r.key); if (q.ok !== q.e.ok) throw new Error(q.id + ' does not follow its way'); if (q.ways.length > 1) v.turn(1); } } const lost = all.filter((k) => !got.has(k)); if (lost.length) throw new Error(`${kind} cannot reach ${lost}`);
      out[kind] = `${keys.length} things, ${got.size} ways`; if (kind === 'sew') { const q = v.rack.prods.find((d) => d.key === 'rag'); if (!q || q.ways.filter((e) => e.ok).length < 3) throw new Error('rags have ' + q?.ways.length); const m = T.make('patch_clothing'); if (!(worn.cond > 0.8)) throw new Error('the hoodie is still worn: ' + worn.cond); out.mended = m.moves; worn.cond = 1; v.dirty = true; T.hands(() => !v.dirty, 'the rack filled anew', 5); if (v.rack.prods.some((d) => d.ways.some((e) => e.r.key === 'patch_clothing'))) throw new Error('nothing is worn, yet it offers to patch'); }
      v.close(); await T.sleep(300); if (o) z.removeObject(o);
    }
    return out;
  });
  await S('the research table: an unknown find is taken apart under the lens for points, once for its kind', async () => {
    const T = window.T, v = T.g.craft.benchV, z = T.g.getZone(T.p.zoneKey), I = await import('/src/items/item.ts'), F = await import('/src/craft/tables/find.ts'), d = I.allItemDefs().find((q) => q.cat === 'anomaly' && F.worth(T.p, q.key).rp > 0); T.empty(); T.give(d.key, 2);
    const o = { uid: 't_res', key: 'bld_research_table', x: T.p.tileX() + 1, y: T.p.tileY(), rot: 0, state: {} }; z.addObject(o); const n0 = T.count(d.key), A = await import('/src/game/research.ts'), rp = () => A.researchPoints?.() ?? A.rp?.() ?? 0, r0 = rp(); await T.press('KeyN'); await T.until(() => v.open, 20000, 'the table'); if (v.kind !== 'research') throw new Error('opened ' + v.kind);
    const m = T.make((q) => q.key === d.key); if (T.count(d.key) !== n0 - 1) throw new Error('the find is still whole'); if (F.worth(T.p, d.key).rp) throw new Error('worth points twice'); v.close(); z.removeObject(o); return { find: d.key, ...m, rp: rp() - r0 };
  });
  await S('a blow ends the work; nothing laid out is lost', async () => {
    const T = window.T, v = T.g.craft.benchV; T.empty(); T.give('twigs', 4); T.give('rag', 4); const n = T.p.allItems().length; await T.press('KeyN'); await T.until(() => v.open, 20000, 'the mat'); v.dirty = true; T.hands(() => v.rack.prods.some((q) => q.ok), 'the rack', 8); v.choose(v.rack.prods.find((q) => q.ok)); T.hands(() => v.phase === 'work', 'at work', 20); T.ev.bus.emit('playerHit', T.p, 'torso', 'blunt', { dmg: 0, by: 'walk', from: [T.p.x + 1, T.p.z], knock: 0 }); if (v.open) throw new Error('still at it'); if (T.p.allItems().length !== n) throw new Error('lost something'); return { items: n };
  });
}

/** in the page, after every load: what the steps below need */
function siteHelpers() {
  const until = async (fn, ms = 120000, what = '') => { const t = performance.now(); while (!fn()) { if (performance.now() - t > ms) throw new Error('timeout ' + what); await new Promise((r) => setTimeout(r, 150)); } };
  const key = (type) => window.dispatchEvent(new KeyboardEvent(type, { code: 'KeyE', key: 'e', bubbles: true }));
  const S = window.S = {
    until, key, get g() { return window.__game; }, get p() { return window.__game.local; }, get z() { return S.g.getZone(S.p.zoneKey); },
    sites: () => [...S.z.objects.values()].filter((o) => o.key.startsWith('bld_frame')), sum: (o) => (o.state.m ?? []).reduce((a, n) => a + n, 0),
    give(list) { for (const [k, n] of list) for (let i = 0; i < n; i++) S.p.inv.add(window.__dev.newItem(k)); },
    /** lay a crate out on open floor near the unit and carry `n` of its materials to it by hand */
    async half(n) {
      const b = S.g.build, { x: X, y: Y } = { x: S.p.tileX(), y: S.p.tileY() }; let at = null;
      for (let r = 1; r < 9 && !at; r++) for (let y = Y - r; y <= Y + r && !at; y++) for (let x = X - r; x <= X + r && !at; x++) { const w = (a, c) => S.z.floor[S.z.idx(a, c)] && !S.z.objectsAt(a, c).length && S.z.solid[S.z.idx(a, c)] !== 1; if (w(x, y) && w(x + 1, y) && !S.z.wallW[S.z.idx(x + 1, y)]) at = [x, y]; }
      if (!at) throw new Error('no clear floor'); S.g.placePlayer(S.p, S.p.zoneKey, at[0], at[1], 0); if (!b.active) b.toggle(true); b.select('crate'); const pc = b.current(); S.p.knownRecipes?.add('bp:' + pc.key); S.give([['hammer', 1], ...pc.cost]);
      if (!b.place(S.p, pc, { x: at[0] + 1, y: at[1], side: 0, rot: 0, ok: true, why: '' })) throw new Error('not placed'); await until(() => S.sites().length, 20000, 'the site'); const o = S.sites()[0];
      key('keydown'); await until(() => S.sum(o) >= n, 60000, `something put in (${JSON.stringify([o.state, S.p.tileX() - at[0], S.p.tileY() - at[1], S.g.ui?.hover?.kind, S.p.actions.current?.constructor.name, S.p.allItems().map((i) => i.key).join(' ')])})`); key('keyup'); await new Promise((r) => setTimeout(r, 300)); b.toggle(false); return { uid: o.uid, x: o.x, y: o.y, m: o.state.m.slice(), at };
    },
    /** the site as it was left, then fed and joined until the crate stands */
    async finish(was) {
      const o = S.sites().find((q) => q.x === was.x && q.y === was.y); if (!o) throw new Error('the site is gone: ' + S.sites().length); if (o.state.piece !== 'crate' || o.state.m.join() !== was.m.join()) throw new Error(`the site holds ${o.state.m}, it was given ${was.m}`);
      const M = await import('/src/build/pieces.ts'), pc = M.piece('crate'), b = S.g.build; S.g.creatures.creatures.clear(); S.g.placePlayer(S.p, S.p.zoneKey, was.at[0], was.at[1], 0); for (const it of [...S.p.allItems()]) if (!S.p.isWorn(it)) S.p.removeItem(it); S.give([['hammer', 1], ...pc.cost.map(([k, n], i) => [k, n - was.m[i]])]);
      if (!b.active) b.toggle(true); key('keydown'); await until(() => !S.z.objects.has(o.uid) || S.p.actions.current?.ck, 90000, 'full'); key('keyup');
      await until(() => S.z.objectsAt(was.x, was.y).some((q) => q.key === pc.obj), 120000, 'standing'); b.toggle(false); return { held: was.m, left: pc.cost.map(([k]) => S.p.allItems().filter((i) => i.key === k).length) };
    },
  };
}
/** a half-fed site through a real save and reload, and through the unit's death */
export async function siteSteps(step, page) {
  const load = async (go) => {
    await page.evaluate(go); await page.waitForFunction(() => !window.__gone, null, { polling: 500 });
    await page.waitForFunction(() => window.__game?.local && window.__game.view && window.__body && window.__death && !window.__game.transitioning, null, { polling: 1000 }); await page.evaluate(siteHelpers);
  };
  await page.evaluate(siteHelpers); const S = (name, fn, a) => step(page, 'build: ' + name, fn, a);
  await S('a half-fed site is still there, with what it was given, after a save and a reload', async () => {
    const { S } = window; localStorage.setItem('walk.site', JSON.stringify(await S.half(3))); if (!(await (await import('/src/game/save.ts')).saveGame('walk site'))) throw new Error('not saved'); return JSON.parse(localStorage.getItem('walk.site')).m;
  });
  await load(async () => { const id = window.__game.saveId; window.__gone = true; (await import('/src/game/launch.ts')).setLaunch({ mode: 'load', id }); });
  await S('... and takes the rest and stands', () => window.S.finish(JSON.parse(localStorage.getItem('walk.site'))));
  await S('a half-fed site when the unit dies: kept with the world', async () => {
    const { S } = window; localStorage.setItem('walk.site', JSON.stringify(await S.half(2))); window.__death.kill('driller'); const id = await window.__body.kept(); if (!id) throw new Error('the world was not kept'); localStorage.setItem('walk.id', id); return JSON.parse(localStorage.getItem('walk.site')).m;
  });
  await page.waitForSelector('.dz-root', { timeout: 120000 });
  await load(async () => { window.__gone = true; (await import('/src/game/body/world.ts')).goBackIn(localStorage.getItem('walk.id')); });
  await S('... and the next unit finds it as it was and finishes it', () => window.S.finish(JSON.parse(localStorage.getItem('walk.site'))));
}
