// WARMING UP (round 41): one of everything a room can be made of, a millimetre high in front of the eye for the first
// frames of the way in and then kept, unseen, until the Archive closes. Its shaders are built (and stay built) while the
// wall is still coming on, so a room that comes alive during a flight never stops the picture.
import * as THREE from 'three';
import { worldMaterial } from '../../../gfx/materials';
import type { FKey, FMats } from '../scene/pixtex';
import { at, cbox } from '../monitor/props';
import type { Fx } from './fx';
import { Kit } from './kit';
import { litTree } from './light';

const ITEMS = ['flashlight', 'lantern', 'camera', 'water_bottle', 'crowbar'], BEASTS = ['stalker', 'mulcher', 'hollow', 'gaunt_wolf', 'lumenmoth'], FRAMES = 12;
export class Warm {
  group = new THREE.Group(); private kit: Kit; private n = 0;
  constructor(mats: FMats, fx: Fx, low: boolean) {
    const k = this.kit = new Kit(mats, fx, 40, 4, low, [0, 0, 0]);
    try {
      k.unit(['jumpsuit', 'boots_work'], { seed: 3 }); for (const i of ITEMS) k.item(i, [0, 0, 0]); for (const b of BEASTS) k.beast(b, {});
      const box = () => new THREE.BoxGeometry(1, 1, 1);
      for (const key of Object.keys(mats) as FKey[]) k.b.add(key, cbox(0.5, 0.5, 0.5, 0.02), 0xffffff, at(0, 0.5, 0));
      for (const o of [{}, { unlit: true }, { cutout: true }, { doubleSide: true }, { cutout: true, doubleSide: true }, { transparent: true }]) { const m = new THREE.Mesh(box(), worldMaterial(o)); k.add(m); }
    } catch (e) { console.warn('[archive] warm', e); }
    k.close(); litTree(k.g); this.group.add(k.g); this.group.scale.setScalar(0.0004);
    k.g.traverse((o) => { o.frustumCulled = false; });
  }
  /** in front of the eye for the first frames, then out of the way */
  tick(cam: THREE.PerspectiveCamera) {
    if (!this.group.visible) return;
    this.group.position.set(0, 0, -1).applyMatrix4(cam.matrixWorld); if (this.n++ > FRAMES) this.group.visible = false;
  }
  dispose() { this.kit.dispose(); this.group.clear(); }
}
