// THE TROPHY STUDIO (round 34): the achievement icons for Steam, shot from the real trophy models (rooms/trophies.ts)
// through the menu rooms' own pipeline (monitor/stage.ts: the low-res target, the post pass, its grade and bloom):
// each trophy on its mount in front of a glazed tile wall washed in its category's light, a warm key, a cool fill
// and a rim from behind. `?achstudio` (src/main.ts) opens it at 256 x 256; scripts/steam-ach.mjs --icons drives it:
//   window.__studio.list()          the API names
//   await window.__studio.shot(api) { png, gray }: the achieved icon and its locked twin (greyscale, darker), data URLs
import * as THREE from 'three';
import { MenuStage, type StageRoom, type Hot, type Grade } from '../monitor/stage';
import { facetMats, type FMats } from '../scene/pixtex';
import { FacetBuilder, at, cbox, glowCard } from '../monitor/props';
import { STEAM_ACHIEVEMENTS } from '../../../platform/achievementDefs';
import { trophyModel, CAT_STYLE } from './trophies';

class Studio implements StageRoom {
  id = 'studio';
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(27, 1, 0.1, 20);
  hots: Hot[] = [];
  grade: Grade = { exposure: 1.08, lift: [0.94, 0.95, 1.0], gain: [1.06, 1.0, 0.94], vig: 0.62, sat: 1.22, contrast: 1.18, haze: 0, ao: 0.8, aoRad: 0.1, scatter: 0.22, bounce: 0.24 };
  private wall: THREE.Group;
  private halo: THREE.Mesh;
  private key = new THREE.SpotLight(0xffe8c8, 22, 7, 0.42, 0.55, 1.4);
  private fill = new THREE.PointLight(0xc8dcff, 2.2, 6, 1.6);
  private rim = new THREE.SpotLight(0xffffff, 22, 6, 0.55, 0.7, 1.4);
  private wash = new THREE.SpotLight(0xffffff, 6, 6, 0.8, 0.9, 1.3);
  private hemi = new THREE.HemisphereLight(0xe8eef8, 0x3a3028, 0.55);
  private cur: THREE.Object3D | null = null;
  private wallMat: THREE.Material[] = [];
  constructor(private mats: FMats) {
    const S = this.scene;
    S.background = new THREE.Color(0x05060a);
    // the wall: glazed tiles over a dado, a floor of polished slab (built once; tinted per category by the lights)
    const b = new FacetBuilder();
    b.add('tile', cbox(6, 4, 0.1, 0.004), 0x3e4644, at(0, 1.6, -1.6), { uv0: [0, 0] });
    b.add('floor', cbox(6, 0.1, 4, 0.004), 0x2e302c, at(0, -0.05, 0), { uv0: [0, 0] });
    this.wall = b.build(mats, { cast: false, receive: true });
    this.wall.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) this.wallMat.push(m.material as THREE.Material); });
    this.halo = glowCard(2.0, 2.0, 0xffffff, 0.3);
    this.halo.position.set(0, 0.55, -1.54);
    this.key.position.set(-1.5, 2.4, 1.8); this.key.target.position.set(0, 0.35, 0);
    this.key.castShadow = true; this.key.shadow.mapSize.set(1024, 1024); this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.01;
    this.fill.position.set(1.7, 0.9, 1.5);
    this.rim.position.set(0.4, 1.8, -1.3); this.rim.target.position.set(0, 0.4, 0);
    this.wash.position.set(0, -0.2, -0.6); this.wash.target.position.set(0, 1.2, -1.6);
    S.add(this.wall, this.halo, this.key, this.key.target, this.fill, this.rim, this.rim.target, this.wash, this.wash.target, this.hemi);
    this.cam.position.set(0, 0.78, 2.35); this.cam.lookAt(0, 0.4, 0);
  }
  async set(api: string) {
    const def = STEAM_ACHIEVEMENTS.find((a) => a.api === api);
    if (!def) throw new Error('no achievement ' + api);
    if (this.cur) this.scene.remove(this.cur);
    const t = trophyModel(def, this.mats);
    t.root.rotation.y = -0.38;
    this.scene.add(t.root);
    this.cur = t.root;
    await t.ready;
    const st = CAT_STYLE[def.cat];
    this.rim.color.setHex(st.light); this.wash.color.setHex(st.light);
    (this.halo.material as THREE.MeshBasicMaterial).color.setHex(st.light);
    this.scene.background = new THREE.Color(st.back);
    // frame the piece: its box fills the square with a margin, seen from a little above
    t.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(t.root), s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const half = Math.max(s.y * 0.5, s.x * 0.5, 0.4) * 1.02;
    const dist = half / Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2)) + s.z * 0.5;
    this.cam.position.set(c.x, c.y + dist * 0.17, dist); this.cam.lookAt(c.x, c.y - half * 0.02, 0);
  }
  update(_dt: number, _t: number, _full: boolean) { /* still */ }
  frame(aspect: number) { this.cam.aspect = aspect; this.cam.updateProjectionMatrix(); }
}

function gray(src: string): Promise<string> {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
      const c = cv.getContext('2d')!;
      c.filter = 'grayscale(1) brightness(0.5) contrast(1.15)';
      c.drawImage(img, 0, 0);
      res(cv.toDataURL('image/png'));
    };
    img.src = src;
  });
}

export async function runStudio() {
  document.getElementById('boot')?.classList.add('gone');
  const host = document.createElement('div');
  Object.assign(host.style, { position: 'fixed', left: '0', top: '0', width: '256px', height: '256px', overflow: 'hidden', background: '#000' });
  document.body.append(host);
  const stage = new MenuStage(host);
  stage.quality = 'high';
  const mats = facetMats(false);
  const room = new Studio(mats);
  stage.add(room); stage.show('studio');
  await new Promise((r) => setTimeout(r, 300));
  (window as unknown as { __studio: unknown }).__studio = {
    list: () => STEAM_ACHIEVEMENTS.map((a) => a.api),
    shot: async (api: string) => {
      await room.set(api);
      stage.capture(1 / 60);
      const png = stage.capture(1 / 60);
      return { png, gray: await gray(png) };
    },
  };
}
