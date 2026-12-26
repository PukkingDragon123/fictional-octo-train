// What a piece does for you: one plain sentence for the drafting sheet, and its real numbers, each with a little icon.
import { objDef } from '../../world/objects';
import { objMaxHp } from '../../world/debris';
import { wallDef, wallId } from '../../world/defs';
import { wallHpOf } from '../../world/destruction';
import type { IconKind } from '../../ui/machine/decor';
import type { Piece } from '../pieces';

const DOES: Record<string, string> = {
  plate_wall: 'A wall inhabitants cannot break down.', plank_wall: 'A quick wall. It holds for a while.', pipe_rail: 'Stops you walking off an edge.', hatch: 'A steel door. Shut it behind you.', plank_door: 'A door you can shut and lock out the hall with.',
  steel_wall: 'The strongest wall there is.', steel_door: 'The strongest door there is.', deck: 'Solid floor to build on.', steps: 'A step up, to see over things.', plank_floor: 'A dry wooden floor.', pallet: 'Keeps your feet off the wet.', rug: 'Makes a camp feel like a room.',
  mech_bench: 'Makes the harder metal and motor work.', compactor: 'Presses three scrap into one metal sheet.', gen_rig: 'Burns fuel to power the camp around it.', portable_gen: 'Burns fuel to power a small camp.', pole: 'Carries power further from a generator.',
  turret: 'Shoots any inhabitant that comes close.', spikes: 'Hurts whatever walks over it.', metal_barricade: 'Blocks a way with thick steel.', barricade: 'Blocks a way with planks.', tripwire: 'Rings when something crosses it.', jaw_trap: 'Bites and holds what steps in it.', flail: 'Beats back anything within reach.', siren: 'Wails when something hostile comes in.',
  beacon: 'Claims the ground around it as yours.', camp_flag: 'Claims a small camp as yours.', cot: 'A bed. Sleep to heal and pass the night.', bunk: 'A bed. Sleep to heal and pass the night.', table: 'Somewhere to eat, which calms the mind.', radio: 'Lets Dr. Calder call you, and warns you.', plank_chair: 'Sit down and get your breath back.', armchair: 'A soft seat. Rest comes quicker.', sofa: 'Sit, or sleep on it at a pinch.',
  locker: 'Keeps your things safe and dry.', crate: 'Keeps your things where you left them.', shelving: 'Holds a lot, all in plain sight.', tool_chest: 'Drawers for tools and small parts.', filing_cabinet: 'A narrow place for small things.', bookshelf: 'Holds books, and makes a wall kinder.',
  strip_light: 'Lights a room. Crops grow under it.', work_lamp: 'A bright, steady lamp on the grid.', lantern: 'Warm light that needs no power.', floor_lamp: 'A soft light to sit beside.', lamp_pole: 'A hanging light for the way in.', floodlight: 'Lights a whole hall.',
  stove: 'Burns wood. Cook on top of it.', campfire: 'Light it, cook on it, warm up by it.', rain: 'Collects rain. Boil it first.', rain_barrel: 'Collects drips. Boil them first.', condenser: 'Makes clean water out of the air.', still: 'Turns any water into clean water.', counter: 'A clean place to prepare food.', dining_table: 'A proper table for the whole crew.',
  planter: 'Sow seeds in it and grow food.', hydro: 'Grows food fast with very little water.', hydro_tray: 'Grows six plants at twice the speed.', fungus_bed: 'Grows mushrooms in the dark.', pen: 'Keeps a tamed animal fed and safe.', trough: 'Waters every pen beside it.', scarecrow: 'Keeps pests away from the crops.',
  worktable: 'Saw, hammer and build things at it.', machine_bench: 'Makes the finest metal work there is.', sew_table: 'Sew clothes, bags and bandages at it.', med_table: 'Mix medicine and tonics at it.', elec_bench: 'Solder lamps, radios and gadgets at it.', research_table: 'Take finds apart to learn from them.', fab_filament: 'Melts scrap into spools for the printer.', fab_printer: 'Prints researched parts from spools.',
  potted_plant: 'Something green to look at.', tall_plant: 'Something tall and green to look at.', painting: 'Hang it up. It calms the mind.', poster: 'Hang it up. It calms the mind.', wall_clock: 'Tells the time in here.', television: 'Company of a sort. It needs power.', piano: 'Play it and the whole crew feels better.',
};
export const doesLine = (pc: Piece) => DOES[pc.key] ?? pc.desc.split('. ')[0].replace(/\.?$/, '.');

export interface Fact { icon: IconKind | 'heart' | 'shield' | 'reach' | 'rest'; text: string; bad?: boolean }
const HIT: Record<string, [string, number]> = { turret: ['5-8', 7], spikes: ['6', 0], jaw_trap: ['22-32', 0], flail: ['5-9', 1.5] };
const REACH: Record<string, number> = { beacon: 12, camp_flag: 8, gen_rig: 14, portable_gen: 14, pole: 10 };
/** the numbers that matter, most telling first, five at the most */
export function factsOf(pc: Piece): Fact[] {
  const out: Fact[] = [], s = pc.stats ?? {}, d = pc.obj ? objDef(pc.obj) : undefined, hp = pc.kind === 'obj' ? (d && d.height >= 0.18 ? objMaxHp(d) : 0) : wallHpOf(wallDef(wallId(pc.wall!))!);
  const box = d?.container ?? d?.containers?.[0], hit = HIT[pc.key], r = hit?.[1] || REACH[pc.key];
  if (hit) out.push({ icon: 'skull', text: hit[0] }); if (r) out.push({ icon: 'reach', text: `${r} m` }); if (s.power) out.push({ icon: 'bolt', text: (s.power > 0 ? '+' : '') + s.power, bad: s.power < 0 }); if (box) out.push({ icon: 'crate', text: `${box.capacity} kg` });
  if (d?.light?.radius) out.push({ icon: 'lamp', text: `${Math.round(d.light.radius)} m` }); if (s.food) out.push({ icon: 'pot', text: '+' + s.food }); if (s.comfort) out.push({ icon: 'rest', text: '+' + s.comfort }); if (s.def) out.push({ icon: 'shield', text: '+' + s.def });
  if (hp && Number.isFinite(hp)) out.push({ icon: 'heart', text: String(hp) }); return out.slice(0, 5);
}
