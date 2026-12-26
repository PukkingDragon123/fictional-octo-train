// THE INSTITUTE'S BOOK (round 50, docs/CORE_LOOP.md "Progression"): what any unit ever learned to make. It belongs to the
// Institute and not to the unit, so a death costs no page: it is kept on this browser beside the profile (localStorage
// 'lp.book.v1'). The local player's `knownRecipes` IS the book (src/entities/player.ts); a companion's is a plain set.
//   <recipe key>   a page: a crafting recipe          bp:<piece>    a page: a piece of the building set
//   res:<item>     a find already taken apart         hand:<op>     hand work done once        made:<recipe>   made once
// Pages come three ways: a node (src/game/archive/gives.ts), a find taken apart, a sheet (src/craft/pages.ts).
const KEY = 'lp.book.v1';

class Book extends Set<string> {
  private live = false; private due = false;
  /** the first visit with a book: src/craft/knowledge.ts writes in it what an older profile already knew */
  fresh = false;
  constructor() {
    super();
    try { const s = localStorage.getItem(KEY); if (s) for (const k of JSON.parse(s) as string[]) super.add(k); else this.fresh = true; } catch { this.fresh = true; }
    this.live = true;
  }
  add(k: string) { if (!this.has(k)) { super.add(k); this.keep(); } return this; }
  delete(k: string) { const r = super.delete(k); if (r) this.keep(); return r; }
  clear() { super.clear(); this.keep(); }
  /** pages somebody else kept (an older save's own list): what that unit made, it knew */
  adopt(from: Iterable<string>) { for (const k of from) { this.add(k); if (k.startsWith('made:')) this.add(k.slice(5)); } }
  keep() {
    if (!this.live || this.due) return;
    this.due = true;
    queueMicrotask(() => { this.due = false; try { localStorage.setItem(KEY, JSON.stringify([...this])); } catch { /* storage blocked: kept for this visit */ } });
  }
}
let it: Book | null = null;
export const book = (): Book => (it ??= new Book());
/** dev and tests: an empty book */
export function resetBook() { try { localStorage.removeItem(KEY); } catch { /* storage blocked */ } it = new Book(); it.fresh = false; }
