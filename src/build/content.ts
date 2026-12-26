// Research blueprints (branch 'blueprint') for building and farming.
import { defNode } from '../game/research';

// ---------------------------------------------------------------- blueprints
defNode({ key: 'bp_spikes', branch: 'blueprint', title: 'Rebar Spikes', desc: 'Weld sharpened rebar to a plate. Anything that walks over it regrets it.', cost: 2, icon: 'spikes' });
defNode({ key: 'bp_hatch', branch: 'blueprint', title: 'Bulkhead Hatch', desc: 'A welded door hung in a scrap-plate wall on a spring hinge.', cost: 3, icon: 'door' });
defNode({ key: 'bp_hydro', branch: 'blueprint', title: 'Hydro Rack', desc: 'Two-tier hydroponic rack with grow LEDs. Fast crops, little water, needs power.', cost: 4, icon: 'plant' });
defNode({ key: 'bp_mech_bench', branch: 'blueprint', title: 'Powered Workbench', desc: 'The first mechanical table: motorised vise, grinder, drill press. Counts as a workbench.', cost: 4, icon: 'bench' });
defNode({ key: 'bp_compactor', branch: 'blueprint', title: 'Scrap Compactor', desc: 'A hydraulic platen: three scrap in, one sheet of metal out.', cost: 5, requires: ['bp_mech_bench'], icon: 'press' });
defNode({ key: 'bp_gen_rig', branch: 'blueprint', title: 'Generator Rig', desc: 'Two salvaged motors run backwards off a fuel drum. Power for the whole base.', cost: 5, requires: ['bp_mech_bench'], icon: 'power' });
defNode({ key: 'bp_turret', branch: 'blueprint', title: 'Pipe Sentry', desc: 'A motor-swivelled nail cannon. Shoots anything that is not a friend.', cost: 7, requires: ['bp_gen_rig'], icon: 'turret' });
