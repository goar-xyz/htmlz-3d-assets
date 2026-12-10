import { Script, math } from 'playcanvas';

/**
 * Procedural suspension thud and guardrail/cliff impact synthesizer for PlayCanvas v2+.
 */
export class RedrockCanyonAudioImpact extends Script {
  static scriptName = 'redrockCanyonAudioImpact';

  _ctx = null;
  _out = null;

  bindContext(ctx, destination) {
    this._ctx = ctx;
    this._out = destination;
  }

  playImpact(strength = 0.5) {
    if (!this._ctx || !this._out) return;
    const now = this._ctx.currentTime;
    const s = math.clamp(strength, 0.1, 1.0);

    const osc = this._ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110 * (0.8 + s * 0.5), now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.18);

    const gain = this._ctx.createGain();
    gain.gain.setValueAtTime(0.32 * s, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(this._out);
    osc.start(now);
    osc.stop(now + 0.21);
  }
}
