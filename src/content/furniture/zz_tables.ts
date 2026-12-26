// Furniture: THE CRAFTING TABLES (round 43): a table for each kind of work, put up in build mode (src/build/shelves.ts)
// and sat down at with N (src/craft/tables). The tops and their tools are Blender models (tools/blender/fam_build.py:
// tbl_* and set_*); 'craft_*' says what a table is for. The old workbenches keep their 'workbench' tag and are the
// wood and metal table.
import { defObj } from '../../world/objects';
import type { ModelBuilder } from '../../gfx/modelBuilder';
import { blBuild } from '../../items/glbModels';

const T = ['build', 'buildable', 'station', 'surface'], PL = 'q_rough_plank', DW = 'wood_dark';
/** a tool of the trade standing on the top */
const put = (mb: ModelBuilder, name: string, x: number, y: number, z: number, yaw = 0, s = 1, glow?: string) => { mb.push().translate(x, y, z).rotateY(yaw).scale(s, s, s); if (glow) { blBuild(mb, name, 'main'); blBuild(mb, name, glow, 0.9); } else blBuild(mb, name); mb.pop(); };
/** its Blender table, or a plain one until that is in; the top's height */
function base(mb: ModelBuilder, name: string, h: number) {
  if (blBuild(mb, name)) return h;
  for (const x of [-0.86, 0.86]) for (const z of [-0.34, 0.34]) mb.box(x, 0, z, 0.08, h - 0.05, 0.08, DW);
  mb.box(0, h - 0.05, 0, 1.9, 0.05, 0.84, PL, { uvScale: 1.4 }); return h;
}
const table = (key: string, name: string, craft: string, h: number, height: number, desc: string, model: (mb: ModelBuilder) => void, light?: { color: number; y: number }, extra: string[] = []) => defObj({
  key, name, w: 2, d: 1, height, block: 'table', surface: h, sound: 'wood', flammable: 0.4, hp: 380, tags: [...T, craft, ...extra], desc, model,
  ...(light ? { light: { color: light.color, intensity: 0.85, radius: 4.5, y: light.y, kind: 'lamp' as const, power: false } } : {}),
});

table('bld_sew_table', 'Sewing Table', 'craft_sew', 0.78, 1.25, 'A treadle under it, a black machine on top with gold leaves worn off by somebody else\'s hands.', (mb) => {
  const y = base(mb, 'tbl_sew', 0.78);
  put(mb, 'set_sew', -0.05, y, 0.02, 0, 1.35); put(mb, 'set_spools', 0.62, y, -0.16, -0.25, 0.95); put(mb, 'set_rolls', -0.66, y, -0.1, 0.2, 0.95); put(mb, 'set_lamp', 0.36, y, -0.24, 2.6, 1, 'glow');
}, { color: 0xffd890, y: 1.15 });
table('bld_med_table', 'Medical Table', 'craft_med', 0.86, 1.6, 'White enamel you can wipe down. Bottles in a row, a flame, a mortar with something grey dried in it.', (mb) => {
  const y = base(mb, 'tbl_med', 0.86);
  put(mb, 'set_burner', -0.52, y, 0.02, 0.4, 1.35); put(mb, 'set_mortar', 0.05, y, 0.12, 0, 1.4); put(mb, 'set_tray', 0.5, y, 0.1, 0.1, 1.2); put(mb, 'set_lamp', 0.72, y, -0.2, 2.7, 0.95, 'glow');
}, { color: 0xeaf4ff, y: 1.25 });
table('bld_elec_bench', 'Electronics Bench', 'craft_elec', 0.86, 1.56, 'A green mat, an iron in its spring, a ring lamp, a scope that still draws a line.', (mb) => {
  const y = base(mb, 'tbl_elec', 0.86);
  put(mb, 'set_solder', -0.32, y, 0.0, 0.3, 1.4); put(mb, 'set_lens', 0.12, y, -0.1, -0.5, 1.4, 'glow'); put(mb, 'set_scope', 0.62, y, -0.12, -0.35, 1.25, 'screen');
}, { color: 0xd8ecff, y: 1.3 });
table('bld_research_table', 'Research Table', 'craft_research', 0.8, 1.6, 'For things nobody has a name for. You take them apart, slowly, and write down what they were.', (mb) => {
  const y = base(mb, 'tbl_research', 0.8);
  put(mb, 'set_micro', -0.5, y, -0.05, 0.5, 1.35); put(mb, 'set_lens', 0.1, y, -0.12, -0.4, 1.4, 'glow'); put(mb, 'set_tray', 0.42, y, 0.16, -0.15, 1.1); put(mb, 'set_lamp', 0.72, y, -0.18, 2.7, 1.05, 'glow');
}, { color: 0xffe0a0, y: 1.2 });

// ---------------------------------------------------------------- a floor of boards
defObj({
  key: 'bld_plank_floor', name: 'Plank Floor', height: 0.06, block: 'none', sound: 'wood', flammable: 0.5, hp: 220, tags: ['build', 'buildable', 'bld_floor'],
  desc: 'Boards nailed down over the carpet. Dry feet, and you hear who is walking.',
  model: (mb) => {
    for (const z of [-0.36, 0.36]) mb.box(0, 0, z, 0.98, 0.025, 0.06, DW);
    for (let i = 0; i < 6; i++) { const x = -0.4 + i * 0.163; mb.box(x, 0.024, 0, 0.154, 0.024, 0.985 - (i % 3) * 0.012, PL, { uvScale: 1.3, color: [0xffffff, 0xeadcc8, 0xf6ead8, 0xdccab4][i % 4] }); for (const z of [-0.36, 0.36]) mb.sphere(x, 0.05, z, 0.008, 4, 3, 'chrome', { color: 0x8a8e92 }); }
  },
});
