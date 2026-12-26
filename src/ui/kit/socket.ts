// THE LIT WELL OF A KEY (round 50): the black glass behind a key's picture, with a coloured lamp under it, drawn in whole
// pixels: the light falls off in a few dithered steps, the bezel throws its shadow over the top edge, a glint lies on the
// glass. Dim while the key waits, bright while it is the chosen one, like the sockets of the skill tree.
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
const made = new Map<string, HTMLCanvasElement>();
/** the lamp's colour behind each picture */
export const LAMP: Record<string, number> = { heart: 0xc4241a, map: 0x1c9cbc, clipboard: 0x2f5fc0, letter: 0x1f8f84, coins: 0x2c8a3c, lattice: 0x7040b8, gear: 0xc8701a, lamp: 0xb0402a, compass: 0xdcb878, blueprint: 0xc07a20, speaker: 0x2f7fb8, crt: 0x7a44b0, camera: 0xc4681c, switches: 0x1f8a80, reel: 0xb03028, skull: 0xa8481c, keycap: 0x3560bc };
/** a well w x h, lit by `lamp` with strength k (0..1; kept in eighths) */
export function well(w: number, h: number, lamp: number, k: number): HTMLCanvasElement {
  const q = Math.round(Math.max(0, Math.min(1.25, k)) * 8), key = `${w}x${h}:${lamp}:${q}`, hit = made.get(key); if (hit) return hit; if (made.size > 160) made.clear();
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d')!, im = c.createImageData(w, h), d = im.data, C = [lamp >> 16 & 255, lamp >> 8 & 255, lamp & 255], K = q / 8;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x + 0.5) / w - 0.5, v = (y + 0.5) / h - 0.56, r = Math.hypot(u, v) * 1.75, b = BAY[(y & 3) * 4 + (x & 3)], sh = Math.min(1, 0.32 + (y + 1) / (h * 0.16)) * Math.min(1, 0.6 + (x + 1) / (w * 0.14)), e = Math.min(x, y, w - 1 - x, h - 1 - y);
    let l = Math.max(0, 1 - r) ** 1.05 * K; l = Math.max(0, Math.round(l * 7 + b * 0.9) / 7) * sh; const g = Math.abs(x - y * 0.55 - w * 0.62) < w * 0.045 ? 9 : 0, o = (y * w + x) * 4;
    for (let i = 0; i < 3; i++) { const base = [13, 15, 17][i] * sh + g, hot = C[i] * (0.18 + l * 1.05) * (0.25 + 0.75 * Math.min(1, l * 1.6 + K * 0.12)) + (l > 0.72 ? (255 - C[i]) * (l - 0.72) * 0.9 : 0); d[o + i] = Math.min(255, base + hot * (e < 1 ? 0.55 : 1)); } d[o + 3] = 255;
  }
  c.putImageData(im, 0, 0); made.set(key, cv); return cv;
}
