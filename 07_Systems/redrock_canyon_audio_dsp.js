import { Script } from 'playcanvas';

/**
 * Procedural Web Audio API DSP building blocks (noise buffer, waveshaper
 * saturation curve, and biquad filter helpers) for PlayCanvas v2+.
 */
export class RedrockCanyonAudioDsp extends Script {
  static scriptName = 'redrockCanyonAudioDsp';

  static createNoiseBuffer(ctx, seconds = 2.0) {
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  static createSaturationCurve(drive = 2.5, samples = 256) {
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / (samples - 1) - 1;
      curve[i] = Math.tanh(x * drive);
    }
    return curve;
  }

  static makeNoiseSource(ctx, noiseBuffer) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;
    return src;
  }
}
