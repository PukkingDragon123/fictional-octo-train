// THE CRAFT ROOM'S MODELS (round 47): benches, machines, tools and gauges, built in Blender (tools/blender/ui/cr_*.py) with
// one pixel texture each, drawn in the light of the item sheets (src/gfx/sheet.ts). `craftModel(name)` loads one,
// `part(m, 'saw')` is a mesh group of it; geometry and materials are shared, so nothing here is disposed.
import * as THREE from 'three';
import { uiModel, type UiModel } from '../../ui/kit/uiModel';
import { SHEET, sheetLight } from '../../gfx/sheet';

const mats = new WeakMap<THREE.Texture, Map<string, THREE.MeshLambertMaterial>>();
/** a texture under the sheet's light; `sheen` how much of the lamps it throws back */
export function craftMat(map: THREE.Texture, sheen = 0.15, color = 0xffffff, o: { side?: THREE.Side; key?: string } = {}): THREE.MeshLambertMaterial {
  let c = mats.get(map); if (!c) mats.set(map, (c = new Map())); const k = sheen.toFixed(2) + color + (o.side ?? 0) + (o.key ?? ''), hit = c.get(k); if (hit) return hit;
  const m = new THREE.MeshLambertMaterial({ map, color, side: o.side ?? THREE.FrontSide }); m.name = 'craft';
  m.onBeforeCompile = (s) => { s.uniforms.uSheen = { value: sheen }; s.uniforms.uSheet = SHEET.uSheet; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSheen, uSheet;').replace('#include <envmap_fragment>', sheetLight('uSheen', 'true')); };
  m.customProgramCacheKey = () => 'craft-sheet'; c.set(k, m); return m;
}
/** a part of a model as its own group; tint multiplies its colours (cloth) */
export function part(m: UiModel, name: string, tint = 0xffffff): THREE.Group {
  const g = m.part(name); g.traverse((o) => { const q = o as THREE.Mesh; if (!q.isMesh) return; const s = q.material as THREE.MeshStandardMaterial; q.material = craftMat(m.map, s.metalness > 0.3 ? 0.8 : s.envMapIntensity * 0.4, tint); q.castShadow = q.receiveShadow = true; }); return g;
}
const ready = new Map<string, UiModel>();
export const CRAFT_MODELS = ['cr_wood', 'cr_wood_top', 'cr_wood_kit', 'cr_sew', 'cr_sew_top', 'cr_sew_mc', 'cr_sew_kit'] as const;
export type CraftModel = (typeof CRAFT_MODELS)[number];
export async function craftModel(n: CraftModel): Promise<UiModel> { const m = await uiModel(n); ready.set(n, m); return m; }
/** the model if it is here already */
export const craftNow = (n: CraftModel) => ready.get(n);
/** the light the sheets are seen in: a clean white key from the upper left, a soft fill */
export function sheetLights(g: THREE.Object3D) { g.add(new THREE.HemisphereLight(0xf4f6ff, 0x9a9288, 1.05)); const k = new THREE.DirectionalLight(0xffffff, 1.12); k.position.set(-0.42, 0.75, 0.66); g.add(k, k.target); }
