import { Script, math } from 'playcanvas';

/**
 * Procedural canyon wind and coastal surf ambience synthesizer for PlayCanvas v2+.
 */
export class RedrockCanyonAudioAmbience extends Script {
  static scriptName = 'redrockCanyonAudioAmbience';

  /** @attribute */
  windLevel = 0.18;

  _ctx = null;
  _src = null;
  _filter = null;
  _gain = null;
  _started = false;

  startAmbience(ctx, destination, noiseBuffer) {
    if (this._started || !ctx || !noiseBuffer) return;
    this._started = true;
    this._ctx = ctx;

    this._src = ctx.createBufferSource();
    this._src.buffer = noiseBuffer;
    this._src.loop = true;

    this._filter = ctx.createBiquadFilter();
    this._filter.type = 'bandpass';
    this._filter.frequency.value = 340;
    this._filter.Q.value = 1.4;

    this._gain = ctx.createGain();
    this._gain.gain.value = 0.02;

    this._src.connect(this._filter);
    this._filter.connect(this._gain);
    this._gain.connect(destination);
    this._src.start();
  }

  updateAmbience(speed = 0, airborne = false) {
    if (!this._started || !this._ctx) return;
    const now = this._ctx.currentTime;
    const s = math.clamp(speed / 50, 0, 1);
    const freq = 260 + s * 680 + (airborne ? 240 : 0);
    const amp = this.windLevel * (0.15 + s * 0.85) * (airborne ? 1.25 : 1.0);
    this._filter.frequency.setTargetAtTime(freq, now, 0.08);
    this._gain.gain.setTargetAtTime(amp, now, 0.08);
  }

  destroy() {
    try { this._src?.stop(); } catch {}
    this._started = false;
  }
}
