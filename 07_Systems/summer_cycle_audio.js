import { Script } from 'playcanvas';

export class SummerCycleAudio extends Script {
  static scriptName = 'summerCycleAudio';

  /** @attribute */
  masterVolume = 0.6;

  initialize() {
    this.ctx = null;
    this.master = null;
    this.windGain = null;
    this.windFilter = null;
    this.tireGain = null;
    this.started = false;
  }

  unlock() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.masterVolume;
    this.master.connect(this.ctx.destination);

    // Pink-ish noise buffer for wind & tire hiss
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      data[i] = (b0 + b1 + b2 + w * 0.12) * 0.4;
    }

    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = buf;
    windSrc.loop = true;
    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 320;
    this.windFilter.Q.value = 1.2;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.02;
    windSrc.connect(this.windFilter).connect(this.windGain).connect(this.master);
    windSrc.start();

    this.started = true;
  }

  ringBell() {
    this.unlock();
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const freqs = [2080, 4180, 6240];
    for (let i = 0; i < freqs.length; i++) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freqs[i], now);
      g.gain.setValueAtTime(0.18 / (i + 1), now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
      osc.connect(g).connect(this.master);
      osc.start(now);
      osc.stop(now + 0.95);
    }
  }

  updateSpeed(speed) {
    if (!this.started || !this.ctx) return;
    const now = this.ctx.currentTime;
    const norm = Math.min(1, speed / 13.5);
    if (this.windGain) this.windGain.gain.setTargetAtTime(0.015 + norm * 0.22, now, 0.08);
    if (this.windFilter) this.windFilter.frequency.setTargetAtTime(240 + norm * 900, now, 0.08);
  }
}
