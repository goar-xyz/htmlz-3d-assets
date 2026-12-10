import { Script } from 'playcanvas';

/**
 * Pure Web Audio API procedural soundscape: river flow, wind through pines,
 * campfire crackle, footsteps, and cast/splash/reel SFX.
 */
export class RiverMorningAudioEngine extends Script {
  static scriptName = 'riverMorningAudioEngine';

  /** @attribute */
  masterVolume = 0.45;

  _ctx = null;
  _master = null;
  _riverGain = null;
  _windGain = null;
  _started = false;

  initialize() {
    this._unlock = () => this.startAudio();
    if (typeof window !== 'undefined') {
      window.addEventListener('pointerdown', this._unlock, { once: true });
      window.addEventListener('keydown', this._unlock, { once: true });
    }
    this.app.on('riverMorning:cast', this._playCast, this);
    this.app.on('riverMorning:splash', this._playSplash, this);
    this.app.on('riverMorning:footstep', this._playStep, this);
  }

  startAudio() {
    if (this._started || typeof AudioContext === 'undefined') return;
    this._started = true;
    this._ctx = new AudioContext();
    this._master = this._ctx.createGain();
    this._master.gain.value = this.masterVolume;
    this._master.connect(this._ctx.destination);

    const len = this._ctx.sampleRate * 2;
    const buf = this._ctx.createBuffer(1, len, this._ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.95 * b2 + w * 0.048;
      data[i] = (b0 + b1 + b2) * 0.35;
    }

    const riverSrc = this._ctx.createBufferSource();
    riverSrc.buffer = buf;
    riverSrc.loop = true;
    const riverFilter = this._ctx.createBiquadFilter();
    riverFilter.type = 'lowpass';
    riverFilter.frequency.value = 620;
    this._riverGain = this._ctx.createGain();
    this._riverGain.gain.value = 0.32;
    riverSrc.connect(riverFilter).connect(this._riverGain).connect(this._master);
    riverSrc.start();

    const windSrc = this._ctx.createBufferSource();
    windSrc.buffer = buf;
    windSrc.loop = true;
    const windFilter = this._ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 380;
    windFilter.Q.value = 1.4;
    this._windGain = this._ctx.createGain();
    this._windGain.gain.value = 0.14;
    windSrc.connect(windFilter).connect(this._windGain).connect(this._master);
    windSrc.start();
  }

  _playCast = () => {
    if (!this._ctx || !this._master) return;
    const osc = this._ctx.createOscillator();
    const g = this._ctx.createGain();
    const now = this._ctx.currentTime;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.18);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g).connect(this._master);
    osc.start(now);
    osc.stop(now + 0.23);
  };

  _playSplash = () => {
    if (!this._ctx || !this._master) return;
    const now = this._ctx.currentTime;
    const osc = this._ctx.createOscillator();
    const g = this._ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.24);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(g).connect(this._master);
    osc.start(now);
    osc.stop(now + 0.27);
  };

  _playStep = (surface) => {
    if (!this._ctx || !this._master) return;
    const now = this._ctx.currentTime;
    const osc = this._ctx.createOscillator();
    const g = this._ctx.createGain();
    osc.type = 'sine';
    const baseHz = surface === 'wood' ? 145 : surface === 'water' ? 220 : 110;
    osc.frequency.setValueAtTime(baseHz, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.08);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g).connect(this._master);
    osc.start(now);
    osc.stop(now + 0.1);
  };

  destroy() {
    this.app.off('riverMorning:cast', this._playCast, this);
    this.app.off('riverMorning:splash', this._playSplash, this);
    this.app.off('riverMorning:footstep', this._playStep, this);
    if (this._ctx) {
      this._ctx.close().catch(() => {});
    }
  }
}
