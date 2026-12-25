// THE ARCHIVE'S WALL MATERIAL (round 41): one shader for all of it. Inside a room the fragment is lit by that room's
// tubes and practical (./light.ts), shaded into the corners, and by the focused room's shadowed key lamp; outside, on the
// cut faces and the pipes, by the haze and by what spills out of the rooms near it. Glowing parts read their level from
// the same textures, so a lamp and the light it throws are always one thing. Depth and distance from the cells' field
// fade into the fluorescent haze.
import * as THREE from 'three';
import { ROOM_GLSL } from './light';
import { FIELD } from './plan';

export function wallMaterial(arr: THREE.DataArrayTexture, u: Record<string, { value: unknown }>, way: { value: THREE.DataTexture }, find = false): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ side: THREE.FrontSide }); if (find) m.defines = { ...m.defines, ARCH_FIND: '' };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, { aArr: { value: arr }, aTW: way });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aUv; attribute vec4 aC; attribute vec3 aI; varying vec2 vU; varying vec4 vC; flat varying vec2 vI; varying float vP; varying vec3 vW;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vU = aUv; vC = vec4(aC.rgb / 255.0, aC.a); vI = aI.xy; vP = aI.z;
        #ifdef USE_INSTANCING
        vW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        #else
        vW = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        precision highp sampler2DArray; uniform sampler2DArray aArr; uniform highp sampler2D aTW;
        varying vec2 vU; varying vec4 vC; flat varying vec2 vI; varying float vP; varying vec3 vW;
        ${ROOM_GLSL}`)
      .replace('#include <map_fragment>', 'vec3 aTx = texture(aArr, vec3(vU, floor(vC.a + 0.5))).rgb; aTx = mix(vec3(dot(aTx, vec3(0.3, 0.59, 0.11))), aTx, 0.94); diffuseColor.rgb = aTx * vC.rgb;')
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
      {
        vec3 aN = inverseTransformDirection(normal, viewMatrix);
        int aR = int(floor(vI.x + 0.5)); int gk = int(vI.y + 0.5);
        vec3 lit = vec3(0.0), glow = vec3(0.0);
        // what hangs across the front steps aside when the eye comes close
        if (aR < 0 && vW.z > 0.04) { float nz = (cameraPosition.z - vW.z - 1.5) / 1.3; vec2 bq = floor(mod(gl_FragCoord.xy, 2.0)); if (nz < 1.0 && nz < (bq.x + 2.0 * abs(bq.x - bq.y) + 0.5) / 4.0) discard; }
        #ifdef ARCH_FIND
        aR = aRoomAt(vW.xy);
        #endif
        if (float(aR) != aKey) reflectedLight.directDiffuse = vec3(0.0);
        if (aR >= 0) {
          vec4 rb = aT(aR, 0), rz = aT(aR, 1), rc = aT(aR, 2), rl = aT(aR, 3), ra = aT(aR, 6), rg = aT(aR, 7);
          vec3 tub = vec3(0.0); float am = 0.0;
          for (int i = 0; i < 3; i++) { if (float(i) >= rz.z) break; am += rl[i]; if (rl[i] < 0.002) continue; vec3 L; float k = aTube(i, rb, rz, vW, L); tub += vec3(k * max(0.0, dot(aN, L) * 0.86 + 0.14) * rl[i]); }
          am /= rz.z;
          lit = rc.rgb * tub;
          vec4 rp = aT(aR, 4), pc = aT(aR, 5);
          if (rl.w > 0.0 && rp.w > 0.0) { vec3 l = rp.xyz - vW; float d2 = dot(l, l), f = max(0.0, 1.0 - d2 / (rp.w * rp.w)); lit += pc.rgb * rl.w * f * f / (d2 + 0.25) * max(0.0, dot(aN, l * inversesqrt(d2 + 1e-4)) * 0.85 + 0.15); }
          // the corners of a room, where the light has bounced its last
          vec3 q = vec3(min(vW.x - rb.x, rb.y - vW.x), min(vW.y - rb.z, rb.w - vW.y), vW.z - rz.x);
          vec3 oc = 1.0 - 0.5 * exp(-max(q, 0.0) * vec3(2.2, 3.0, 2.2)); oc = mix(oc, vec3(1.0), step(0.5, abs(aN)));
          float bz = max(0.0, q.z); float occ = oc.x * oc.y * oc.z;
          lit *= mix(occ, 1.0, 0.25);
          lit += ra.rgb * am * occ * (0.8 + 0.2 * aN.y);
          lit += ra.rgb * 0.05 * occ;
          // the haze behind a room comes in through its openings
          lit += aHaze.rgb * rg.x * (0.075 + 0.62 * exp(-bz * 1.1) * max(0.0, aN.y) + 0.16 * exp(-bz * 0.9)) * occ + vec3(1.0, 0.76, 0.4) * rg.z * (0.5 + 1.6 * exp(-bz * 0.5)) * occ;
          if (gk == 1) glow = rc.rgb * rl[int(vP + 0.5)] * 1.7 + rc.rgb * 0.012;
          else if (gk == 2) glow = pc.rgb * (rl.w * 0.8 + 0.01);
          else if (gk == 3) glow = aHaze.rgb * rg.x * vP * 0.8 + ra.rgb * am * 0.25;
          else if (gk == 5) glow = vec3(1.0, 0.72, 0.32) * rg.y * vP * (0.25 + 1.1 * aTx);
        } else {
          // outside: the haze's own light from above and in front, and the rooms' spill
          vec3 sp = aSpill(vW.xy);
          lit = aHaze.rgb * (0.34 + 0.22 * aN.y + 0.12 * aN.z) * 1.05 + sp * (0.05 + 0.055 * max(0.0, aN.z) + 0.05 * abs(aN.y));
        }
        if (gk == 4) { int wi = int(floor(vP)); float s = fract(vP) / 0.98; vec4 w = texelFetch(aTW, ivec2(wi, 0), 0); float d = w.y > 0.5 ? 1.0 - s : s; float on = smoothstep(w.x + 0.002, w.x - 0.03, d); float hd = exp(-pow((d - w.x) * 14.0, 2.0)) * w.z; glow = vec3(1.0, 0.72, 0.30) * (on * w.w * (0.9 + 0.1 * sin(aTime * 3.0 + s * 30.0)) + hd * 7.0) + vec3(0.02, 0.016, 0.01); }
        else if (gk == 6) glow = diffuseColor.rgb * vP;
        else if (gk == 7) glow = diffuseColor.rgb * (sin(aTime * (1.0 + fract(vP * 7.3) * 3.0) + vP * 40.0) > 0.2 ? 3.2 : 0.15);
        reflectedLight.directDiffuse += lit * diffuseColor.rgb;
        totalEmissiveRadiance += glow * (gk == 4 || gk == 6 || gk == 7 ? vec3(1.0) : max(vec3(0.25), vC.rgb));
      }`)
      .replace('#include <opaque_fragment>', `
        {
          float zk = 1.0 - exp(min(0.0, vW.z + 5.2) * 0.075);
          vec2 fo = max(vec2(0.0), abs(vW.xy - vec2(${((FIELD.x0 + FIELD.x1) / 2).toFixed(1)}, ${((FIELD.y0 + FIELD.y1) / 2).toFixed(1)})) - vec2(${((FIELD.x1 - FIELD.x0) / 2 - 8).toFixed(1)}, ${((FIELD.y1 - FIELD.y0) / 2 - 6).toFixed(1)}));
          float ek = 1.0 - exp(-dot(fo, fo) * 0.0011);
          float hz = clamp(zk + ek * 0.95 - zk * ek, 0.0, 0.97);
          vec3 hc = aHaze.rgb * (0.40 + 0.16 * sin(vW.x * 0.05 + aTime * 0.05) * sin(vW.y * 0.07 + 1.3) + 0.1 * smoothstep(-40.0, 40.0, vW.y)) * aHaze.w;
          outgoingLight = mix(outgoingLight, hc, hz);
        }
        #include <opaque_fragment>`);
  };
  return m;
}
