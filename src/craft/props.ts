// Props that carry information in the first-person close-ups: a strip of embossed label tape that drops in with a
// note, and a chalk slate with tally marks for work in progress.
import type * as THREE from 'three';
import { pixTag } from './tags';
import { damp } from './fpKit';

/**
 * Embossed label tape with a short message. 'drop': it drops into view from the top (legacy);
 * 'stick': a strip is pressed onto a surface from its left end (place(x, y, z) in the parent's
 * space), stays a moment, then is peeled off again.
 */
export class Dymo {
  readonly tag = pixTag('dymo', 132, 11, 0.42);
  private t = 0;
  private y0 = 0.36; private y1 = 0.25;
  constructor(parent: THREE.Object3D, z = -1.1, private mode: 'drop' | 'stick' = 'drop') {
    this.tag.mesh.position.set(0, this.y0, z); this.tag.mesh.renderOrder = 20; parent.add(this.tag.mesh); this.tag.mesh.visible = false;
    if (mode === 'stick') this.tag.mesh.geometry.translate(0.21, 0, 0);
  }
  /** drop: rest height y at depth z. stick: the strip's left end at x, y, z */
  place(a: number, b: number, c?: number) {
    if (this.mode === 'stick') { this.tag.mesh.position.set(a, b, c ?? 0); return; }
    this.y1 = a; this.y0 = a + 0.12; this.tag.mesh.position.z = b;
  }
  hide() { this.t = 0; this.tag.mesh.visible = false; }
  show(text: string, bad = false) {
    const t = this.tag;
    t.clear();
    const s = text.toUpperCase().slice(0, 21);
    t.type(s, Math.max(2, Math.floor((t.w - s.length * 6) / 2)), 2, bad ? 0xffe0a0 : undefined);
    t.flush();
    this.t = 2.4;
    t.mesh.visible = true;
    if (this.mode === 'stick') { t.mesh.scale.set(0.05, 1, 1); t.mesh.rotation.z = (Math.random() - 0.5) * 0.04; }
  }
  update(dt: number) {
    if (this.t <= 0) { this.tag.mesh.visible = false; return; }
    this.t -= dt;
    const m = this.tag.mesh;
    if (this.mode === 'stick') {
      // pressed on left to right, peeled back off at the end
      const on = Math.min(1, (2.4 - this.t) / 0.22), off = this.t < 0.25 ? this.t / 0.25 : 1;
      m.scale.x = Math.max(0.02, Math.min(on, off));
      return;
    }
    const target = this.t > 0.3 ? this.y1 : this.y0;
    m.position.y = damp(m.position.y, target, 16, dt);
    m.rotation.z = Math.sin(this.t * 9) * 0.01;
  }
}

/** a school slate: what you're doing, chalked tallies of how far along */
export class Slate {
  readonly tag = pixTag('slate', 100, 42, 0.3);
  constructor(parent: THREE.Object3D) { parent.add(this.tag.mesh); this.tag.mesh.visible = false; this.tag.mesh.renderOrder = 15; }
  draw(title: string, done: number, need: number, hint: string) {
    const t = this.tag;
    t.clear();
    t.type(title, 6, 4, undefined, 9);
    const n = Math.min(need, Math.floor(done));
    for (let i = 0; i < need; i++) {
      const g = Math.floor(i / 5), k = i % 5;
      const x = 7 + g * 15 + (k < 4 ? k * 2.6 : 0), on = i < n;
      const col = on ? '#f2f0e6' : 'rgba(200,210,200,0.22)';
      if (k < 4) t.line(x, 16, x + 0.4, 24, col, 0.9); else t.line(x - 1.2, 23, x + 9.5, 16.5, col, 0.9);
    }
    t.para(hint, 6, 27, 90, '#c8d0c8', 6.5, 2, 6.5);
    t.flush();
    t.mesh.visible = true;
  }
  hide() { this.tag.mesh.visible = false; }
}
