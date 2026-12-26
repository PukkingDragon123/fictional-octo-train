// Crafting knowledge on the skill tree (the old nodes of branch 'recipe', which cells hold as keys): better hands, new
// hand work; and the pages the open nodes write into the Institute's book (src/game/book.ts). Then the pack lesson.
import { defNode, hasNode, hasUnlock } from '../game/research';
import { book } from '../game/book';
import { GIVES, piecesOf, recOf } from '../game/archive/gives';
import { PIECES } from '../build/pieces';
import { defQuest } from '../game/quests';
import { allRecipes, OLD_PAGES, type Recipe } from '../items/recipes';
import { bus } from '../core/events';

defNode({ key: 'rc_scavenger', branch: 'recipe', title: 'Scavenger\'s Hands', cost: 0, icon: 'hand',
  desc: 'What every debtor works out in the first hour: chair legs come off, shirts tear into strips, scrap takes an edge if you hit it enough.' });
defNode({ key: 'rc_edgework', branch: 'recipe', title: 'Edge Work', cost: 3, requires: ['rc_scavenger'], icon: 'blade',
  desc: 'Strike at a shallow angle and turn the piece. Sharpening takes about a third fewer blows. Blueprint: bind a grip onto sharpened iron for a Scrap Knife.' });
defNode({ key: 'rc_lashing', branch: 'recipe', title: 'Lashing Knots', cost: 3, requires: ['rc_scavenger'], icon: 'rope',
  desc: 'Square lashing, half hitches, a frapping turn. Bindings and braids need fewer wraps.' });
defNode({ key: 'rc_crude_tools', branch: 'recipe', title: 'Crude Tools', cost: 5, requires: ['rc_edgework', 'rc_lashing'], icon: 'hammer',
  desc: 'Blueprint: a stone lashed into a split handle makes a Crude Hammer. Everything you bind by hand comes out sound.' });
defNode({ key: 'rc_bench', branch: 'recipe', title: 'Bench Craft', cost: 4, requires: ['rc_scavenger'], icon: 'bench',
  desc: 'Jigs, clamps and a sense of order. Assembling recipes at a workbench goes a third faster.' });
defNode({ key: 'rc_tailor', branch: 'recipe', title: 'Pattern Cutting', cost: 4, requires: ['rc_scavenger'], icon: 'needle',
  desc: 'Schematics: sew a backpack, a sleeping bag, and every other tailoring pattern that used to come from a magazine.' });
defNode({ key: 'rc_field_medic', branch: 'recipe', title: 'Field Kit', cost: 4, requires: ['rc_scavenger'], icon: 'cross',
  desc: 'Schematics: suture kits, alcohol swabs and the rest of the medical recipes the Institute keeps in binders.' });
defNode({ key: 'rc_schematics', branch: 'recipe', title: 'Recovered Schematics', cost: 8, requires: ['rc_bench'], icon: 'blueprint',
  desc: 'R&D\'s salvage archive, decrypted into the unit\'s suit memory: every remaining schematic, from traps to electronics.' });

/** the old rule, for profiles from before the book: which research node taught an old page */
const oldNode = (r: Recipe) => (r.category === 'tailoring' ? 'rc_tailor' : r.category === 'medical' ? 'rc_field_medic' : 'rc_schematics');

/** the nodes the Institute has open write their pages into the book (new ones too, when a node learns a new trick). The
 *  first time there is a book at all, everything the profile knew before it goes in as well */
export function syncKnowledge() {
  const b = book();
  if (b.fresh) {
    b.fresh = false;
    for (const r of allRecipes()) if (OLD_PAGES.has(r.key) && hasUnlock(oldNode(r))) b.add(r.key);
    for (const pc of PIECES) if (pc.node && hasUnlock(pc.node)) b.add('bp:' + pc.key);
    b.keep();
  }
  for (const id of Object.keys(GIVES)) if (hasNode(id)) for (const k of [...recOf(id), ...piecesOf(id).map((q) => 'bp:' + q)]) b.add(k);
}
bus.on('researchUnlocked', (key: string) => { if (String(key).startsWith('nd_')) try { syncKnowledge(); } catch (e) { console.warn('knowledge', e); } });

// ---------------------------------------------------------------- quests
const has = (m: any, f: string) => !!m?.flags?.has?.(f);
defQuest({
  key: 'cq_cube', title: 'Thumb on the Glass', giver: 'DR. CALDER', category: 'tutorial', auto: true,
  desc: 'That pack on your back is Programme property and it only opens for you. Open it, pack it properly, and put a tool on your hip where you can reach it.',
  objectives: [
    { id: 'open', text: 'Open the field pack: the seal reads your band (I)', check: (m) => has(m, 'pack:opened') },
    { id: 'pack', text: 'Put something in the pack', check: (m) => has(m, 'pack:packed') },
    { id: 'holster', text: 'Draw a tool from the quick-draw holster (` or Y)', check: (m) => has(m, 'pack:holster'), optional: true },
  ],
});
