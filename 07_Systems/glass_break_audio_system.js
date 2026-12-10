import { Script } from 'playcanvas';

/**
 * Master Web Audio controller with mute toggle and slow-mo pitch dilation.
 */
export class GlassBreakAudioSystem extends Script {
  static scriptName = 'glassBreakAudioSystem';

  muted = false;
  _ctx = null;
  _master = null;
  _synth = null;

  initialize() {
    this._synth = this.entity.script?.glassBreakAudioSynth || null;
  }

  ensureContext() {
    if (this._ctx || typeof window === 'undefined') return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this._ctx = new AC();
    this._master = this._ctx.createGain();
    this._master.gain.value = this.muted ? 0 : 0.85;
    this._master.connect(this._ctx.destination);
  }

  playGunshot() {
    if (this.muted) return;
    this.ensureContext();
    if (this._ctx && this._master && this._synth) {
      this._synth.triggerGunshot(this._ctx, this._master);
    }
  }

  playShatter() {
    if (this.muted) return;
    this.ensureContext();
    if (this._ctx && this._master && this._synth) {
      this._synth.triggerShatter(this._ctx, this._master);
    }
  }

  playWoodImpact() {
    // Lightweight wood thud hook
  }
}
