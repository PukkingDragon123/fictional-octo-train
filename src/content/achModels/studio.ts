// THE ACHIEVEMENT STUDIO (round 34): `?achstudio` (src/main.ts). Each achievement's bespoke model (index.ts) is
// centred, scaled and shot from its heroic angle so it fills about 80% of the square, under a bright warm key from
// the upper left, a rim in its category's light from behind, a cool kicker and a room environment for the metals;
// the 256 px render goes through the pixel finish (pixel.ts). scripts/steam-ach.mjs --icons drives it:
//   window.__studio.list()          the API names that have a model
//   await window.__studio.shot(api) { png, gray } (256 x 256 data URLs) or null when the achievement has no model
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { STEAM_ACHIEVEMENTS } from '../../platform/achievementDefs';
import { achModel, ACH_MODELS } from './index';
import { finish, toPng, CAT_LOOK } from './pixel';

const R = 256;

export async function runStudio() {
  document.getElementById('boot')?.classList.add('gone');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(R, R, false);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  Object.assign(renderer.domElement.style, { position: 'fixed', left: '0', top: '0', width: R + 'px', height: R + 'px', background: '#000' });
  document.body.append(renderer.domElement);

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 40);
  scene.add(cam);
  // the lights ride with the camera, so every icon is lit the same way whatever its angle
  const key = new THREE.DirectionalLight(0xfff0dc, 3.4);
  key.position.set(-2.2, 2.6, 2.4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0005; key.shadow.normalBias = 0.015;
  Object.assign(key.shadow.camera, { left: -0.8, right: 0.8, top: 0.8, bottom: -0.8, near: 0.5, far: 8 });
  const rim = new THREE.DirectionalLight(0xffffff, 3.2); rim.position.set(2.4, 1.6, -2.4);
  const kick = new THREE.DirectionalLight(0xbfd8ff, 1.3); kick.position.set(-2.6, -0.6, -1.6);
  const fill = new THREE.HemisphereLight(0xe8eef8, 0x2a2018, 0.75);
  for (const l of [key, rim, kick]) { cam.add(l); scene.add(l.target); }
  scene.add(fill);

  let cur: THREE.Object3D | null = null;
  const grab = document.createElement('canvas'); grab.width = R; grab.height = R;
  const gc = grab.getContext('2d', { willReadFrequently: true })!;

  const shot = async (api: string, raw = false) => {
    const def = STEAM_ACHIEVEMENTS.find((a) => a.api === api);
    const m = achModel(api);
    if (!def || !m) return null;
    if (cur) { scene.remove(cur); cur.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh) q.geometry.dispose(); }); }
    const obj = m.build();
    const holder = new THREE.Group(); holder.add(obj); scene.add(holder); cur = holder;
    // centre it and size it to a sphere of 0.6
    holder.updateMatrixWorld(true);
    const sph = new THREE.Box3().setFromObject(holder).getBoundingSphere(new THREE.Sphere());
    const s = 0.6 / Math.max(1e-4, sph.radius);
    obj.position.copy(sph.center).multiplyScalar(-1);
    holder.scale.setScalar(s);
    holder.updateMatrixWorld(true);
    // the heroic angle
    const v = m.view ?? {};
    const yaw = THREE.MathUtils.degToRad(v.yaw ?? 20), pitch = THREE.MathUtils.degToRad(v.pitch ?? -10);
    cam.fov = v.fov ?? 30; cam.zoom = 1; cam.clearViewOffset();
    const dist = 0.6 / Math.sin(THREE.MathUtils.degToRad(cam.fov / 2)) * 1.1;
    cam.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist);
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    // fill the frame: the projected extent of every vertex, then zoom and shift (both linear in screen space)
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    const p = new THREE.Vector3();
    holder.traverse((o) => {
      const q = o as THREE.Mesh;
      if (!q.isMesh) return;
      const pos = q.geometry.attributes.position as THREE.BufferAttribute;
      const step = Math.max(1, Math.floor(pos.count / 4000));
      for (let i = 0; i < pos.count; i += step) { p.fromBufferAttribute(pos, i).applyMatrix4(q.matrixWorld).project(cam); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
    });
    const fillK = v.fill ?? 0.8;
    const h = Math.max((x1 - x0) / 2, (y1 - y0) / 2), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    cam.zoom = fillK / h;
    cam.setViewOffset(R, R, (cx * cam.zoom * R) / 2, (-cy * cam.zoom * R) / 2, R, R);
    cam.updateProjectionMatrix();
    rim.color.setHex(CAT_LOOK[def.cat].rim);
    renderer.render(scene, cam);
    gc.clearRect(0, 0, R, R);
    gc.drawImage(renderer.domElement, 0, 0);
    if (raw) return { png: grab.toDataURL('image/png'), gray: '' };
    const f = finish(gc.getImageData(0, 0, R, R), def.cat);
    return { png: toPng(f.art), gray: toPng(f.locked) };
  };
  (window as unknown as { __studio: unknown }).__studio = { list: () => Object.keys(ACH_MODELS), shot };
}
