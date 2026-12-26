// (dev) THE INHABITANTS' LITTLE PICTURES: each taken from its living model, for the cards on the tree. scripts/jars.mjs
import * as THREE from 'three';
import { species } from '../../../creatures/registry';
import { creatureCells } from '../../../game/archive';
export const keys = () => creatureCells().map((c) => c.species);
/** what lies in the air like a sheet is shown from above */
const FLAT = /^(yk_momen|chess_case|mimic|hollow_rug)$/;
let R: THREE.WebGLRenderer | null = null;
export async function shoot(key: string, size: number): Promise<string> {
  R ??= new THREE.WebGLRenderer({ alpha: true, preserveDrawingBuffer: true, antialias: false }); R.setPixelRatio(1); R.setSize(size, size, false); R.setClearColor(0, 0); const sp = species(key === 'wild' ? 'wild_halls_0' : key) as unknown as { build(): { root: THREE.Object3D }; animateGallery?(r: unknown, t: number): void } | undefined; if (!sp?.build) return '';
  const rig = sp.build(); rig.root.userData.pose = 'idle'; for (let i = 0; i < 12; i++) { try { sp.animateGallery?.(rig, 0.5 + i * 0.05); } catch { /* a pose that wants the world */ } } await new Promise((r) => setTimeout(r, 500)); const s = new THREE.Scene(); for (const [x, y, z, h, k] of [[-3, 4, 4, 0xfff2dc, 11], [4, 1, 2, 0xa8d0ff, 4], [2, 3, -4, 0xc8e8ff, 8]]) { const l = new THREE.DirectionalLight(h, k); l.position.set(x, y, z); s.add(l); } s.add(new THREE.HemisphereLight(0xffffff, 0x9a8a78, 5)); const t = new THREE.Group(); t.add(rig.root); t.rotation.set(FLAT.test(key) ? 0.95 : 0, 0.5, 0); s.add(t); s.updateMatrixWorld(true);
  const bb = new THREE.Box3(), v = new THREE.Vector3(); rig.root.traverse((q) => { const m = q as THREE.SkinnedMesh; if (!m.isMesh || !m.visible) return; const p = m.geometry.attributes.position; if (!p) return; if (m.isSkinnedMesh) m.skeleton.update(); for (let i = 0; i < p.count; i += Math.max(1, Math.floor(p.count / 400))) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); bb.expandByPoint(v); } });
  const c = bb.getCenter(new THREE.Vector3()), z = bb.getSize(new THREE.Vector3()), cam = new THREE.PerspectiveCamera(14, 1, 0.1, 400), h = Math.max(z.y, Math.hypot(z.x, z.z) * 0.8) * 0.56, d = h / Math.tan((7 * Math.PI) / 180) + z.z * 0.5; cam.position.set(c.x, c.y + d * 0.13, c.z + d); cam.lookAt(c); const D = R.getContext(); void D; R.render(s, cam); return R.domElement.toDataURL('image/png');
}
