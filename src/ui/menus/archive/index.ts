// THE ARCHIVE (round 41): the skill tree, the quests and the codex as one place. docs/CORE_LOOP.md is its design; the rules
// are src/game/archive. This folder is the place itself:
//   plan(.data) where every room stands (scripts/archivelayout.mjs)   mesh, skins, wings, wall, dress  the building
//   light, power  what every lamp does     parts  doors, shutters, levers     fly  the camera     live, cards  what is alive
//   kit, stuff, sets  how a scene is made  scenes, scenes2, quests, creature, auto  the scenes     drama  opening a room
//   openArchive({ root, focus, readOnly, onClose })     archiveOpen()     closeArchive()
import { ArchiveScreen, type ArchiveOpts } from './screen';
import { creatureCellOf } from '../../../game/archive';

let cur: ArchiveScreen | null = null;
export const archiveOpen = () => !!cur && !cur.dead;
export const closeArchive = () => cur?.close();
export function openArchive(o: ArchiveOpts = {}): ArchiveScreen {
  if (cur && !cur.dead) return cur;
  const done = o.onClose; const s = (cur = new ArchiveScreen({ ...o, onClose: () => { if (cur === s) cur = null; done?.(); } }));
  if (import.meta.env.DEV) dev(s); return s;
}
/** an inhabitant's room, by its species */
export const roomOfSpecies = (key: string) => creatureCellOf(key)?.id;
function dev(s: ArchiveScreen) {
  const r = s.room; (window as unknown as { __archive: unknown }).__archive = { s, r, st: s.stage, fly: r.fly, setState(id: string, q: never) { r.power.setState(id, q); r.parts.sync(true); }, focus(id: string) { const e = s.eye(id); r.fly.stop(); Object.assign(r.fly, e); s.sel = id; r.live.focus = id; }, zoom(d: number) { r.fly.stop(); r.fly.d = d; } };
}
export function devArchive() { document.getElementById('boot')?.classList.add('gone'); const q = new URLSearchParams(location.search); openArchive({ still: !q.has('full'), focus: q.get('cell') ?? undefined }); }
