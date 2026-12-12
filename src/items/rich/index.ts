// THE REBUILT ITEM MODELS (round 38): items with no real-world model to convert, modelled again at far higher
// detail from the rich kit (./kit.ts): turned and extruded silhouettes, bevels, seams, screws, printed labels,
// wear, glass and lit parts. Each entry replaces the item's whole model (its old one stays as the fallback
// frame its points of interest were written in, src/items/itemMeshes.ts remapPoi).
import type { ModelBuilder } from '../../gfx/modelBuilder';
import { FOOD } from './food';
import { LOOT } from './loot';
import { VALUABLES } from './valuables';

export const RICH: Record<string, (mb: ModelBuilder) => void> = { ...FOOD, ...LOOT, ...VALUABLES };
