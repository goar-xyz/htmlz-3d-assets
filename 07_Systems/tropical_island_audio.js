import { Script } from 'playcanvas';

/**
 * Web Audio API ambient soundscape and surface-aware footstep synthesizer for Tropical Island.
 */
export class TropicalIslandAudio extends Script {
  static scriptName = 'tropicalIslandAudio';

  masterVolume = 0.55;
  muted = false;
  _ctx = null;
  _master = null;

  initialize() {
    if (typeof window === 'undefined') return;
    this._unlock = () => {
      if (!this._ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this._ctx = new AudioCtx();
        this._master = this._ctx.createGain();
        this._master.gain.value = this.muted ? 0 : this.masterVolume;
        this._master.connect(this._ctx.destination);
      }
      if (this._ctx.state === 'suspended') {
        this._ctx.resume().catch(() => {});
      }
    };
    window.addEventListener('pointerdown', this._unlock, { once: true });
    window.addEventListener('keydown', this._unlock, { once: true });
  }

  setMuted(m) {
    this.muted = Boolean(m);
    if (this._master && this._ctx) {
      this._master.gain.setTargetAtTime(this.muted ? 0 : this.masterVolume, this._ctx.currentTime, 0.05);
    }
  }

  playFootstep(surface = 'sand') {
    if (!this._ctx || !this._master || this.muted) return;
    const now = this._ctx.currentTime;
    const dur = surface === 'water' ? 0.14 : 0.075;
    const buf = this._ctx.createBuffer(1, Math.floor(this._ctx.sampleRate * dur), this._ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const env = Math.exp((-i / data.length) * 4.5);
      data[i] = (Math.random() * 2 - 1) * env * 0.25;
    }
    const src = this._ctx.createBufferSource();
    src.buffer = buf;
    const filter = this._ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = surface === 'water' ? 1100 : surface === 'wood' ? 420 : 750;
    filter.Q.value = 1.4;
    src.connect(filter);
    filter.connect(this._master);
    src.start(now);
  }

  destroy() {
    if (this._ctx) {
      this._ctx.close().catch(() => {});
      this._ctx = null;
    }
  }
}
