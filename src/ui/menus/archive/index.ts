import { ArchiveScreen, type ArchiveOpts } from './screen';
import { creatureCellOf } from '../../../game/archive';
let cur: ArchiveScreen | null = null;
export const archiveOpen = () => !!cur && !cur.dead;
export const closeArchive = () => cur?.close();
export function openArchive(o: ArchiveOpts = {}): ArchiveScreen { if (cur && !cur.dead) return cur; const s = (cur = new ArchiveScreen(o)); if (import.meta.env.DEV) (window as unknown as { __archive: unknown }).__archive = s; return s; }
export const roomOfSpecies = (key: string) => creatureCellOf(key)?.id;
export function devArchive() { document.getElementById('boot')?.classList.add('gone'); const q = new URLSearchParams(location.search); if (q.has('bare')) return; openArchive({ still: !q.has('full'), focus: q.get('cell') ?? undefined }); }
