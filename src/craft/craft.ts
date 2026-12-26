// G.craft: hands-on crafting. Owns the close-up (inspect.ts) and the crafting
// tables (tables/table.ts), and opens them from a double-click in the world:
// an item on the floor or a chair comes up close, a table puts you at the
// table. The crafting key opens the nearest table, or unrolls the mat. Other
// systems call inspect(it, c) / workObject(o) / bench(o) (the interaction
// layer's primary verb, touch props).
import { G } from '../game/G';
import { bus } from '../core/events';
import type { Item } from '../items/item';
import type { Container } from '../items/container';
import type { TileObject } from '../world/zone';
import { pick } from '../game/picking';
import { floorContainer } from '../items/worldItems';
import { Inspect } from './inspect';
import { TableView } from './tables/table';
import { kindOf } from './tables/kinds';
import { consume } from '../build/keys';
import { openItemPanel, closeItemPanel } from '../ui/itemPanel';
import { opsForObject, HAND_OPS } from './handOps';
import { syncKnowledge } from './knowledge';

const REACH = 2.0;

export class CraftSystem {
  readonly insp = new Inspect();
  readonly benchV = new TableView(); private look = 5;
  private synced = false;

  constructor() {
    window.addEventListener('dblclick', (e) => this.onDbl(e));
    window.addEventListener('pointermove', (e) => { this.px = e.clientX; this.py = e.clientY; }, { passive: true });
    bus.on('handCrafted', () => { /* quests read the mission flags */ });
  }

  /** something is in your hands right now (no walking) */
  busy() { return this.insp.open || this.benchV.open; }

  /**
   * Look at an item: the item card (src/ui/itemPanel.ts) beside the pointer; a hand step or the bench
   * goes straight to the hands. c = the container it is in (null = loose).
   */
  inspect(it: Item, c: Container | null, opts: { op?: string; bench?: boolean; at?: { x: number; y: number; w?: number; h?: number } } = {}) {
    if (opts.op || opts.bench) { this.inspectInHand(it, c, opts); return; }
    openItemPanel(it, c, opts.at ?? { x: this.px, y: this.py });
  }
  /** the first-person close-up: the unit holds it up in its own hands (eye camera), turn it over, look closer */
  inspectInHand(it: Item, c: Container | null, opts: { op?: string; bench?: boolean } = {}) {
    closeItemPanel();
    this.insp.show({ kind: 'item', it, c }, { op: opts.op, bench: opts.bench });
  }
  private px = window.innerWidth / 2; private py = window.innerHeight / 2;
  /** the close-up on a piece of furniture you can take apart by hand (chairs) */
  workObject(o: TileObject) {
    if (!opsForObject(o).length) return false;
    this.insp.show({ kind: 'obj', o });
    return true;
  }
  /** stand at a crafting table (null = unroll the mat) */
  bench(o: TileObject | null) { this.benchV.show(o); }
  /** the nearest crafting table in reach */
  benchNear(): TileObject | null {
    const p = G.local; if (!p) return null; let best: TileObject | null = null, bd = 1e9;
    for (const o of G.interact?.objectsNear?.(p, 1.8) || []) { const d = Math.hypot(o.x + 0.5 - p.x, o.y + 0.5 - p.z); if (kindOf(o) && d < bd) { bd = d; best = o; } }
    return best;
  }
  /** the crafting key: the table (or stove) at hand, else the mat on the floor */
  openNear() {
    const p = G.local; if (!p || p.body.dead || this.busy()) return; const t = this.benchNear();
    if (t) { this.bench(t); return; }
    const st = (G.interact?.objectsNear?.(p, 1.6) || []).find((o: TileObject) => G.cook?.stations?.().includes(o)); if (st && G.cook.useObject(p, st)) return;
    this.bench(null);
  }
  /** every hand step (for the watch / codex) */
  steps() { return HAND_OPS; }

  update() {
    if (!this.synced && G.local) { this.synced = true; try { syncKnowledge(); } catch { /* no player yet */ } }
    const u = G.ui; if (G.local && G.input.hit('craft') && !this.busy() && !u?.menuEl && !u?.modal && !u?.readerEl && !G.cook?.active) { consume('craft'); if (G.build?.active) G.build.toggle(false); this.openNear(); }
    this.insp.update();
    // a table's models are fetched when the unit comes near one, so a run without a bench never carries them
    if (G.time > this.look && G.local) { this.look = G.time + 1; const p = G.local, z = G.getZone(p.zoneKey), x = p.tileX(), y = p.tileY(); for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) for (const o of z.objectsAt(x + i, y + j)) { const k = kindOf(o); if (k) void this.benchV.warm(k); } } this.benchV.update();
  }

  private onDbl(e: MouseEvent) {
    const p = G.local;
    if (!p || this.busy() || G.ui?.inventory?.open || G.ui?.menuEl || G.ui?.modal || (e.target as HTMLElement)?.tagName !== 'CANVAS') return;
    let t: any = null;
    try { t = pick(e.clientX, e.clientY); } catch { t = null; }
    if (!t) return;
    const near = (x: number, z: number) => Math.hypot(x - p.x, z - p.z) <= REACH;
    if (t.kind === 'item' && t.wi && near(t.wi.x, t.wi.z)) {
      this.inspect(t.wi.item, floorContainer(G.zone, p.x, p.z, 2.2));
      return;
    }
    if (t.kind === 'object' && t.obj) {
      const o = t.obj as TileObject;
      if (!near(o.x + 0.5, o.y + 0.5)) { bus.emit('think', p, 'Too far to get my hands on it.'); return; }
      if (kindOf(o)) { this.bench(o); return; }
      this.workObject(o);
    }
  }
}

let SYS: CraftSystem | null = null;
/** one crafting system per page (sessions come and go; the close-ups and their listeners stay) */
export function craftSystem(): CraftSystem { return SYS || (SYS = new CraftSystem()); }
