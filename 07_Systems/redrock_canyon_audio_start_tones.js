import { Script } from 'playcanvas';

/**
 * Procedural 3-2-1-GO race countdown tones for PlayCanvas v2+.
 */
export class RedrockCanyonAudioStartTones extends Script {
  static scriptName = 'redrockCanyonAudioStartTones';

  _ctx = null;
  _out = null;

  bindContext(ctx, destination) {
    this._ctx = ctx;
    this._out = destination;
  }

  playStep(isGo = false) {
    if (!this._ctx || !this._out) return;
    const now = this._ctx.currentTime;
    const freq = isGo ? 880 : 440;
    const dur = isGo ? 0.35 : 0.16;

    const osc = this._ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const gain = this._ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(gain);
    gain.connect(this._out);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }
}
