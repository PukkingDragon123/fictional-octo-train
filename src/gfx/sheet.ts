// THE SHEET LOOK (round 47): the shading of the item sheets (docs/style), for whole first-person scenes. Three things make
// it: the light falls in a few clean steps, metal catches a stepped highlight, and every shape has one crisp dark pixel
// round it wherever something lies behind it. The steps are a uniform the renderer turns on for the close-up pass only
// (PixelRenderer.overlaySheet); the line is found in the pass's depth when it is laid over the world.
export const SHEET = { uSheet: { value: 0 } };
/** in a Lambert fragment shader, in place of envmap_fragment: `outgoingLight` in steps. `sheen` is a float expression */
export const sheetLight = (sheen: string, on = 'uSheet > 0.5', /** light tops out a little over this: what is held right under a lamp keeps its colour */ cap = '99.0') => /* glsl */`
#include <envmap_fragment>
if (${on}) {
  vec3 sAl = max(diffuseColor.rgb, vec3(0.004));
  vec3 sLi = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / sAl;
  float sL = max(max(sLi.r, sLi.g), max(sLi.b, 1e-4));
  float sC = sL > ${cap} ? ${cap} + 0.3 * (1.0 - exp(${cap} - sL)) : sL; sLi *= sC / sL; sL = sC;
  ivec2 sIp = ivec2(mod(gl_FragCoord.xy, 2.0));
  float sD = (float(int[4](0, 2, 3, 1)[sIp.y * 2 + sIp.x]) + 0.5) / 4.0 - 0.5;
  float sQ = floor(sqrt(sL) * 7.0 + 0.5 + sD * 0.42) / 7.0;
  outgoingLight = sAl * sLi * (sQ * sQ / sL) + totalEmissiveRadiance;
  vec3 sV = normalize(vViewPosition), sR = reflect(-sV, normal);
  float sS = step(0.8, dot(sR, normalize(vec3(-0.35, 0.62, 0.7)))) * 0.55 + step(0.945, dot(sR, normalize(vec3(-0.35, 0.62, 0.7)))) * 0.7 + step(0.9, dot(sR, normalize(vec3(0.75, 0.25, 0.6)))) * 0.3;
  outgoingLight += (sAl * 0.7 + 0.3) * sS * (${sheen}) * min(1.0, sL * 0.9);
}
`;
/** one dark pixel on the far side of every step in depth. Depth is straight across any flat face (it goes with 1/z), so
 *  what is left after the face's own slope is an edge. Wants uniforms tDepth, uLowRes; returns 0..1 */
export const SHEET_INK = /* glsl */`
float inkAt(vec2 uv, float thr) {
  vec2 o = 1.0 / uLowRes; float c = 1.0 - texture2D(tDepth, uv).r;
  float l = 1.0 - texture2D(tDepth, uv - vec2(o.x, 0.0)).r, r = 1.0 - texture2D(tDepth, uv + vec2(o.x, 0.0)).r;
  float d = 1.0 - texture2D(tDepth, uv - vec2(0.0, o.y)).r, u = 1.0 - texture2D(tDepth, uv + vec2(0.0, o.y)).r;
  float l2 = 1.0 - texture2D(tDepth, uv - vec2(2.0 * o.x, 0.0)).r, r2 = 1.0 - texture2D(tDepth, uv + vec2(2.0 * o.x, 0.0)).r;
  float d2 = 1.0 - texture2D(tDepth, uv - vec2(0.0, 2.0 * o.y)).r, u2 = 1.0 - texture2D(tDepth, uv + vec2(0.0, 2.0 * o.y)).r;
  // how much nearer the neighbour is than this face would be there, by the slope on either side of the step
  float a = min(l - c - (c - r), l - c - abs(l2 - l)), b = min(r - c - (c - l), r - c - abs(r2 - r)), e = min(d - c - (c - u), d - c - abs(d2 - d)), f = min(u - c - (c - d), u - c - abs(u2 - u));
  return step(thr * max(c, 1e-5), max(max(a, b), max(e, f)));
}
`;
