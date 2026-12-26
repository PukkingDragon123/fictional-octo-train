// (dev) THE NODES' STILLS: each object as it stands in its socket, photographed once, so that a socket is never empty while its
// model is on the way. scripts/stills.mjs
import * as THREE from 'three';
import { CELLS } from '../../../game/archive';
import { fit, look, nodeMat, nodeModel } from './nodes';
export const keys = () => CELLS.filter((c) => c.kind !== 'creature').map((c) => c.id);
let R: THREE.WebGLRenderer | null = null;
export async function shoot(key: string, size: number, span: number): Promise<string> {
  R ??= new THREE.WebGLRenderer({ alpha: true, preserveDrawingBuffer: true, antialias: true, premultipliedAlpha: false }); R.setPixelRatio(1); R.setSize(size, size, false); R.setClearColor(0, 0);
  // (a card facing the viewer is lit half as bright again as its picture: so the picture is that much darker)
  const m = await nodeModel(key), l = look(); l.uLit.value = 1 / 1.5; const o = new THREE.Mesh(m.geo, nodeMat(m.map, m.mr, l)); o.scale.setScalar(fit(m.geo)); o.frustumCulled = false; const s = new THREE.Scene(); s.add(o); const c = new THREE.OrthographicCamera(-span / 2, span / 2, span / 2, -span / 2, 1, 400); c.position.z = 200; s.updateMatrixWorld(true); c.updateMatrixWorld(true); R.render(s, c); return R.domElement.toDataURL('image/png');
}
