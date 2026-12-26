// The Archive's check (round 40): the cells (src/game/archive/cells.ts) held against the game's own registries, in Node.
//   node scripts/archivecheck.mjs            problems, the counts, what it all costs and pays
//   node scripts/archivecheck.mjs --list     every cell by wing
// Every link names a cell and goes both ways; every cell can be reached from the first room; every research node of the
// game sits in exactly one cell (or is free, or dropped on purpose) and every key named exists; every room of the lab
// has its cell; every inhabitant with a zone or a script of its own has a file. Then the rules, played: a first run.
// Round 50, what a node hands over (src/game/archive/gives.ts): no node with only a number; no recipe and no piece without
// a way to it; nothing a node, a sheet or a find asks for that lies deeper than whoever has it can go (the levels are
// built in node for that, with two seeds: half a minute; --quick leaves it out).
import { createServer } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

// ---------------------------------------------------------------- minimal DOM shims
const ctx2d = new Proxy({}, { get: (t, k) => (k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : k === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) : k === 'measureText' ? () => ({ width: 8 }) : /Gradient|Pattern/.test(String(k)) ? () => ({ addColorStop() {} }) : t[k] ?? (() => undefined)), set: (t, k, v) => { t[k] = v; return true; } });
const fakeEl = () => ({ style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, appendChild() {}, append() {}, addEventListener() {}, setAttribute() {}, querySelector: () => null, querySelectorAll: () => [], remove() {} });
const fakeCanvas = () => ({ ...fakeEl(), width: 256, height: 256, getContext: () => ctx2d, toDataURL: () => '' });
globalThis.window = globalThis;
globalThis.document = { createElement: (t) => (t === 'canvas' ? fakeCanvas() : fakeEl()), createElementNS: () => fakeCanvas(), getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, body: fakeEl(), head: fakeEl(), documentElement: fakeEl() };
globalThis.ImageData = class { constructor(d, w, h) { this.data = d; this.width = w; this.height = h; } };
globalThis.addEventListener = () => {};
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.location = { search: '', href: 'http://node/', hostname: 'node' };
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
if (!globalThis.navigator) globalThis.navigator = { userAgent: 'node' };
globalThis.requestAnimationFrame = () => 0;

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
const bad = [];
const P = (m) => bad.push(m);
const load = (f) => server.ssrLoadModule(f);
try {
  const ow = console.warn; console.warn = () => {};
  await (await load('/src/content/index.ts')).registerContent();
  await load('/src/world/zones.ts');
  // the modules that register research nodes of their own
  for (const m of ['/src/game/unitTree.ts', '/src/game/clone/clone.ts', '/src/ui/menus/lab/stations.ts', '/src/craft/knowledge.ts', '/src/cook/recipes.ts', '/src/build/kit2.ts', '/src/build/gather.ts', '/src/build/firstCamp.ts', '/src/dominion/brains.ts']) await load(m);
  const [C, S, R, U, L, reg, prof] = [await load('/src/game/archive/cells.ts'), await load('/src/game/archive/index.ts'), await load('/src/game/research.ts'), await load('/src/game/unitTree.ts'), await load('/src/game/labUnlocks.ts'), await load('/src/creatures/registry.ts'), await load('/src/game/profile.ts')];
  const { CELLS, cell, START } = C;
  U.syncTree();
  const { paySlip } = await load('/src/game/payslip.ts');
  console.warn = ow;

  // ---------------------------------------------------------------- the graph
  const ids = new Set();
  for (const c of CELLS) {
    if (ids.has(c.id)) P(`${c.id}: two cells by this id`);
    ids.add(c.id);
    if (!c.title || !c.line || !c.scene) P(`${c.id}: no title, line or scene`);
    if (c.line.length > 72) P(`${c.id}: its line is ${c.line.length} characters long`);
    if (!c.links.length) P(`${c.id}: no links`);
    for (const l of c.links) { const o = cell(l); if (!o) P(`${c.id}: links to ${l}, no such cell`); else if (!o.links.includes(c.id)) P(`${c.id} -> ${l} goes one way`); }
    if (c.kind === 'upgrade' && c.id !== START && !(c.rp > 0)) P(`${c.id}: no price`);
    if (c.kind === 'upgrade' && !c.keys.length) P(`${c.id}: opens nothing`);
    if (c.kind === 'quest' && !(c.goal > 0 && (c.reward.cash > 0 || c.reward.rp > 0))) P(`${c.id}: no goal or no pay`);
  }
  const reach = (skip = new Set()) => { const seen = new Set([START]), q = [START]; while (q.length) for (const l of cell(q.pop()).links) if (!seen.has(l) && !skip.has(l) && cell(l)) { seen.add(l); q.push(l); } return seen; };
  const all = reach();
  for (const c of CELLS) if (!all.has(c.id)) P(`${c.id}: cannot be reached from the first room`);
  // upgrades and quests must not hang on meeting one inhabitant
  const noBeasts = reach(new Set(CELLS.filter((c) => c.kind === 'creature').map((c) => c.id)));
  for (const c of CELLS) if (c.kind !== 'creature' && !noBeasts.has(c.id)) P(`${c.id}: only reachable through a creature`);
  const depth = new Map([[START, 0]]); { const q = [START]; while (q.length) { const a = q.shift(); for (const l of cell(a).links) if (!depth.has(l) && cell(l).kind !== 'creature') { depth.set(l, depth.get(a) + 1); q.push(l); } } }
  const edges = CELLS.reduce((n, c) => n + c.links.length, 0) / 2;
  const cross = CELLS.reduce((n, c) => n + c.links.filter((l) => cell(l).wing !== c.wing).length, 0) / 2;
  const first = cell(START).links;
  const TR = await load('/src/game/archive/tree.ts');
  if (first.length !== TR.HEADS.size) P(`the first room has ${first.length} neighbours, ${TR.HEADS.size} branches start`);
  { const at = new Map(); for (const [id, s] of TR.AT) { const k = `${s.b}|${s.x}|${s.y}`; if (at.has(k)) P(`${id} and ${at.get(k)} stand in one place`); at.set(k, id); for (const u of TR.UP.get(id) ?? []) { const q = TR.AT.get(u); if (q.b === s.b && q.y >= s.y) P(`${id} does not stand under ${u}`); } } for (const c of CELLS) if (!TR.AT.has(c.id)) P(`${c.id} has no place on the tree`); }

  // ---------------------------------------------------------------- the old nodes
  const nodes = R.researchNodes(), holder = new Map();
  for (const c of CELLS) for (const k of c.keys) { if (holder.has(k)) P(`${k}: in two cells, ${holder.get(k)} and ${c.id}`); holder.set(k, c.id); if (!R.researchNode(k) && k !== 'cyber:scrap_arm' && k !== 'nd_' + c.id) P(`${c.id}: names ${k}, no such research node`); }
  const dropped = new Set(C.DROPPED_KEYS), orphans = nodes.filter((n) => !holder.has(n.key) && !dropped.has(n.key));
  for (const n of orphans) P(`${n.key} (${n.branch}, ${n.title}): in no cell`);

  // ---------------------------------------------------------------- what a node hands over
  const GV = await load('/src/game/archive/gives.ts'), RE = await load('/src/items/recipes.ts'), PI = await load('/src/build/pieces.ts'), BP = await load('/src/build/blueprints.ts'), IT = await load('/src/items/item.ts'), CO = await load('/src/game/codex.ts'), DI = await load('/src/cook/recipes.ts');
  const src = (function walk(d) { return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.ts$/.test(e.name) ? [fs.readFileSync(path.join(d, e.name), 'utf8')] : [])); })('src').join('\n');
  const soon = CELLS.filter((c) => c.kind === 'upgrade' && c.soon), GG = GV.GIVES;
  for (const c of CELLS) if (c.kind === 'upgrade') {
    const g = GG[c.id]; if (!g) { P(`${c.id}: nothing says what it gives`); continue; }
    if (c.id === START || g.soon) continue;
    if (/%|\b\d+ (percent|per cent)\b/.test(g.say + c.line)) P(`${c.id}: speaks of a percentage`);
    if (!g.rec && !g.pcs && !g.tool && !g.fn && !g.by) P(`${c.id}: gives nothing but numbers`);
    for (const k of (g.by ?? '').split(' ').filter(Boolean)) if (!c.keys.includes(k)) P(`${c.id}: ${k} is not one of its keys`);
    if (g.fn && !new RegExp(`((hasNode|nodeOpen|doing)\\(|limbDoes\\([a-z.]+, )'${c.id}'\\)`).test(src)) P(`${c.id}: its function is asked for nowhere (hasNode('${c.id}'))`);
    for (const k of GV.recOf(c.id)) if (!RE.recipe(k)) P(`${c.id}: ${k}, no such recipe`);
    for (const k of GV.dishesOf(c.id)) { if (!DI.RECIPES.some((d) => d.node === k)) P(`${c.id}: ${k} is no dish's node`); if (!c.keys.includes(k)) P(`${c.id}: does not hold the key of the dish ${k}`); }
    for (const k of GV.piecesOf(c.id)) if (!PI.piece(k)) P(`${c.id}: ${k}, no such piece`);
    for (const k of GV.toolsOf(c.id)) if (!CO.TOOLS[k]) P(`${c.id}: ${k}, no such tool`);
  }
  for (const id of Object.keys(GG)) if (!cell(id)) P(`${id}: gives something and is no cell`);
  for (const k of [...GV.FIRST, ...GV.SHEETS, ...GV.FINDS.map((f) => f[0])]) if (!RE.recipe(k)) P(`${k}: in the book and no such recipe`);
  for (const [k, f] of GV.FINDS) if (!IT.hasItemDef(f)) P(`${k}: learned from ${f}, no such thing`);
  const way = { first: 0, hand: 0, node: 0, find: 0, sheet: 0 };
  for (const r of RE.allRecipes()) { const w = GV.waysTo(r.key, r.discover); if (!w.length) P(`${r.key}: no way to learn it`); else way[w[0]]++; if (r.learned !== (w[0] !== 'first' && w[0] !== 'hand' && !!w.length)) P(`${r.key}: gated ${r.learned}, and its ways are ${w}`); }
  const pway = {}; for (const pc of PI.PIECES) { const w = BP.pieceWays(pc.key); if (!w.length) P(`piece ${pc.key}: no way to learn it`); else pway[w[0]] = (pway[w[0]] ?? 0) + 1; }

  // ---------------------------------------------------------------- nothing deeper than its reach
  if (!process.argv.includes('--quick')) {
    const q = console.warn; console.warn = () => {};
    const GM = await load('/src/game/G.ts'); GM.setGame({ ctxHooks: [], sys: [] }); BP.wireBlueprints(); GM.setGame(null);
    for (const m of ['/src/build/gather.ts', '/src/game/economy/homestead.ts', '/src/game/debt/hopperPlace.ts', '/src/world/anomalies/place.ts']) await load(m);
    const FA = await load('/src/items/factory.ts'), WG = await load('/src/world/worldGraph.ts'), WI = await load('/src/items/worldItems.ts'), items = IT.allItemDefs(), seeds = [11, 1337], at = new Map();
    for (const sp of WG.allZoneSpecs()) {
      const n = {}, d = sp.depth ?? 0, one = (k) => { n[k] = (n[k] ?? 0) + 1; };
      for (const seed of seeds) {
        let z; try { z = WG.generateZone(sp.key, seed); } catch { continue; }
        for (const o of z.objects.values()) { one(o.key); if (o.inv) { if (!o.inv.lootDone && o.inv.loot) try { FA.fillLoot(o.inv, z.seed, z.roomAt(o.x, o.y)?.lootMul ?? 1); } catch { /* a container that fills at run time */ } for (const it of o.inv.items) one(it.key); } }
        for (const w of WI.floorItems(z).values()) one(w.item.key);
      }
      for (const k in n) if (n[k] / seeds.length >= 0.5) at.set(k, Math.min(at.get(k) ?? 9, d));
    }
    console.warn = q;
    // had by hand, by picking or from an animal (the moon is down any hole in the floor): the depth it can be had at (src/craft/handOps.ts, src/game/economy/homestead.ts)
    for (const [k, d] of Object.entries({ chair_leg: 0, rag: 0, cloth_strips: 0, plank: 0, stone: 0, leather_strips: 1, wallpaper_ear: 0, carpet_morel: 0, lamp_moss: 0, almond_burr: 1, bluecap: 1, hush_mint: 1, ceiling_truffle: 1, cut_grass: 1, grub_silk: 0, hen_down: 1, pallid_egg: 1, bird_meat_raw: 1, pigeon_tallow: 2, organ_offal: 0, organ_heart: 0, organ_liver: 0, dreamlily_bloom: 1, puffball: 1, strip_cress: 1, exit_pepper: 2, meat_raw: 0, bone: 0, seeds_cotton: 1, seeds_pepper: 1, honeycomb: 0, royal_jelly: 0, honey_wax: 0, moon_meat: 2, moon_milk: 2 })) at.set(k, Math.min(at.get(k) ?? 9, d));
    const byTag = (t) => Math.min(9, ...items.filter((i) => (i.tags ?? []).includes(t)).map((i) => at.get(i.key) ?? 9)), need = (k) => (k.startsWith('#') ? byTag(k.slice(1)) : at.get(k) ?? 9);
    for (let k = 0; k < 6; k++) for (const r of RE.allRecipes()) { const d = Math.max(0, ...r.inputs.map((i) => need(i.item))); for (const o of r.outputs) if (d < (at.get(o.item) ?? 9)) at.set(o.item, d); }
    const REACH = 2, deep = (who, k) => { const d = need(k); if (d > REACH) P(`${who}: asks for ${k}, ${d >= 9 ? 'found nowhere' : 'first found at depth ' + d}`); };
    for (const id of Object.keys(GG)) if (!GG[id].soon) { for (const k of GV.recOf(id)) for (const i of RE.recipe(k)?.inputs ?? []) deep(`${id}, ${k}`, i.item); for (const k of GV.piecesOf(id)) for (const [i] of PI.piece(k)?.cost ?? []) deep(`${id}, piece ${k}`, i); }
    for (const k of [...GV.FIRST, ...GV.SHEETS, ...GV.FINDS.map((f) => f[0])]) for (const i of RE.recipe(k)?.inputs ?? []) deep(k, i.item);
    for (const [k, f] of GV.FINDS) deep(k + ' (learned from)', f);
    if (need('blueprint_sheet') > 1) P('blueprint sheets lie too deep');
  }

  // ---------------------------------------------------------------- the lab's rooms and the inhabitants
  for (const f of L.FAC) {
    if (!f.cell) { if (!L.START.includes(f.key)) P(`room ${f.key}: no cell opens it`); continue; }
    const c = cell(f.cell);
    if (!c) P(`room ${f.key}: no such cell ${f.cell}`); else if (!c.rooms.includes(f.key) && !(f.node && c.keys.includes(f.node))) P(`room ${f.key}: ${f.cell} does not open it`);
  }
  for (const c of CELLS) for (const r of c.rooms) if (!L.FAC.some((f) => f.key === r)) P(`${c.id}: opens ${r}, no such room`);
  const creatures = CELLS.filter((c) => c.kind === 'creature');
  for (const c of creatures) if (c.species !== 'wild') { const sp = reg.species(c.species); if (!sp) P(`${c.id}: no such species`); else if (!sp.rule) P(`${c.id}: the species has no rule to write down`); for (const a of c.also) if (!reg.species(a)) P(`${c.id}: no species ${a}`); }
  const filed = new Set(creatures.flatMap((c) => [c.species, ...c.also]));
  const unfiled = [...reg.allSpecies()].map((s) => s.key).filter((k) => !filed.has(k) && !k.startsWith('wild_'));

  // ---------------------------------------------------------------- what it costs, what the game pays
  const up = CELLS.filter((c) => c.kind === 'upgrade'), qs = CELLS.filter((c) => c.kind === 'quest');
  const soonKeys = new Set(soon.flatMap((c) => c.keys));
  const cost = up.reduce((n, c) => n + c.rp, 0), qRp = qs.reduce((n, c) => n + c.reward.rp, 0), cRp = creatures.reduce((n, c) => n + c.photoRp.reduce((a, b) => a + b, 0), 0);
  if (qRp + cRp < cost * 0.7) P(`quests and photographs pay ${qRp + cRp} RP of the ${cost} the cells cost: too little`);

  // ---------------------------------------------------------------- the rules, played: a first run
  const rp = () => R.researchPoints();
  const want = (got, exp, what) => { if (got !== exp) P(`rules: ${what}: ${JSON.stringify(got)}, not ${JSON.stringify(exp)}`); };
  want(S.cellState(START), 'open', 'the first room');
  want(S.cellState('light_fingers'), 'reachable', 'a neighbour of the first room');
  want(S.cellState('titan_lobe'), 'dark', 'a far room');
  want(S.openCell('light_fingers'), false, 'opening without the points');
  S.deed('sell');
  want(S.cellState('q_haul'), 'claimable', 'one valuable sold');
  want(R.hasUnlock('gt_sling'), true, 'the first unlock lands in the field');
  const paid = S.claimQuest('q_haul');
  want(paid?.rp, cell('q_haul').reward.rp, "the quest's points");
  want(S.cellState('q_haul'), 'open', 'the quest claimed');
  want(S.claimQuest('q_haul'), null, 'claiming twice');
  // (a first run: the report's own points, one print of a common thing, the first two quests)
  const firstRun = cell('q_haul').reward.rp + cell('q_print').reward.rp + C.photoRp(1, 1, 2, false) + paySlip({ rooms: 24, dollars: 200, nights: 0, novel: true, home: false, minutes: 25, first: true }).total;
  const ring = [...new Set([...first, ...cell("q_haul").links, ...cell("q_print").links])].map(cell).filter((c) => c.kind === 'upgrade' && c.id !== START).map((c) => c.rp).sort((a, b) => a - b);
  let left = firstRun, buys = 0; for (const p of ring) if (p <= left) { left -= p; buys++; }
  if (buys < 1 || buys > 3) P(`a first run (${firstRun} RP) buys ${buys} cells`);
  R.grantResearch(40);
  const before = rp();
  want(S.openCell('light_fingers'), true, 'opening with the points');
  want(before - rp(), cell('light_fingers').rp, 'the price taken');
  want(R.hasUnlock('pf_sc_fingers~2'), true, 'every rank of its nodes');
  want(S.fileShot('stalker'), 1, 'a photograph filed'); S.fileShot('stalker'); S.fileShot('stalker');
  want(S.knowsWeakness('stalker'), true, 'three photographs');
  want(prof.isUnlocked('cos:back_cable'), true, "the finished file's design");
  want(S.creatureCellOf('wild_lobby_3')?.id, 'c_wild', 'a procedural animal');
  want(S.creatureCellOf('mulcher_ball')?.id, 'c_mulcher', "an animal's young");
  // every upgrade by its cell from an empty profile, in any order the web allows: nothing is left owned in part
  R.grantResearch(9999);
  for (let k = 0, any = true; any && k < 200; k++) { any = false; for (const c of qs) if (S.cellState(c.id) === 'reachable') { S.deed(c.deed, c.goal - S.progressOf(c.id).n); for (let i = 0; i < c.goal; i++) S.deed(c.deed, 1, 'x' + i + k); } for (const c of qs) if (S.claimQuest(c.id)) any = true; for (const c of up) if (S.openCell(c.id)) any = true; }
  const shut = [...up, ...qs].filter((c) => !S.isOpen(c.id));
  for (const c of shut) if (!c.soon) P(`${c.id}: still shut after buying and doing everything`);
  const creatureKeys = new Set(creatures.flatMap((c) => c.keys));
  for (const n of nodes) if (!R.hasUnlock(n.key) && !creatureKeys.has(n.key) && !dropped.has(n.key) && !soonKeys.has(n.key)) P(`${n.key}: not owned with every room open`);

  // ---------------------------------------------------------------- the report
  if (process.argv.includes('--list')) for (const w of [...new Set(CELLS.map((c) => c.wing))]) console.log(`${w}: ${CELLS.filter((c) => c.wing === w).map((c) => c.id).join(' ')}`);
  console.log(`cells    ${CELLS.length}: ${up.length} upgrades, ${qs.length} quests, ${creatures.length} creatures; ${edges} doors, ${cross} between wings, the deepest ${Math.max(...depth.values())} rooms in`);
  console.log(`gives    ${RE.allRecipes().length} recipes: ${Object.entries(way).map(([k, n]) => `${n} ${k}`).join(', ')}; ${PI.PIECES.length} pieces: ${Object.entries(pway).map(([k, n]) => `${n} ${k}`).join(', ')}`);
  console.log(`soon     ${soon.length}: ${soon.map((c) => c.id).join(' ')}`);
  console.log(`nodes    ${nodes.length} old nodes, ${orphans.length} orphans, ${C.FREE_KEYS.length} free, ${dropped.size} dropped`);
  console.log(`points   upgrades cost ${cost} RP; quests pay ${qRp}, photographs ${cRp}, before the runs' own; quests pay $${qs.reduce((n, c) => n + c.reward.cash, 0)}`);
  console.log(`first    a first run of about ${firstRun} RP buys ${buys} cells of the ring (${ring.join(', ')} RP)`);
  console.log(`no file  ${unfiled.join(' ')}`);
} catch (e) { P('threw: ' + (e && e.stack || e)); }
await server.close();
for (const b of bad) console.log('PROBLEM  ' + b);
console.log(bad.length ? `${bad.length} problems` : 'archive ok');
process.exit(bad.length ? 1 : 0);
