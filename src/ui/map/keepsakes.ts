// WHAT THE MAP NEVER FORGETS (round 40): the units that fell down here and the places they made their own, marked from
// the first run, on this level or past which door. A body beats like a slow heart, with how far it is beside it; one on
// another level stands at the door that leads there, with the level's name. Off the glass, a mark waits at its edge.
import { bodies, basesIn, baseBed, doorToward, placeName } from '../../game/body/fallen';
import { G } from '../../game/G';
import type { Player } from '../../entities/player';
import type { Zone } from '../../world/zone';
import type { IconKind } from '../machine/decor';
import { portraitCanvas, portraitLater, portraitReady, type PortraitOpts } from '../../entities/portrait';
import type { Fallen } from '../../game/body/fallen';
import './campIcon';

export interface KeepsakeView {
  c: CanvasRenderingContext2D; z: Zone; p: Player; t: number; X: (x: number) => number; Y: (y: number) => number; s: number; cw: number; ch: number;
  icon: (k: IconKind, size: number) => HTMLCanvasElement | null; hot: (key: string) => boolean;
  marks: { x: number; y: number; r: number; name: string; key: string }[];
}
/** the one who lies there, by its own face (the 3D rig's picture: src/entities/portrait.ts); null until it is made */
function face(b: Fallen, big: boolean): HTMLCanvasElement | null {
  const o: PortraitOpts = { app: b.app, outfit: b.outfit, key: b.id, frame: 'bust', light: 'flash', bg: null, ink: true, yaw: 0.35, w: big ? 48 : 38, h: big ? 54 : 43 };
  if (!portraitReady(o)) { portraitLater(o, () => { /* the plot draws again by itself */ }); return null; }
  return portraitCanvas(o);
}
/** have the faces made before the map is ever opened */
export function warmKeepsakes() { for (const b of bodies()) face(b, false); }
/** outlined words on the glass */
function words(c: CanvasRenderingContext2D, s: string, x: number, y: number, col: string, size = 15) {
  c.font = `${size}px 'Alagard', monospace`; c.textBaseline = 'middle';
  c.lineJoin = 'miter'; c.lineWidth = 4; c.strokeStyle = '#0a0705'; c.strokeText(s, x, y);
  c.fillStyle = '#5e2f14'; c.fillText(s, x, y + 1); c.fillStyle = col; c.fillText(s, x, y);
}

export function drawKeepsakes(v: KeepsakeView) {
  const { c, z, p, t, X, Y, s, cw, ch } = v;
  /** the spot on the glass for a tile, held inside the edges; `off` is the way it points when it is out of view */
  const place = (x: number, y: number) => {
    const px = X(x - 0.5) + s / 2, py = Y(y - 0.5) + s / 2, mx = Math.max(26, Math.min(cw - 26, px)), my = Math.max(26, Math.min(ch - 22, py));
    return { x: mx, y: my, off: Math.hypot(px - mx, py - my) > 6 ? Math.atan2(py - my, px - mx) : null };
  };
  const pointer = (x: number, y: number, a: number, r: number, col: string) => {
    c.fillStyle = col; c.beginPath();
    c.moveTo(x + Math.cos(a) * (r + 7), y + Math.sin(a) * (r + 7)); c.lineTo(x + Math.cos(a + 0.42) * r, y + Math.sin(a + 0.42) * r); c.lineTo(x + Math.cos(a - 0.42) * r, y + Math.sin(a - 0.42) * r);
    c.closePath(); c.fill();
  };
  const stand = (k: IconKind, x: number, y: number, size: number, lift = 0) => {
    c.fillStyle = 'rgba(5,4,4,0.6)'; c.beginPath(); c.ellipse(x, y + size * 0.4, size * 0.44, size * 0.17, 0, 0, Math.PI * 2); c.fill();
    const im = v.icon(k, size);
    if (im) c.drawImage(im, Math.round(x - im.width / 2), Math.round(y - im.height / 2 - lift));
    else { c.fillStyle = '#ffe0a0'; c.fillRect(x - 4, y - 4, 8, 8); }
  };

  // ---- the places somebody made: this level's claims (and the bed), other levels' at the door that leads there
  const homes: { zone: string; x: number; y: number; key: string }[] = [];
  const bed = baseBed();
  for (const zz of G.zones.values()) {
    const b = basesIn(zz)[0] ?? (bed?.z === zz.key ? bed : null);
    if (b) for (const o of zz === z && basesIn(zz).length ? basesIn(zz) : [b]) homes.push({ zone: zz.key, x: o.x + 0.5, y: o.y + 0.5, key: 'h' + zz.key + o.x + ',' + o.y });
  }
  for (const h of homes) {
    const here = h.zone === z.key, d = here ? null : doorToward(z, h.zone);
    if (!here && !d) continue;
    const a = here ? place(h.x, h.y) : place(d!.x + 0.5, d!.y + 0.5), hot = v.hot(h.key), size = hot ? 40 : 32;
    if (a.off !== null) pointer(a.x, a.y, a.off, 17, '#ffcf6a');
    stand('camp', a.x, a.y, size, hot ? 4 : 0);
    v.marks.push({ x: a.x, y: a.y, r: 14, name: here ? 'Base' : `Base, ${placeName(h.zone)}`, key: h.key });
  }

  // ---- the bodies, over everything
  let lost = 0;
  for (const b of bodies()) {
    const here = b.z === z.key, d = here ? null : doorToward(z, b.z), key = 'body' + b.id, hot = v.hot(key);
    // no way there is known yet: it waits in the corner of the glass
    const a = here ? place(b.x, b.y) : d ? place(d.x + 0.5, d.y + 0.5) : { x: 34, y: ch - 30 - 38 * lost++, off: null };
    const beat = Math.max(0, Math.sin(t * 2.6)) ** 6 + 0.6 * Math.max(0, Math.sin(t * 2.6 - 0.75)) ** 10;
    c.strokeStyle = `rgba(255,120,84,${0.9 - 0.55 * ((t * 0.55) % 1)})`; c.lineWidth = 2;
    c.beginPath(); c.arc(a.x, a.y, 16 + ((t * 0.55) % 1) * 16, 0, Math.PI * 2); c.stroke();
    if (a.off !== null) pointer(a.x, a.y, a.off, 22, '#ff8a5e');
    const im = face(b, hot), lift = Math.round(beat * 3);
    c.fillStyle = 'rgba(5,4,4,0.7)'; c.beginPath(); c.ellipse(a.x, a.y + 13, 16, 5, 0, 0, Math.PI * 2); c.fill();
    if (im) c.drawImage(im, Math.round(a.x - im.width / 2), Math.round(a.y + 15 - im.height - lift));
    else { c.fillStyle = '#ff8a5e'; c.beginPath(); c.moveTo(a.x, a.y - 9 - lift); c.lineTo(a.x + 8, a.y - lift); c.lineTo(a.x, a.y + 9 - lift); c.lineTo(a.x - 8, a.y - lift); c.fill(); }
    const say = here ? `${Math.max(1, Math.round(Math.hypot(b.x - p.x, b.y - p.z)))} m` : placeName(b.z);
    c.font = "15px 'Alagard', monospace";
    const w = c.measureText(say).width, right = a.x + 24 + w < cw - 6;
    words(c, say, right ? a.x + 24 : a.x - 24 - w, a.y, '#ffe9c4');
    v.marks.push({ x: a.x, y: a.y, r: 16, name: b.name, key });
  }
}
