// SOFT LIGHT ON THE WEB (round 43): halos and pilot lamps, one instanced draw, added to the picture.
import * as THREE from 'three';
import { NEAR_Z } from './webmat';
const MAX = 160, M = new THREE.Matrix4();
export class Glows {
  readonly mesh: THREE.InstancedMesh; private c: THREE.InstancedBufferAttribute; private n = 0;
  constructor() {
    const g = new THREE.PlaneGeometry(1, 1); this.c = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); this.c.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iC', this.c);
    this.mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec3 iC; varying vec3 c; varying vec2 v; void main() { c = iC; v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); ${NEAR_Z} }`, fragmentShader: 'varying vec3 c; varying vec2 v; void main() { float r = length(v), a = max(0.0, 1.0 - r); a = a * a * (0.55 + 0.45 * a); gl_FragColor = vec4(c * a, a); }' }), MAX); this.mesh.frustumCulled = false; this.mesh.count = 0;
  }
  begin() { this.n = 0; }
  put(x: number, y: number, z: number, s: number, c: THREE.Color, k: number) { if (this.n >= MAX || k <= 0.003) return; M.makeScale(s, s, 1); M.setPosition(x, y, z); this.mesh.setMatrixAt(this.n, M); this.c.setXYZ(this.n, c.r * k, c.g * k, c.b * k); this.n++; }
  end() { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = true; this.c.needsUpdate = true; }
  dispose() { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}
