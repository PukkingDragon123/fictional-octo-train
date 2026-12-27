// THE PACK: a window in the hotbar's own steel over the running game (src/ui/pack/packWindow.ts),
// with everything in it lying there as what it is; beside it a tray for each thing in reach: the drawer being searched, the
// ground, the pockets, the tool roll. No room, no camera, no pause: the world goes on and the unit can walk with it open.
// Click a thing: it goes across (into the pack, or out of it into what is being searched, else the pockets). Drag it: into
// any tray, onto the hotbar, or out over the world to put it down. Shift takes the whole stack. Right click (or hold): its
// card. The card in the lid says what is under the hand. src/items/grid still decides what fits: the pack's cells and weight.
import { openItemPanel, itemPanelOpen } from './itemPanel';
import '../craft/craft.css';
import { G } from '../game/G';
import type { UI } from './ui';
import type { Container } from '../items/container';
import { type Item, itemDef, itemName, itemWeight, freshness } from '../items/item';
import { queueTransfers, resolveTarget } from '../actions/transfer';
import { floorContainer } from '../items/worldItems';
import { objDef } from '../world/objects';
import { lineOfSight } from '../world/collision';
import { ensureLoot, isWorldContainer, transferItem } from '../game/worldOps';
import { bus } from '../core/events';
import { gridSpec, autoPack, settleGravity, setPlace, isEquipped } from '../items/grid';
import { isToolDef, TOOL_ROLL_LOOPS } from '../items/footprints';
import { settlePack, bestDest } from '../items/packResolver';
import { createItem } from '../items/factory';
import { fpOwner } from '../fp/fp';
import { craftSystem } from '../craft/craft';
import { arrivalRunning } from '../game/arrival';
import { ensurePack } from '../game/arrivalKit/pack';
import { installHud12 } from './hotbar';
import { hotOf, bindHot } from './hotbar/hotbar';
import { installLootVerbs } from './pack/lootVerbs';
import { PackWindow, type Tray } from './pack/packWindow';

interface Entry { c: Container; name: string; kind: 'pockets' | 'bag' | 'loot' | 'floor' }

export class InventoryUI {
  open = false;
  private ui: UI; private win: PackWindow;
  private side: Entry[] = []; private sideSel = 0; private sideRef = 'floor'; private focusRef = ''; private floorC: Container | null = null;
  private lastT = 0; private scanT = 0; private settleT = 0; private kitT = 2; private dirty = false; private loadT = 0;

  constructor(ui: UI) {
    this.ui = ui;
    this.win = new PackWindow({
      quick: (items, from) => this.quick(items, from),
      drop: (items, from, to, x, y, slot) => this.drop(items, from, to, x, y, slot),
      card: (it, from, x, y, group) => openItemPanel(it, from, { x, y }, group),
      turn: (d) => this.turn(d), close: () => this.toggle(false), tidy: () => this.shake(),
    });
    bus.on('containerChanged', () => { this.dirty = true; });
    bus.on('inventoryChanged', () => { this.dirty = true; this.settleT = Math.min(this.settleT, 0.05); });
    bus.on('floorChanged', () => { this.scanT = 0; this.dirty = true; });
    bus.on('gridNoRoom', (it: Item) => { if (this.open) this.win.say('No room: ' + itemName(it)); });
    bus.on('gridOverflow', (it: Item, where: string) => { if (this.open) this.win.say((where === 'hand' ? 'In hand: ' : 'Dropped: ') + itemName(it)); });
    // only the close work of crafting holds the unit still; the pack does not
    const ui0 = ui as any, orig = ui0.blocksMovement?.bind(ui0);
    if (orig) ui0.blocksMovement = () => orig() || !!(G as any).craft?.busy?.();
    (G as any).pack = this;
    installLootVerbs();
    // hands-on crafting rides along with the pack (G.craft: inspect, workbench)
    try { (G as any).craft = craftSystem(); } catch (e) { console.warn('craft', e); }
    // the adaptive context buttons and the hotbar
    try { installHud12(); } catch (e) { console.warn('hud12', e); }
  }

  // ================================================================ open / close
  toggle(v?: boolean) {
    const want = v ?? !this.open; if (want === this.open) return;
    const p = G.local; if (want && (!p || p.body?.dead)) return;
    this.open = want;
    if (want) { this.scanNearby(); this.fill(); this.load(); } else this.ui.closeMenu?.();
    this.win.show(want); G.audio?.ui?.('bag_zip', want ? 0.4 : 0.3);
  }
  /** open and show a specific world container beside the pack */
  focus(c: Container) { this.focusRef = c.owner; this.toggle(true); this.scanT = 0; }
  /** a container searched in the world (src/interact/verbs.ts openLoot) */
  openLoot(c: Container, _src?: unknown) { this.focus(c); }
  /** what lies on the floor around you, to pick up */
  lootFloor() { this.focusRef = ''; this.toggle(true); this.scanT = 0; }

  private cubeC(): Container | null {
    const back = G.local?.worn.get('back' as any);
    const sp = back?.inv ? gridSpec(back.inv) : null;
    return sp && sp.d > 1 ? back!.inv! : back?.inv ?? null;
  }
  private rollC(): Container | null {
    const p = G.local;
    if (!p) return null;
    for (const it of p.worn.values()) if (it.key === 'tool_roll' && it.inv) return it.inv;
    return null;
  }

  // ================================================================ moving things
  private move2d(items: Item[], from: Container, to: Container) {
    const p = G.local; if (!p || from === to || !items.length) return;
    const world = (c: Container) => isWorldContainer(c) || c.kind === 'floor';
    if (!world(from) && !world(to)) {
      for (const i of items) {
        if (p.isWorn(i)) continue;
        const res = resolveTarget(p, i, from, to, null);
        if (res) transferItem(p, i, from, res.c, res.at); else { this.bad(); break; }
      }
    } else queueTransfers(p, items, from, to);
    G.audio?.ui?.('bag_place', 0.35);
    if (to === this.cubeC()) G.missions?.set?.('pack:packed'); if (to === this.rollC()) G.missions?.set?.('pack:toolroll');
    this.dirty = true;
  }
  private quick(items: Item[], from: Container) {
    const p = G.local; if (!p) return; const cube = this.cubeC(), e = this.side[this.sideSel];
    const to = from === cube || !cube ? (e?.kind === 'loot' || e?.kind === 'bag' ? e.c : from === p.inv ? null : p.inv) : cube;
    if (to && to !== from) this.move2d(items, from, to);
  }
  /** let go: over a tray or the pack (`to`), a slot of the hotbar, or out over the world, which puts it down */
  private drop(items: Item[], from: Container, to: Container | null, x: number, y: number, slot: number) {
    const p = G.local; if (!p) return; const n = hotSlotAt(x, y), cube = this.cubeC();
    if (n) { if (!p.containerOf(items[0]) && cube) this.move2d(items, from, cube); bindHot(p, n, items[0]); return; }
    if (!to && !this.win.has(x, y)) to = this.floorC;
    if (!to) return;
    if (slot) bindHot(p, slot, null);
    if (to !== from) this.move2d(items, from, to);
  }
  private bad() { G.audio?.ui?.('bag_bad', 0.5); this.win.say("It won't fit"); }
  /** pack it tight: every cell used well (and a shake to show for it) */
  shake(c?: Container) {
    const p = G.local, t = c || this.cubeC(); if (!t || !p) return;
    if (!isWorldContainer(t)) { autoPack(t); settleGravity(t); bus.emit('inventoryChanged', p); }
    G.audio?.ui?.('bag_shake', 0.6); this.win.shake(); this.dirty = true;
  }

  // ================================================================ what is in reach
  private carriedBags(): Container[] {
    const p = G.local;
    const out: Container[] = [];
    const cube = this.cubeC(), roll = this.rollC();
    for (const c of p.containers()) if (c !== p.inv && c !== cube && c !== roll && !out.includes(c)) out.push(c);
    return out;
  }

  private scanNearby() {
    const p = G.local;
    const z = G.zone;
    if (!p || !z) return;
    const out: Entry[] = [];
    for (const c of this.carriedBags()) {
      const it = p.allItems().find((i) => i.inv === c);
      out.push({ c, name: it ? itemName(it) : c.name, kind: 'bag' });
    }
    const R = 1.75;
    const seen = new Set<number>();
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const tx = p.tileX() + dx, ty = p.tileY() + dy;
      if (!z.inb(tx, ty)) continue;
      for (const o of z.objectsAt(tx, ty)) {
        if (seen.has(o.uid) || !o.inv) continue;
        seen.add(o.uid);
        const d = objDef(o.key);
        const w = d?.w ?? 1, dd = d?.d ?? 1;
        const rw = o.rot % 2 === 0 ? w : dd, rd = o.rot % 2 === 0 ? dd : w;
        const nx = Math.max(o.x, Math.min(p.x, o.x + rw)), nz = Math.max(o.y, Math.min(p.z, o.y + rd));
        if (Math.hypot(nx - p.x, nz - p.z) > R) continue;
        if (!lineOfSight(z, p.x, p.z, Math.min(o.x + rw - 0.01, Math.max(o.x + 0.01, p.x)), Math.min(o.y + rd - 0.01, Math.max(o.y + 0.01, p.z)))) continue;
        ensureLoot(z, o.inv);
        out.push({ c: o.inv, name: d?.name || o.key, kind: 'loot' });
      }
    }
    const fresh = floorContainer(z, p.x, p.z, 1.3);
    for (const it of fresh.items) if (it.inv) out.push({ c: it.inv, name: itemName(it), kind: 'loot' });
    for (const corpse of G.creatures?.nearbyCorpses?.(p, R) || []) out.push({ c: corpse.inv, name: corpse.name, kind: 'loot' });
    for (const v of G.items?.nearbyTrunks?.(p) || []) out.push({ c: v.c, name: v.name, kind: 'loot' });
    // the floor view is rebuilt every look; keep one container so the view doesn't flicker
    if (!this.floorC) this.floorC = fresh;
    else { this.floorC.items = fresh.items; this.floorC.owner = fresh.owner; }
    out.push({ c: this.floorC, name: 'Floor', kind: 'floor' });
    this.side = out;
    let sel = -1;
    if (this.focusRef) { sel = out.findIndex((e) => e.c.owner === this.focusRef); this.focusRef = ''; }
    if (sel < 0) sel = out.findIndex((e) => this.refOf(e) === this.sideRef);
    if (sel < 0) sel = out.findIndex((e) => e.kind === 'loot');
    if (sel < 0) sel = out.length - 1;
    this.sideSel = sel;
    this.sideRef = this.refOf(out[sel]);
  }
  private refOf(e: Entry) { return e.kind === 'floor' ? 'floor' : e.c.owner || String(e.c.uid); }
  /** the next thing in reach to look into */
  private turn(d: number) {
    const L = this.side.filter((e) => e.kind !== 'floor'); if (L.length < 2) return; const k = L.indexOf(this.side[this.sideSel]), e = L[(k + d + L.length) % L.length];
    this.sideSel = this.side.indexOf(e); this.sideRef = this.refOf(e); this.focusRef = ''; this.fill(); G.audio?.ui?.('bag_rot', 0.3);
  }

  /** the things in a container, alike ones together (worn and in-hand things are on the unit, not in here) */
  private groups(c: Container): Item[][] {
    const p = G.local, m = new Map<string, Item[]>();
    for (const it of c.items) {
      if (p.isWorn(it) || it === p.handR || it === p.handL) continue;
      const d = itemDef(it.key), k = it.inv ? 'u' + it.uid : it.key + '|' + Math.round((it.cond ?? 1) * 4) + '|' + Math.round((it.uses ?? 1) * 4) + '|' + (d.food ? freshness(it) : '') + '|' + (hotOf(it) || '');
      const a = m.get(k); if (a) a.push(it); else m.set(k, [it]);
    }
    return [...m.values()];
  }
  private fill() {
    const p = G.local; if (!p) return; const T: Tray[] = [], e = this.side[this.sideSel];
    if (e && e.kind !== 'floor') { const L = this.side.filter((q) => q.kind !== 'floor'); T.push({ key: 'src:' + this.refOf(e), name: e.name, c: e.c, items: this.groups(e.c), of: L.length > 1 ? `${L.indexOf(e) + 1}/${L.length}` : '' }); }
    if (this.floorC && (this.floorC.items.length || !T.length)) T.push({ key: 'floor', name: 'Ground', c: this.floorC, items: this.groups(this.floorC) });
    T.push({ key: 'pockets', name: 'Pockets', c: p.inv, items: this.groups(p.inv) });
    const roll = this.rollC(); if (roll) T.push({ key: 'roll', name: 'Tool roll', c: roll, items: this.groups(roll) });
    const cube = this.cubeC(); this.win.set(cube, cube ? this.groups(cube) : [], T);
  }
  private load() { const p = G.local; if (p) this.win.load(p.carriedWeight(), p.capacity()); }

  // ================================================================ frame
  update(_dt: number) {
    const p = G.local; if (!p) return;
    const now = performance.now(), dt = Math.min(0.05, (now - this.lastT) / 1000); this.lastT = now;
    this.settleT -= dt;
    if (this.settleT <= 0) { this.settleT = 0.4; try { settlePack(p); } catch (e) { console.warn('settle', e); } }
    if (this.kitT > 0) { this.kitT -= dt; if (this.kitT <= 0 && !this.ensureKit(p)) this.kitT = 2; }
    if (G.input.hit('toolDraw' as any) && !G.input.textFocus && !(G as any).craft?.busy?.()) this.quickDraw();
    (G as any).craft?.update?.();
    if (!this.open) return;
    if (p.body.dead) { this.toggle(false); return; }
    // a close-up (the watch, a crafting table) has the screen: the pack waits behind it
    this.win.hide(!!fpOwner() || document.body.classList.contains('noclip-cine'));
    this.scanT -= dt; if (this.scanT <= 0 && !this.win.dragging) { this.scanT = 0.45; this.scanNearby(); this.dirty = true; }
    this.loadT -= dt; if (this.loadT <= 0) { this.loadT = 0.4; this.load(); }
    if (this.dirty && !this.win.dragging) { this.dirty = false; this.fill(); }
    if (!itemPanelOpen()) this.win.frame(dt);
  }

  // ================================================================ kit & quick draw
  /**
   * saves from before the field pack, or kits without one: strap the pack on and hang the tool roll. Not while the intro or
   * the arrival is playing (the pack is handed over in it): it tries again a little later. Returns false to be called again.
   */
  private ensureKit(p: any): boolean {
    if (!p || p.body?.dead || !p.inv) return false;
    const m: any = G.missions;
    if (arrivalRunning() || (G as any).intro?.running || (m?.enabled && !m?.flags?.has?.('contract:intake'))) return false;
    try {
      const back = p.worn.get('back');
      if (!back || back.key !== 'iron_cube') {
        const had = back && back.key !== 'iron_cube' ? back : null;
        ensurePack(p);
        // whatever was on the back before goes inside the pack
        const pack = p.worn.get('back');
        if (had && pack?.key === 'iron_cube' && pack.inv && had !== pack) {
          if (p.worn.get('back') !== had) { try { p.unwear(had); } catch { /* already off */ } }
          const from = p.containerOf(had);
          if (from && from !== pack.inv) { from.remove(had); setPlace(had, null); pack.inv.add(had); }
        }
      }
      if (!p.worn.get('belt')) {
        const roll = createItem('tool_roll', undefined, { pristine: true });
        p.inv.add(roll); p.wear(roll);
      }
      bus.emit('inventoryChanged', p);
    } catch (e) { console.warn('pack kit', e); }
    return true;
  }

  /** ` / Y: draw the holstered tool into the right hand, or holster what you hold */
  quickDraw() {
    const p = G.local;
    if (!p || p.body.dead) return;
    const roll = this.rollC();
    if (!roll) { bus.emit('think', p, 'No tool roll on my hip.'); return; }
    const hx = TOOL_ROLL_LOOPS;
    const inHolster = roll.items.find((i) => i.gx === hx && !isEquipped(i)) || null;
    const held = p.handR;
    if (held && !inHolster && isToolDef(itemDef(held.key))) {
      p.equip(null, 'R'); if (p.handL === held) p.equip(null, 'L');
      transferItem(p, held, p.containerOf(held) || p.inv, roll, { gx: hx, gy: 0, rot: 0 });
      G.audio?.itemSound?.(held.key, 'drop', p);
      bus.emit('halo', p, 'holstered: ' + itemName(held).toLowerCase(), 'info');
      G.missions?.set?.('pack:holster');
      return;
    }
    if (!inHolster) { bus.emit('think', p, 'The holster is empty.'); return; }
    if (held) {
      p.equip(null, 'R'); if (p.handL === held) p.equip(null, 'L');
      const b = bestDest(p, held);
      if (b) transferItem(p, held, p.containerOf(held) || p.inv, b.c, b.at);
    }
    transferItem(p, inHolster, roll, p.inv, null);
    p.equip(inHolster, 'R');
    bus.emit('inventoryChanged', p);
    G.audio?.itemSound?.(inHolster.key, 'equip', p);
    bus.emit('halo', p, itemName(inHolster).toLowerCase(), 'info');
    G.missions?.set?.('pack:holster');
  }
}

/** the hotbar slot (1..6) under a screen point, 0 for none */
function hotSlotAt(x: number, y: number): number {
  const bar = document.getElementById('hot12');
  if (!bar || !bar.classList.contains('on')) return 0;
  const slots = bar.querySelectorAll<HTMLElement>('.hb-slot');
  for (let i = 0; i < slots.length; i++) { const r = slots[i].getBoundingClientRect(); if (x >= r.left - 3 && x <= r.right + 3 && y >= r.top - 6 && y <= r.bottom + 4) return i + 1; }
  return 0;
}
