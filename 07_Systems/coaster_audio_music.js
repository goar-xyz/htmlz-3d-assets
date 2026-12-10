import { Script } from 'playcanvas';

const BEAT = 60 / 126;
export const BAR = BEAT * 3;
const BAR_STEPS = 6;
const STEP = BAR / BAR_STEPS;

const MELODY = [
  76, null, 79, 81, null, 79,
  77, null, 76, 74, null, 72,
  74, null, 76, 79, null, 76,
  74, null, null, 71, null, null,
  76, null, 79, 84, null, 83,
  81, null, 79, 77, null, 76,
  74, null, 77, 76, null, 74,
  72, null, null, 72, null, null,
];
const BASS = [48, null, null, 43, null, null, 41, null, null, 43, null, null, 48, null, null, 41, null, null, 43, null, null, 48, null, null];
const CHORDS = [
  [60, 64, 67], [59, 62, 67], [57, 60, 65], [55, 59, 67],
  [60, 64, 67], [57, 60, 65], [55, 59, 65], [60, 64, 67],
];

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

export function createMusic(ctx, out) {
  const organ = ctx.createBiquadFilter();
  organ.type = 'lowpass';
  organ.frequency.value = 1700;
  organ.Q.value = 0.6;
  organ.connect(out);

  const lfo = ctx.createOscillator();
  const lfoDepth = ctx.createGain();
  lfo.frequency.value = 5.4;
  lfoDepth.gain.value = 0.0022;
  lfo.connect(lfoDepth);
  lfo.start();

  function pipe(freq, t, dur, gain, bright = 1) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.018);
    g.gain.setValueAtTime(gain * 0.85, t + Math.max(0.02, dur - 0.03));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(organ);

    for (const [mult, amp, type] of [[1, 0.72, 'triangle'], [2, 0.28 * bright, 'sine']]) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(freq * mult, t);
      const og = ctx.createGain();
      og.gain.value = amp;
      lfoDepth.connect(o.detune);
      o.connect(og);
      og.connect(g);
      o.start(t);
      o.stop(t + dur + 0.03);
    }
  }

  let next = -1, step = 0;

  function schedule(now) {
    if (next < 0) next = now + 0.05;
    while (next < now + 0.35) {
      const idx = step % MELODY.length;
      const bar = Math.floor(idx / BAR_STEPS);
      const b = idx % BAR_STEPS;
      const mel = MELODY[idx];
      if (mel) pipe(hz(mel), next, STEP * 1.45, 0.22, 1.0);
      const bass = BASS[idx % BASS.length];
      if (bass) pipe(hz(bass), next, STEP * 2.2, 0.16, 0.4);
      if (b === 2 || b === 4) {
        const chord = CHORDS[bar % CHORDS.length];
        for (const n of chord) pipe(hz(n), next, STEP * 1.1, 0.075, 0.65);
      }
      next += STEP;
      step += 1;
    }
  }

  return { schedule };
}

export class CoasterCarouselMusic extends Script {
  static scriptName = 'coasterCarouselMusic';
  initialize() {
    this.music = null;
    this.ctx = null;
  }
  startOrgan(ctx, outNode) {
    this.ctx = ctx;
    this.music = createMusic(ctx, outNode);
  }
  update() {
    if (this.music && this.ctx) this.music.schedule(this.ctx.currentTime);
  }
}
