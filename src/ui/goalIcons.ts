// WHICH OBJECT STANDS FOR A GOAL (round 44): a quest cell by its deed, a job's step by its words. The tracker line, the
// wrist unit's list and the notices all ask here, so the same goal wears the same picture everywhere.
import type { Deed } from '../game/archive';
const DEED: Partial<Record<Deed, string>> = {
  haul: 'crate', harvest: 'sprout', errand: 'letter', stay: 'bell', rite: 'lamp', obey: 'phone',
  sell: 'coin', cash: 'coin', photo: 'camera', risky: 'camera', album: 'camera', cams: 'crt', recover: 'tag', home: 'boot', scan: 'lens', lock: 'lens', eggs: 'hive', sample: 'jar', nights: 'moon', lifeNights: 'moon', craft: 'hammer', cook: 'pot', tame: 'cage',
  retrieve: 'dossier', map: 'map', dive: 'boot', uncaught: 'boot', press: 'gear', camp: 'camp', bed: 'bunk', stitch: 'medkit', grip: 'club', kill: 'club', pick: 'key', spool: 'spool', print: 'spool',
  axe: 'hammer', rules: 'dossier', fall: 'boot', probe: 'lens', pumps: 'gear', perfect: 'hammer', team: 'dossier', thrall: 'phone', checkout: 'coin', moon: 'moon', mate: 'coin', noclip: 'key',
};
const STEP: [RegExp, string][] = [
  [/\bpress|hopper|crush|feed it/i, 'gear'], [/\bcarry|bring|deliver|haul|hand in|drop off/i, 'crate'], [/\bscan/i, 'lens'], [/\bphoto|picture/i, 'camera'],
  [/\bsample|specimen|jar|residue/i, 'jar'], [/\bfind|search|look|locate|explore|loot/i, 'lens'], [/\bkill|destroy|survive|escape|flee|hide/i, 'skull'],
  [/\btalk|call|report|radio|speak|phone/i, 'walkie'], [/\brepair|fix|build|craft|make|assemble/i, 'hammer'], [/\bpower|generator|fuse|switch|wire/i, 'bolt'],
  [/\bunlock|key|open|door/i, 'key'], [/\bpay|credit|money|sell|buy|debt/i, 'coin'], [/\bread|note|document|paper|file/i, 'dossier'], [/\bgo |reach|walk|enter|exit|leave|return|head /i, 'boot'],
];
export const deedIcon = (d: Deed): string => DEED[d] ?? 'compass';
export const stepIcon = (t: string): string => STEP.find(([rx]) => rx.test(t))?.[1] ?? 'compass';

const WING: Record<string, string> = { core: 'bolt', field: 'boot', yard: 'crate', ward: 'medkit', works: 'gear', camp: 'camp', garden: 'sprout', kitchen: 'pot', mind: 'brain', hardware: 'wrench', leash: 'phone', house: 'bunk', vault: 'key', menagerie: 'cage' };
/** the picture of a branch of the skill tree */
export const wingIcon = (w: string) => WING[w] ?? 'lattice';
