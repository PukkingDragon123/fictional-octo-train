// THE TABLES (round 43): which table is for what. Every recipe has one home; a table shows the recipes whose home it is,
// and nothing the unit does not know. The old workbenches (tag 'workbench', 'bench2', 'bench3') are the wood and metal
// table, and stand in for any table that has not been built on this floor yet, so a camp with one bench can still make
// everything it could. Away from any table the mat is unrolled on the carpet: what bare hands can make.
import { G } from '../../game/G';
import type { Player } from '../../entities/player';
import type { TileObject } from '../../world/zone';
import { objDef } from '../../world/objects';
import { itemDef } from '../../items/item';
import { allRecipes, type Recipe } from '../../items/recipes';
import { checkRecipe, matches, type CraftCheck } from '../../interact/crafting';
import { storeItems } from '../stores';

export type Kind = 'wood' | 'sew' | 'med' | 'elec' | 'mat' | 'research' | 'cook';
export type Move = 'nail' | 'thread' | 'saw' | 'file' | 'hone' | 'hammer' | 'screw' | 'cut' | 'stitch' | 'rip' | 'wind' | 'grind' | 'pour' | 'stir' | 'wrap' | 'solder' | 'pry' | 'carve' | 'knot';
const TAGS: [string, Kind][] = [['craft_sew', 'sew'], ['craft_med', 'med'], ['craft_elec', 'elec'], ['craft_research', 'research'], ['workbench', 'wood']];

export function kindOf(o: TileObject | null): Kind | null {
  if (!o) return 'mat';
  const t = objDef(o.key)?.tags; return t ? TAGS.find(([tag]) => t.includes(tag))?.[1] ?? null : null;
}

/** recipes whose work is not what their category says */
const HOME: Record<string, Kind> = {
  make_scrap_arm: 'wood', make_scrap_leg: 'wood', make_sheet_metal: 'wood', zh_gear: 'wood', zh_plate: 'wood', zh_frame: 'wood', make_crutch_pipe: 'wood', make_kit_planter: 'wood',
  zf_hoe: 'wood', zf_shears: 'wood', zf_can: 'wood', zf_trowel: 'wood', zf_incubator: 'wood',
  zf_sling: 'sew', zr_epoxy: 'med', purify_tablets: 'med', purify_bleach: 'med', zf_spray: 'med', make_fertilizer_bio: 'med',
  charge_battery_static: 'elec', make_sim_patch: 'elec',
  make_spear: 'mat', make_spear_knife: 'mat', make_shiv: 'mat', make_molotov: 'mat', make_slingshot: 'mat', zf_bone_knife: 'mat', seeds_from_dreamfruit: 'mat',
};
const CAT: Record<Recipe['category'], Kind> = { survival: 'mat', trapping: 'mat', farming: 'mat', misc: 'mat', medical: 'med', anomaly: 'med', cooking: 'cook', carpentry: 'wood', weapons: 'wood', electrical: 'elec', tailoring: 'sew' };
export const homeOf = (r: Recipe): Kind => HOME[r.key] ?? CAT[r.category] ?? 'mat';

/** the work a recipe takes, two or three moves with the hands */
export function movesOf(r: Recipe): Move[] {
  const k = r.key, h = homeOf(r);
  if (k.startsWith('rip_')) return ['cut', 'rip'];
  if (k.startsWith('strip_')) return ['screw', 'pry'];
  if (k.startsWith('sharpen_')) return ['hone', 'hone'];
  if (k.startsWith('butcher_')) return ['carve', 'rip'];
  if (k === 'zh_planks') return ['saw', 'saw'];
  if (k === 'make_pipe_club') return ['file', 'wrap'];   // (tape round a pipe: nothing to saw or nail)
  if (h === 'wood') return k.startsWith('zh_') || k.startsWith('zr_') || /scrap|metal/.test(k) ? ['file', 'hammer', 'screw'] : k === 'saw_firewood' ? ['saw', 'saw'] : ['saw', 'nail'];
  if (h === 'sew') return /thread|lint|cord|silk/.test(k) ? ['wind', 'knot'] : /wrap/.test(k) ? ['cut', 'wrap'] : ['thread', 'stitch'];
  if (h === 'med') return /tourniquet|splint|bandage|suture|butterfly|wrap/.test(k) ? (/^(wash|boil|disinfect|alcohol)/.test(k) ? ['pour', 'stir'] : ['cut', 'wrap']) : /tea|wash|boil|purify|charge|jar|epoxy/.test(k) ? ['pour', 'stir'] : ['grind', 'pour', 'stir'];
  if (h === 'elec') return /charge/.test(k) ? ['solder'] : ['screw', 'solder'];
  if (/seed|potato|cutting/.test(k)) return ['carve', 'pry'];
  if (/feed|compost|biomass|spawn|bait|boil|molotov/.test(k)) return ['pour', 'stir'];
  if (/cord|rope|sheets|snare|sling/.test(k)) return ['wind', 'knot'];
  if (/journal|music/.test(k)) return ['wind'];
  return ['carve', 'wrap'];
}

export interface Entry { r: Recipe; chk: CraftCheck; ok: boolean }
/** the thing a recipe works on and gives back better (a coat patched, water made clean, a cell charged) */
export const mended = (r: Recipe) => r.inputs.find((i) => i.keep && r.outputs.some((o) => o.item === i.item));
/** does this recipe want a tool in the hand (kept, not used up)? */
const wantsTool = (r: Recipe) => r.inputs.some((i) => i.keep && !i.fluid && !r.outputs.some((o) => o.item === i.item));
/** is there no table of this kind on the floor? (then the old bench does its work) */
function lacks(p: Player, k: Kind) {
  const tag = TAGS.find(([, q]) => q === k)?.[0]; if (!tag || k === 'wood') return false;
  const z = G.zones.get(p.zoneKey); if (z) for (const o of z.objects.values()) if (objDef(o.key)?.tags?.includes(tag)) return false;
  return true;
}
/** what this table has out for the unit: the makeable first, then what it has a part of the makings for */
export function listFor(kind: Kind, p: Player): Entry[] {
  const known = (p as Player & { knownRecipes?: Set<string> }).knownRecipes, pool = [...p.allItems().filter((i) => !p.isWorn(i)), ...storeItems(p)], ok: Entry[] = [], poor: Entry[] = [], rest: Entry[] = [], lack = new Map<Kind, boolean>();
  for (const r of allRecipes()) {
    if (r.learned && !known?.has(r.key)) continue;
    const h = homeOf(r), mine = h === kind; if (h === 'cook') continue;
    if (!mine) {
      if (kind === 'mat') { if (r.needs?.length || wantsTool(r)) continue; }
      else if (kind === 'wood' && h !== 'mat') { if (!lack.has(h)) lack.set(h, lacks(p, h)); if (!lack.get(h)) continue; } else continue;
    }
    const chk = checkRecipe(p, r), e = { r, chk, ok: chk.ok }, m = mended(r); if (m && !chk.picks.some((k) => k.inp === m)) continue; // (nothing here needs it)
    if (chk.ok) ok.push(e);
    else if (mine) (r.inputs.some((i) => !i.keep && pool.some((it) => matches(it, i.item))) ? poor : rest).push(e);
  }
  const out = [...ok, ...poor]; if (out.length < 5) out.push(...rest.filter((e) => !/^(rip|strip|sharpen|butcher|charge|repair|fix)_/.test(e.r.key)).slice(0, 7 - out.length)); return out;
}

/** made once before: the hands know it (kept with the known recipes, which are saved) */
export const madeBefore = (p: Player, r: Recipe) => !!(p as Player & { knownRecipes?: Set<string> }).knownRecipes?.has('made:' + r.key);
export function noteMade(p: Player, r: Recipe) { const q = p as Player & { knownRecipes?: Set<string> }; (q.knownRecipes ??= new Set()).add('made:' + r.key); }
/** how a recipe's part is called when nothing in the pack answers to it */
export const partKey = (m: string, pool: { key: string }[], all: () => { key: string; tags?: string[] }[]) => (m.startsWith('#') ? pool.find((it) => (itemDef(it.key).tags || []).includes(m.slice(1)))?.key ?? all().find((d) => (d.tags || []).includes(m.slice(1)))?.key ?? '' : m);
