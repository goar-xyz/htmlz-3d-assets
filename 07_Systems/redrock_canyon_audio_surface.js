import { Script, math } from 'playcanvas';

/**
 * Procedural gravel/tarmac tyre scrub and drift noise synthesizer for PlayCanvas v2+.
 */
export class RedrockCanyonAudioSurface extends Script {
  static scriptName = 'redrockCanyonAudioSurface';

  /** @attribute */
  maxGain = 0.22;

  _ctx = null;
  _src = null;
  _filter = null;
  _gain = null;
  _started = false;

  startSurface(ctx, destination, noiseBuffer) {
    if (this._started || !ctx || !noiseBuffer) return;
    this._started = true;
    this._ctx = ctx;

    this._src = ctx.createBufferSource();
    this._src.buffer = noiseBuffer;
    this._src.loop = true;

    this._filter = ctx.createBiquadFilter();
    this._filter.type = 'bandpass';
    this._filter.frequency.value = 950;
    this._filter.Q.value = 1.8;

    this._gain = ctx.createGain();
    this._gain.gain.value = 0.0001;

    this._src.connect(this._filter);
    this._filter.connect(this._gain);
    this._gain.connect(destination);
    this._src.start();
  }

  updateSurface(speed = 0, slip = 0, airborne = false) {
    if (!this._started || !this._ctx) return;
    const now = this._ctx.currentTime;
    if (airborne) {
      this._gain.gain.setTargetAtTime(0.0001, now, 0.03);
      return;
    }
    const speedFactor = math.clamp(speed / 35, 0, 1);
    const slipFactor = math.clamp(slip, 0, 1);
    const level = this.maxGain * speedFactor * (0.18 + slipFactor * 0.82);
    this._filter.frequency.setTargetAtTime(650 + slipFactor * 1100, now, 0.05);
    this._gain.gain.setTargetAtTime(level, now, 0.04);
  }

  destroy() {
    try { this._src?.stop(); } catch {}
    this._started = false;
  }
}
