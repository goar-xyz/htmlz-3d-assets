import { Script } from 'playcanvas';

/**
 * Procedural finish-line brass/chord fanfare tones for PlayCanvas v2+.
 */
export class RedrockCanyonAudioFinishTones extends Script {
  static scriptName = 'redrockCanyonAudioFinishTones';

  _ctx = null;
  _out = null;

  bindContext(ctx, destination) {
    this._ctx = ctx;
    this._out = destination;
  }

  playFinish(place = 1) {
    if (!this._ctx || !this._out) return;
    const now = this._ctx.currentTime;
    const notes = place === 1 ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];

    notes.forEach((freq, idx) => {
      const t = now + idx * 0.085;
      const osc = this._ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      const gain = this._ctx.createGain();
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);

      osc.connect(gain);
      gain.connect(this._out);
      osc.start(t);
      osc.stop(t + 0.46);
    });
  }
}
