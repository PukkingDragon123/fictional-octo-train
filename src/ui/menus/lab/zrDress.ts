// THE INSTITUTE'S OWN FURNITURE IN THE HUB (round 30): the round's furniture (src/content/furniture/zr_lab.ts, the
// world's own models through ../front/build/props3d.ts world()) in the lab's eye-level rooms.
//   DRESS[room]    [kind, x, z, turn, scale?]   the few pieces a room comes with, art-directed: each where nothing
//                  else is built or ever will be (clear of the stations' sites, the facility upgrades' spots in
//                  ./upgrades.ts, the doors, the dock and Dr. Calder's stand marks), turned to the room
//   the stock      a facility upgrade of the Institute's furniture (src/game/facilityTree.ts, a node with `stock`)
//                  delivers its piece to the commissary's stock once researched: the decorator (../deco) sets it
//                  down wherever the player likes, with the fifty pieces the commissary sells (../deco/furnishings.ts)
import * as THREE from 'three';
import { onMenuRoom, type MenuRoom, type MenuRoomId } from '../menuRooms';
import { world } from '../front/build/props3d';
import { FAC_NODES, facNode, facRank } from '../../../game/facilityTree';
import { bus } from '../../../core/events';
import { owned, addOwned, flag, setFlag } from '../deco/store';

type Spot = [kind: string, x: number, z: number, ry: number, s?: number];
const R = Math.PI / 2;
export const DRESS: Partial<Record<MenuRoomId, Spot[]>> = {
  // the control room: a tea trolley of hush mint parked by the console's end, out of the walk to the dock
  research: [['zr_lab_tea_trolley', -1.05, -2.0, 0.35]],
  // the codex archive: a drafting table under the left stacks' end, a valve radio by the vault, a tea trolley by the desk
  archive: [],
  // the monitor booth: the coffee station and a radiator, the night shift's corner
  monitor: [],
  // unit room 4: the cast-iron radiator under the restraint board, a gurney along the right wall
  subject: [],
};

const groups = new Map<MenuRoomId, THREE.Group>();
function place(room: MenuRoom, spots: Spot[]) {
  let g = groups.get(room.id);
  if (g) { g.removeFromParent(); g.clear(); } else { g = new THREE.Group(); g.name = 'zrDress'; groups.set(room.id, g); }
  for (const [kind, x, z, ry, s] of spots) {
    const o = world(kind);
    o.position.set(x, room.floor.y, z);
    o.rotation.y = ry;
    if (s) o.scale.setScalar(s);
    o.traverse((q) => { q.castShadow = true; q.receiveShadow = true; });
    g.add(o);
  }
  room.scene.add(g);
}
onMenuRoom((room) => { const s = DRESS[room.id]; if (s?.length) place(room, s); });

// dev: re-dress a room from the console while art-directing (window.__zrDress.set('archive', [...]))
if (import.meta.env.DEV) {
  (window as unknown as { __zrDress?: unknown }).__zrDress = {
    DRESS,
    set: async (id: MenuRoomId, spots: Spot[]) => {
      const { menuRooms } = await import('../menuRooms');
      const room = menuRooms().find((r) => r.id === id);
      if (!room) return 'no room ' + id;
      DRESS[id] = spots; place(room, spots); return spots.length;
    },
  };
}

// ---------------------------------------------------------------- the facility deck's furniture, into the stock
/** hand over the piece of every researched furniture upgrade not handed over yet (once each, on this browser) */
function grant() {
  for (const d of FAC_NODES) {
    if (!d.stock || facRank(d.key) < 1 || flag('fac:' + d.key, false)) continue;
    if (owned(d.stock) < 1) addOwned(d.stock, 1);
    setFlag('fac:' + d.key, true);
  }
}
bus.on('researchUnlocked', (k: string) => { if (facNode(String(k))?.stock) grant(); });
queueMicrotask(() => { try { grant(); } catch (e) { console.warn('furniture stock', e); } });
