import { Script } from 'playcanvas';

/**
 * Procedural Web Audio synthesizer for gunshots, glass shatter bursts, tinkles, and wood thuds.
 */
export class GlassBreakAudioSynth extends Script {
  static scriptName = 'glassBreakAudioSynth';

  createNoiseBuffer(ctx, duration = 0.5) {
    const len = Math.floor(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  triggerGunshot(ctx, dest) {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, 0.25);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3200, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.22);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.6, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    src.connect(filter).connect(gain).connect(dest);
    src.start(now);
  }

  triggerShatter(ctx, dest) {
    const now = ctx.currentTime;
    for (let i = 0; i < 6; i++) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(2200 + Math.random() * 3400, now + i * 0.015);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.12, now + i * 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.015 + 0.18);
      osc.connect(gain).connect(dest);
      osc.start(now + i * 0.015);
      osc.stop(now + i * 0.015 + 0.19);
    }
  }
}
