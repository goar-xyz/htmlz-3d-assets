import { Script } from 'playcanvas';

export class OceanDriveAudioEngine extends Script {
  static scriptName = 'oceanDriveAudioEngine';

  /** @attribute */
  masterVolume = 0.75;

  initialize() {
    this.ctx = null;
    this.master = null;
    this.engineOsc = null;
    this.engineGain = null;
    this.surfGain = null;
    this.windGain = null;
    this.started = false;
  }

  unlock() {
    if (this.started) {
      if (this.ctx?.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return;

    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.masterVolume;
    this.master.connect(this.ctx.destination);

    // Pink noise buffer for ocean surf & wind
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      ch[i] = (b0 + b1 + b2 + w * 0.12) * 0.35;
    }

    const surfSrc = this.ctx.createBufferSource();
    surfSrc.buffer = buf;
    surfSrc.loop = true;
    const surfFilter = this.ctx.createBiquadFilter();
    surfFilter.type = 'lowpass';
    surfFilter.frequency.value = 420;
    this.surfGain = this.ctx.createGain();
    this.surfGain.gain.value = 0.08;
    surfSrc.connect(surfFilter).connect(this.surfGain).connect(this.master);
    surfSrc.start();

    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = buf;
    windSrc.loop = true;
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.02;
    windSrc.connect(windFilter).connect(this.windGain).connect(this.master);
    windSrc.start();

    // Vehicle engine oscillator
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 55;
    const engFilter = this.ctx.createBiquadFilter();
    engFilter.type = 'lowpass';
    engFilter.frequency.value = 260;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;
    this.engineOsc.connect(engFilter).connect(this.engineGain).connect(this.master);
    this.engineOsc.start();

    this.started = true;
  }

  updateAudio({ speed = 0, rpm = 850, distanceToOcean = 60, inVehicle = false } = {}) {
    if (!this.started || !this.ctx) return;
    const now = this.ctx.currentTime;
    const speedNorm = Math.min(1, Math.abs(speed) / 34);
    const oceanProx = Math.max(0.05, 1 - Math.min(1, distanceToOcean / 100));

    this.surfGain?.gain.setTargetAtTime(0.04 + oceanProx * 0.22, now, 0.1);
    this.windGain?.gain.setTargetAtTime(0.015 + speedNorm * 0.18, now, 0.08);
    if (this.engineOsc && this.engineGain) {
      this.engineOsc.frequency.setTargetAtTime(42 + (rpm / 6000) * 140, now, 0.05);
      this.engineGain.gain.setTargetAtTime(inVehicle ? 0.06 + speedNorm * 0.08 : 0.0, now, 0.08);
    }
  }
}
