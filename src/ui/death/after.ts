// WHAT COMES AFTER (round 44): the piece the death report and the run's end share. The next skill the lab can open hangs
// there as an object, dark at first; the research points of this run fill it with colour from the foot up. Under it the two
// ways on, as floating type (src/ui/kit/choices.ts).   new After(rp, choices): .count(n) as they come in, .done() at the end
import { outlook } from '../../game/loop/unlocks';
import { researchPoints } from '../../game/research';
import { wingIcon } from '../goalIcons';
import { Choices, type Choice } from '../kit/choices';
import { floatType, type FloatType } from '../kit/type';
import { iconFrame, iconSize, ICON_FRAMES } from '../kit/icons';
import { Spring, damp, motion, snd } from '../kit/feel';
import './after.css';

export class After {
  readonly el = document.createElement('div'); up = false; private menu: Choices | null = null; private pic = document.createElement('canvas'); private num: FloatType; private raf = 0; private last = performance.now(); private t = 0; private fill = 0; private to = 0; private pop = new Spring(0, 260, 0.4); private kind: string; private cost: number; private was: number; private open = false; private fr = 0;
  constructor(private rp: number, private ch: Choice[]) {
    const o = outlook(), now = researchPoints(), p = o.next ?? o.open[0] ?? null; this.was = now - rp; this.kind = p ? wingIcon(p.branch) : 'laurel'; this.cost = p?.cost ?? 0; this.open = !!p && now >= p.cost; this.el.className = 'aft'; const top = document.createElement('div'); top.className = 'aft-next'; this.pic.className = 'aft-pic'; this.num = floatType(this.words(0), 'dim', 2); top.append(this.pic, this.num.cv); if (p) { const t = floatType(p.title, 'bone', 1); t.cv.classList.add('aft-name'); top.append(t.cv); } this.el.append(top); this.count(0); this.fill = this.to; this.raf = requestAnimationFrame(this.tick);
  }
  private words(n: number) { return this.cost ? `${Math.min(this.cost, this.was + n)} / ${this.cost}` : String(this.was + n); }
  count(n: number) { this.to = this.cost ? Math.min(1, (this.was + n) / this.cost) : 1; this.num?.set(this.words(n), this.to >= 1 ? 'gold' : n >= this.rp ? 'bone' : 'dim'); }
  /** the number is all in: the choices come up */
  done() { if (this.up) return; this.up = true; this.count(this.rp); this.pop.kick(this.open ? 14 : 6); if (this.open) snd('ok'); this.menu = new Choices(this.ch, { scale: 3, icon: 48, side: 'r' }); this.menu.el.classList.add('dz-keys'); this.el.append(this.menu.el); }
  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick); const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.t += dt; this.fill = damp(this.fill, this.to, 7, dt); const v = this.pop.step(dt), sz = iconSize(72), full = this.fill > 0.995; if (full) this.fr = (this.fr + dt * 9) % ICON_FRAMES; const c = this.pic, W = sz, H = sz; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; c.style.width = W * 2 + 'px'; c.style.height = H * 2 + 'px'; } const x = c.getContext('2d')!; x.clearRect(0, 0, W, H); if (!iconFrame(x, this.kind, 72, 0, 0, full ? Math.floor(this.fr) : 0)) return; if (!full) { x.globalCompositeOperation = 'source-atop'; const h = Math.round(H * (1 - this.fill)); x.fillStyle = 'rgba(14,20,26,0.80)'; x.fillRect(0, 0, W, h); x.fillStyle = 'rgba(255,214,110,0.9)'; x.fillRect(0, h, W, 1); x.globalCompositeOperation = 'source-over'; }
    c.style.transform = `translateY(${(Math.sin(this.t * 1.4) * 3 * motion()).toFixed(1)}px) scale(${(1 + v * 0.05).toFixed(3)})`;
  };
  dispose() { cancelAnimationFrame(this.raf); this.menu?.dispose(); this.menu = null; this.el.remove(); }
}
