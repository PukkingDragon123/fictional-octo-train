// Cooking and butchery: G.cook.
//   G.cook.useObject(p, o)   E on a stove / fire / grill / drum stove opens the cooking view (true = handled)
//   G.cook.useCorpse(p, c)   E on a corpse with a blade starts butchering (false = loot it as usual)
//   G.cook.captures()        true while cooking or butchering owns the mouse and keys
//   G.cook.view / G.cook.butchery
//   G.cook.state()           what is cooking: { open, heat, pan: [{ key, down, up, cooked, burnt }], pot, potCooked, stuck }
//   G.cook.stations(z?)      the heat sources in a zone (stoves, fires, grills, drum stoves)
// Lessons listen on the bus: 'cookOpen' (station), 'cookStep' (step, item): 'pan' | 'pot' (put in), 'flip', 'stir',
// 'side' (one side done), 'cooked' (both sides), 'burnt', 'plated' (the dish); 'dishPlated' (p, dish, quality);
// 'cookClose'. A piece is raw below 0.95 on a side, cooked from 0.95, burnt from 1.6 (Item.cooked keeps the result).
import { G } from '../game/G';
import { bus } from '../core/events';
import { itemDef } from '../items/item';
import { CookView } from './cooking';
import { Butchery } from './butchery';
import { countIn, marked, mark } from '../build/progress';
import type { Game, GameSystem } from '../game/game';
import type { Player } from '../entities/player';
import type { TileObject } from '../world/zone';
import type { MenuOption } from '../ui/ui';
import { objDef } from '../world/objects';
import { queueAt } from '../actions/basic';
import { InstantAction } from '../actions/action';
import '../build/sounds';

export class CookSystem implements GameSystem {
  name = 'cook';
  view = new CookView();
  butchery = new Butchery();

  constructor() {
    this.hooks();
    // a plated dish's quality lifts the mood when it is eaten (the stomach gets the food itself)
    bus.on('consumed', (p: Player, key: string) => {
      if (!key?.startsWith('dish_') || !p?.isLocal) return;
      const q = this.view.lastQ.get(key) ?? 0.75;
      p.body.unhappy = Math.max(0, p.body.unhappy - 8 * q);
      if (itemDef(key).food?.ingredient === 'weird' || key === 'dish_wax_candy' || key === 'dish_glow_broth') mark('cook:ate_weird');
    });
  }

  /** verbs: 'Cook…' first on stations, 'Butcher' on corpses (first when a blade is in hand) */
  private hooks() {
    bus.on('objectMenu', (p: Player, o: TileObject, out: MenuOption[]) => {
      if (!this.view.stationKind(o)) return;
      for (let i = out.length - 1; i >= 0; i--) if (out[i].label === 'Cook' && out[i].sub) out.splice(i, 1);
      out.unshift({ label: 'Cook at the ' + (objDef(o.key)?.name ?? 'stove').toLowerCase(), action: () => queueAt(p, o.x + 0.5, o.y + 0.5, new InstantAction(p, () => this.useObject(p, o), 'Step up'), 1.6) });
    });
    bus.on('worldMenu', (p: Player, t: any, opts: MenuOption[]) => {
      if (t?.kind !== 'creature' || !t.c?.dead || !this.butchery.canButcher(t.c)) return;
      const tool = this.butchery.toolOf(p);
      // round 15: a blade is best, but bare hands will do (slowly, wastefully): src/cook/butchery.ts
      const v: MenuOption = { label: tool ? 'Butcher' : 'Butcher (bare hands)', disabled: false, action: () => { queueAt(p, t.c.x, t.c.z, new InstantAction(p, () => { if (p.isLocal) this.butchery.start(p, t.c, true); }, 'Kneel'), 1.3, false); } };
      const i = opts.findIndex((o) => o.label === 'Butcher');
      if (i >= 0) opts.splice(i, 1);
      const inHand = !!(p.handR && this.butchery.toolOf(p)?.it === p.handR);
      if (inHand) opts.unshift(v); else { const s = opts.findIndex((o) => o.label === 'Search'); opts.splice(s >= 0 ? s + 1 : opts.length, 0, v); }
    });
  }

  get active() { return this.view.open || !!this.butchery.active; }
  captures() { return this.active; }

  state() { return this.view.state(); }
  /** the heat sources in a zone (default: the one the unit is in) */
  stations(z = G.zone): TileObject[] { const out: TileObject[] = []; if (z) for (const o of z.objects.values()) if (this.view.stationKind(o)) out.push(o); return out; }

  useObject(p: Player, o: TileObject): boolean {
    if (!p.isLocal || !this.view.stationKind(o)) return false;
    return this.view.openAt(p, o);
  }
  /** the knife-in-hand verb on a corpse (src/interact/toolUse.ts): walk up and start the harvest (src/cook/butchery.ts) */
  butcher(p: Player, c: any) {
    if (!p.isLocal || !this.butchery.canButcher(c)) return;
    queueAt(p, c.x, c.z, new InstantAction(p, () => { this.butchery.start(p, c, true); }, 'Kneel'), 1.3, false);
  }
  useCorpse(p: Player, c: any): boolean {
    if (!p.isLocal) return false;
    return this.butchery.start(p, c);
  }

  update(dt: number) {
    this.view.update(dt);
    this.butchery.update();
  }
}

export function installCook(g: Game): CookSystem {
  const c = new CookSystem();
  g.cook = c;
  g.addSystem(c);
  void G;
  return c;
}
