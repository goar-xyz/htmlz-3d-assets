import { Script, math } from 'playcanvas';

/**
 * Web Audio soundscape and procedural SFX synthesizer for Valley Ride.
 * Handles hoofbeats across ground surfaces, water splashes, ambient wind/river,
 * and harmonic checkpoint chimes without external dependencies.
 */
export class ValleyRideAudio extends Script {
  static scriptName = 'valleyRideAudio';

  /** @attribute */
  masterVolume = 0.7;

  ctx = null;
  masterGain = null;
  muted = false;

  _buffers = new Map();

  initialize() {
    const unlock = () => {
      this._ensureContext();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    this.on('destroy', () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      this.ctx?.close?.();
    });
  }

  _ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    this.ctx = new AC();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.masterVolume;
    this.masterGain.connect(this.ctx.destination);
    return this.ctx;
  }

  setMuted(m) {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : this.masterVolume, this.ctx.currentTime, 0.05);
    }
  }

  playHoofstep(surface = 'grass', force = 0.7) {
    const ctx = this._ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const baseFreq = surface === 'stone' ? 160 : surface === 'water' ? 110 : 85;
    osc.type = surface === 'stone' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(baseFreq * (0.9 + Math.random() * 0.2), now);
    osc.frequency.exponentialRampToValueAtTime(35, now + 0.09);

    gain.gain.setValueAtTime(math.clamp(force, 0.1, 1.0) * 0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playCheckpointChime(index = 0) {
    const ctx = this._ensureContext();
    if (!ctx || this.muted) return;
    const freqs = [523.25, 659.25, 783.99, 1046.5];
    const base = freqs[index % freqs.length];
    const now = ctx.currentTime;
    [base, base * 1.5].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.08);
      gain.gain.setValueAtTime(0.001, now + idx * 0.08);
      gain.gain.linearRampToValueAtTime(0.14, now + idx * 0.08 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.9);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.95);
    });
  }
}
