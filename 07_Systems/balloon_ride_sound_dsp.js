import { Script } from 'playcanvas';
import { mulberry32, clamp, lerp } from './balloon_ride_rng.js';

export const TAU = Math.PI * 2;

export function createPinkNoiseBuffer(ctx, seconds = 4, seed = 7) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  const rng = mulberry32(seed);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < len; i++) {
    const white = rng() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    data[i] = clamp((b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05, -1, 1);
    b6 = white * 0.115926;
  }
  return buf;
}

export class BalloonRideSoundDsp extends Script {
  static scriptName = 'balloonRideSoundDsp';

  initialize() {
    this.ctx = null;
    this.master = null;
    this.pinkBuffer = null;
  }

  ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return null;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.7;
    this.master.connect(this.ctx.destination);
    this.pinkBuffer = createPinkNoiseBuffer(this.ctx, 4, 7);
    return this.ctx;
  }

  setMute(muted) {
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.7, this.ctx.currentTime, 0.08);
    }
  }
}

export { clamp, lerp };
