import { Script } from 'playcanvas';

/**
 * Pure Web Audio API procedural soundscape for Tiny Planet.
 * Synthesizes ocean surf, high-altitude wind, and daytime/nighttime ambience
 * with zero external audio files.
 */
export class TinyPlanetAmbienceAudio extends Script {
  static scriptName = 'tinyPlanetAmbienceAudio';

  /** @attribute */
  masterVolume = 0.4;

  _ctx = null;
  _master = null;
  _surfGain = null;
  _windGain = null;
  _started = false;
  muted = false;

  initialize() {
    this._unlock = () => this.startAudio();
    if (typeof window !== 'undefined') {
      window.addEventListener('pointerdown', this._unlock, { once: true });
      window.addEventListener('keydown', this._unlock, { once: true });
    }
  }

  startAudio() {
    if (this._started || typeof AudioContext === 'undefined') return;
    this._started = true;
    this._ctx = new AudioContext();
    this._master = this._ctx.createGain();
    this._master.gain.value = this.muted ? 0 : this.masterVolume;
    this._master.connect(this._ctx.destination);

    const len = this._ctx.sampleRate * 2;
    const buf = this._ctx.createBuffer(1, len, this._ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      data[i] = (b0 + b1 + b2) * 0.35;
    }

    const surf = this._ctx.createBufferSource();
    surf.buffer = buf;
    surf.loop = true;
    const surfFilter = this._ctx.createBiquadFilter();
    surfFilter.type = 'lowpass';
    surfFilter.frequency.value = 340;
    this._surfGain = this._ctx.createGain();
    this._surfGain.gain.value = 0.35;
    surf.connect(surfFilter).connect(this._surfGain).connect(this._master);
    surf.start();

    const wind = this._ctx.createBufferSource();
    wind.buffer = buf;
    wind.loop = true;
    const windFilter = this._ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 520;
    windFilter.Q.value = 1.4;
    this._windGain = this._ctx.createGain();
    this._windGain.gain.value = 0.15;
    wind.connect(windFilter).connect(this._windGain).connect(this._master);
    wind.start();
  }

  setMuted(mute) {
    this.muted = mute;
    if (this._master && this._ctx) {
      this._master.gain.setTargetAtTime(mute ? 0 : this.masterVolume, this._ctx.currentTime, 0.08);
    }
  }

  onDestroy() {
    if (this._ctx) {
      this._ctx.close().catch(() => {});
    }
  }
}
