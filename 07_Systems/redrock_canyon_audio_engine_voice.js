import { Script, math } from 'playcanvas';

/**
 * Procedural rally engine synthesizer (dual-oscillator combustion harmonics,
 * exhaust low-pass filter, and RPM-driven pitch/gain) for PlayCanvas v2+.
 */
export class RedrockCanyonAudioEngineVoice extends Script {
  static scriptName = 'redrockCanyonAudioEngineVoice';

  /** @attribute */
  baseGain = 0.24;

  _ctx = null;
  _out = null;
  _osc1 = null;
  _osc2 = null;
  _filter = null;
  _gain = null;
  _started = false;

  startVoice(ctx, destination) {
    if (this._started || !ctx) return;
    this._started = true;
    this._ctx = ctx;
    this._out = destination;

    this._osc1 = ctx.createOscillator();
    this._osc1.type = 'sawtooth';
    this._osc2 = ctx.createOscillator();
    this._osc2.type = 'triangle';

    this._filter = ctx.createBiquadFilter();
    this._filter.type = 'lowpass';
    this._filter.frequency.value = 320;
    this._filter.Q.value = 2.2;

    this._gain = ctx.createGain();
    this._gain.gain.value = 0.0001;

    this._osc1.connect(this._filter);
    this._osc2.connect(this._filter);
    this._filter.connect(this._gain);
    this._gain.connect(this._out);

    this._osc1.start();
    this._osc2.start();
  }

  updateVoice(rpm = 1050, throttle = 0, speed = 0) {
    if (!this._started || !this._ctx) return;
    const now = this._ctx.currentTime;
    const normRpm = math.clamp(rpm / 7400, 0.1, 1.0);
    const fundamental = 36 + normRpm * 135;

    this._osc1.frequency.setTargetAtTime(fundamental, now, 0.03);
    this._osc2.frequency.setTargetAtTime(fundamental * 2.01, now, 0.03);
    this._filter.frequency.setTargetAtTime(220 + normRpm * 1450 + throttle * 600, now, 0.04);

    const level = this.baseGain * (0.28 + 0.52 * normRpm + 0.2 * throttle) * (speed < 0.1 ? 0.55 : 1.0);
    this._gain.gain.setTargetAtTime(level, now, 0.04);
  }

  destroy() {
    try { this._osc1?.stop(); } catch {}
    try { this._osc2?.stop(); } catch {}
    this._started = false;
  }
}
