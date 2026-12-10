import { Script } from 'playcanvas';

/**
 * Procedural boost-pad whoosh, gear-shift pop, and UI click tones for PlayCanvas v2+.
 */
export class RedrockCanyonAudioFeedback extends Script {
  static scriptName = 'redrockCanyonAudioFeedback';

  _ctx = null;
  _out = null;

  bindContext(ctx, destination) {
    this._ctx = ctx;
    this._out = destination;
  }

  playBoostPad() {
    if (!this._ctx || !this._out) return;
    const now = this._ctx.currentTime;
    const osc = this._ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.25);

    const gain = this._ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc.connect(gain);
    gain.connect(this._out);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  playUiTick(pitch = 620) {
    if (!this._ctx || !this._out) return;
    const now = this._ctx.currentTime;
    const osc = this._ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, now);

    const gain = this._ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(this._out);
    osc.start(now);
    osc.stop(now + 0.06);
  }
}
