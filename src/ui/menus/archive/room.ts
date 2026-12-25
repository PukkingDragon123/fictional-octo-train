// THE ARCHIVE'S STAGE ROOM (round 41): the wall, its light, its camera, as one room of the menu's stage
// (../monitor/stage.ts), so it is drawn through the same pixel post pass in the lab and in a run.
import * as THREE from 'three';
import type { Grade, Hot, StageRoom } from '../monitor/stage';
import { facetMats, disposeFacetMats, type FMats } from '../scene/pixtex';
import { RoomLights, setRoomUniforms } from './light';
import { skinArray } from './skins';
import { wallMaterial } from './wallMat';
import { buildWall, FRAME, type Wall } from './wall';
import { roomOf } from './plan';
import { Power } from './power';
import { Parts } from './parts';
import { Fly } from './fly';
import { LiveRooms } from './live';
import { disposeTwins } from './light';
import { Stray } from './stray';
import { Warm } from './warm';

export class ArchiveRoom implements StageRoom {
  id = 'archive-wall';
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.3, 200);
  hots: Hot[] = [];
  grade: Grade = { exposure: 1.14, lift: [0.95, 0.92, 0.95], gain: [1.08, 1.0, 0.9], vig: 0.42, sat: 1.04, contrast: 1.1, haze: 0, ao: 0.6, aoRad: 0.45, scatter: 0.26, bounce: 0.16 };
  readonly mats: FMats; readonly rl = new RoomLights(); readonly power: Power; readonly wall: Wall; readonly fly = new Fly();
  readonly arr: THREE.DataArrayTexture; readonly mat: THREE.MeshLambertMaterial;
  /** the one real lamp: the room in focus has a shadowed key */
  readonly key = new THREE.SpotLight(0xfff0d8, 0, 14, 0.72, 0.7, 0.7);
  readonly live: LiveRooms; readonly stray: Stray; readonly warm: Warm; readonly parts: Parts; readonly pmat: THREE.MeshLambertMaterial; t = 0;
  constructor(low: boolean) {
    this.mats = facetMats(low);
    setRoomUniforms(this.rl.u);
    this.power = new Power(this.rl);
    this.arr = skinArray(this.mats);
    this.mat = wallMaterial(this.arr, this.rl.u, { value: this.power.wayTex });
    this.wall = buildWall(this.mat);
    this.live = new LiveRooms(this.mats, this.power, this.rl, low);
    this.pmat = wallMaterial(this.arr, this.rl.u, { value: this.power.wayTex }, true); this.parts = new Parts(this.pmat, this.power);
    this.stray = new Stray(this.mats, this.live.fx, this.power, low);
    this.warm = new Warm(this.mats, this.live.fx, low);
    this.scene.add(this.wall.group, this.live.group, this.parts.group, this.stray.group, this.warm.group);
    this.key.castShadow = true; this.key.shadow.mapSize.set(1024, 1024); this.key.shadow.bias = -0.0006; this.key.shadow.normalBias = 0.02; this.key.shadow.camera.near = 0.5; this.key.shadow.camera.far = 14;
    this.key.position.set(1, 3, 3); this.key.target.position.set(0, 0.8, -2);
    this.scene.add(this.key, this.key.target);
    const h = this.rl.u.aHaze.value as THREE.Vector4;
    this.scene.background = new THREE.Color(h.x * 0.62, h.y * 0.62, h.z * 0.62);
  }
  frame(aspect: number) { this.fly.aspect = aspect; this.cam.aspect = aspect; }
  onTick?: (dt: number, t: number) => void;
  update(dt: number, _t: number, full: boolean) {
    if (!full) return;
    this.t += dt;
    this.power.tick(dt, this.t);
    this.fly.apply(this.cam, dt, this.t);
    this.onTick?.(dt, this.t);
    this.parts.tick(dt, this.t);
    this.live.tick(dt, this.t, this.fly, this.cam); this.live.attach(); this.keyLight(dt); this.stray.tick(dt, this.fly); this.warm.tick(this.cam);
    const far = Math.min(1, Math.max(0, (this.fly.d - 9) / 40)); this.grade.exposure = 1.14 + far * 0.3; this.grade.vig = 0.42 - far * 0.2;
    this.wall.lod(this.cam.position);
    this.rl.upload(dt, this.t);
  }
  preRender(r: THREE.WebGLRenderer) { this.live.shoot(r); }
  private keyD = 7.5; private keyK = 0; private keyI = -1;
  /** the one real lamp goes to the room in focus and burns as brightly as its tubes do */
  private keyLight(dt: number) {
    const r = roomOf(this.live.focus), near = r && this.fly.d < 16; const i = near ? r.i : -1;
    if (i !== this.keyI) { this.keyK = Math.max(0, this.keyK - dt * 5); if (this.keyK > 0 && this.keyI >= 0) { this.key.intensity = this.keyK * this.rl.lvl[this.keyI] * this.keyD; return; } this.keyI = i; this.rl.u.aKey.value = i; this.keyD = 7.5 * (this.live.on.get(this.live.focus)?.scene.dim ?? 1); if (r && i >= 0) { const f = FRAME[i], top = Math.min(r.y1 - 0.15, r.y0 + 3.6); this.key.position.set(f.cx + Math.min(1.5, f.w / 2 - 0.3), top, r.zb + 5.4); this.key.target.position.set(f.cx - 0.25, r.y0 + 0.75, r.zb + 1.5); } }
    this.keyK = i < 0 ? 0 : Math.min(1, this.keyK + dt * 2.4); this.key.intensity = i < 0 ? 0 : this.keyK * this.rl.lvl[i] * this.keyD;
  }
  dispose() {
    this.warm.dispose(); this.stray.dispose(); this.live.dispose(); disposeTwins(); this.wall.dispose(); this.parts.dispose(); this.mat.dispose(); this.pmat.dispose(); this.arr.dispose(); this.rl.dispose(); this.power.wayTex.dispose(); this.key.dispose(); this.scene.clear();
    setRoomUniforms(null); disposeFacetMats();
  }
}
