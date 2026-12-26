// THE LINE IS DEAD (round 44): the host of a crew is gone, or the relay is. What this unit was seeing stays as a grey still,
// the pulled plug swings over it, and one way on hangs beside it as floating type (src/ui/kit/choices.ts).
import { G } from '../../game/G';
import { Choices } from '../kit/choices';
import { floatType } from '../kit/type';
import { iconFrame, iconSize } from '../kit/icons';
import { Spring, damp, motion, snd } from '../kit/feel';
import './lost.css';

export function lineLost() {
  if (document.querySelector('.lost')) return; const el = document.createElement('div'); el.className = 'lost uiscene'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-label', 'The line is dead. The host is gone.');
  const pic = document.createElement('canvas'), word = floatType('The line is dead', 'red', 4), sz = iconSize(96); pic.width = pic.height = sz; pic.style.width = pic.style.height = `${sz * 3}px`; pic.className = 'lost-plug'; const pc = pic.getContext('2d')!; pc.imageSmoothingEnabled = false;
  const side = document.createElement('div'); side.className = 'lost-say'; side.append(word.cv); el.append(pic, side); G.input.pointerOverUI = true; G.hudBody?.setHidden?.('lost', true); document.body.classList.add('held-still'); document.body.append(el);
  let raf = 0, last = performance.now(), t = 0, drain = 0; const swing = new Spring(1, 26, 0.12); swing.to = 0; const grade = () => { G.pr.fx.desat = Math.max(G.pr.fx.desat, drain); }; G.pr.beforeRender.push(grade);
  const tick = (now: number) => { raf = requestAnimationFrame(tick); const dt = Math.min(0.1, (now - last) / 1000); last = now; t += dt; drain = damp(drain, 0.9, 4, dt); const v = swing.step(dt) * motion(); pc.clearRect(0, 0, sz, sz); iconFrame(pc, 'plug', sz, 0, 0, 0); pic.style.transform = `translateY(${(Math.min(0, t * 5 - 1) * 40).toFixed(1)}px) rotate(${(v * 34 + Math.sin(t * 1.1) * 2 * motion()).toFixed(2)}deg)`; }; raf = requestAnimationFrame(tick);
  const menu = new Choices([{ id: 'lab', name: 'To the lab', icon: 'flask', run: () => { cancelAnimationFrame(raf); location.reload(); } }], { scale: 3, icon: 48, side: 'r' }); side.append(menu.el); void el.offsetWidth; el.classList.add('on'); snd('no'); snd('switch', 0.8);
}
