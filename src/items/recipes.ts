/**
 * Crafting recipes. Inputs reference an item key or a tag ("#hammer"). Tools
 * (keep: true) are required but not consumed (they may lose condition).
 * Drainables (thread, tape, glue) consume `uses` fractions instead of items.
 */
import { findOf, isPage } from '../game/archive/gives';

export interface RecipeInput {
  item: string;             // item key, or '#tag' for any item with that tag
  count?: number;           // default 1
  keep?: boolean;           // tool: not consumed
  uses?: number;            // drainable fraction consumed (0..1)
  fluid?: [string, number]; // fluid type + litres consumed from a container
}

export interface RecipeOutput { item: string; count?: number; fluid?: [string, number]; }

export interface Recipe {
  key: string;
  name: string;
  category: 'survival' | 'medical' | 'cooking' | 'carpentry' | 'electrical' | 'tailoring' | 'weapons' | 'farming' | 'trapping' | 'misc' | 'anomaly';
  inputs: RecipeInput[];
  outputs: RecipeOutput[];
  time: number;             // seconds of real-time action at skill 0
  skill?: [string, number]; // required skill level
  xp?: [string, number];
  needs?: ('fire' | 'stove' | 'workbench' | 'bench2' | 'bench3' | 'water' | 'power' | 'light' | 'surface')[];
  /** it is a page of the book: known only when learned (src/game/archive/gives.ts decides, not the recipe) */
  learned?: boolean;
  anim?: 'craft' | 'hammer' | 'saw' | 'cook' | 'stitch' | 'mix';
  sound?: string;
  desc?: string;
  /** the output takes the input's condition (e.g. sharpening) */
  keepCondFrom?: string;
  /** the finds that teach it when scanned or taken apart (item / object keys) */
  discover?: string[];
}

const REG = new Map<string, Recipe>();
/** the pages that had to be learned before the book was the Institute's (old profiles keep theirs: src/craft/knowledge.ts) */
export const OLD_PAGES = new Set<string>();
export function defRecipe(r: Recipe): Recipe {
  if (r.learned) OLD_PAGES.add(r.key);
  r.learned = isPage(r.key);
  const f = findOf(r.key); if (f && !r.discover?.includes(f)) r.discover = [...(r.discover ?? []), f];
  REG.set(r.key, r); return r;
}
export function recipe(key: string) { return REG.get(key); }
export function allRecipes() { return [...REG.values()]; }
