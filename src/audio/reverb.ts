// The rooms. A room is the recorded sound itself coming back off the walls: a bank of delays of uneven length for each
// ear, each feeding only itself and losing a little of its level and its top on every pass, then two short all-pass echoes
// that thicken what is left. Nothing is heard that was not played into it (no stored or generated impulse).
// Each delay loops on its own, with less than all of itself, so none can run away, whatever order the browser works in.
export interface Room {
  /** seconds for the tail to fall away by 60 dB */ secs: number;
  /** 0..1: how much of the top the walls give back */ bright: number;
  /** level of the return */ wet: number;
}

const WALLS = [[0.0253, 0.0297, 0.0337, 0.0389, 0.0431, 0.0499], [0.0269, 0.0311, 0.0353, 0.0401, 0.0457, 0.0523]];
const THICK = [[0.0051, 0.0127], [0.0057, 0.0119]];

export class RoomReverb {
  readonly input: GainNode;
  readonly output: GainNode;
  private walls: { secs: number; loss: GainNode; top: BiquadFilterNode }[] = [];

  constructor(private ctx: BaseAudioContext) {
    this.input = ctx.createGain(); this.input.channelCount = 1; this.input.channelCountMode = 'explicit';
    this.output = ctx.createGain(); this.output.gain.value = 0;
    const merge = ctx.createChannelMerger(2); merge.connect(this.output);
    WALLS.forEach((bank, ear) => {
      const mix = ctx.createGain(); mix.gain.value = 1 / bank.length;
      for (const secs of bank) {
        const d = ctx.createDelay(0.1), top = ctx.createBiquadFilter(), loss = ctx.createGain();
        // (a lowpass takes its Q in decibels: at -6 its corner never rises above 1)
        d.delayTime.value = secs; top.type = 'lowpass'; top.Q.value = -6; loss.gain.value = 0;
        this.input.connect(d); d.connect(mix); d.connect(top); top.connect(loss); loss.connect(d);
        this.walls.push({ secs, loss, top });
      }
      let out: AudioNode = mix;
      for (const secs of THICK[ear]) out = this.thicken(out, secs, 0.6);
      out.connect(merge, 0, ear);
    });
  }

  set(r: Room) {
    const t = this.ctx.currentTime;
    for (const w of this.walls) {
      // the level that is left after one pass, for a tail of that length
      const keep = Math.pow(10, (-3 * w.secs) / r.secs);
      w.loss.gain.setTargetAtTime(Math.min(0.985, keep), t, 0.05);
      w.top.frequency.setTargetAtTime(1500 + r.bright * 9000, t, 0.05);
    }
    this.output.gain.setTargetAtTime(r.wet, t, 0.3);
  }

  private thicken(from: AudioNode, secs: number, k: number): AudioNode {
    const ctx = this.ctx, into = ctx.createGain(), d = ctx.createDelay(0.05), back = ctx.createGain(), past = ctx.createGain(), out = ctx.createGain();
    d.delayTime.value = secs; back.gain.value = k; past.gain.value = -k;
    from.connect(into); into.connect(d); d.connect(back); back.connect(into); into.connect(past); past.connect(out); d.connect(out);
    return out;
  }
}
