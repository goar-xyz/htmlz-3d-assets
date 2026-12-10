import { Script, math } from 'playcanvas';

/**
 * Shared math, damping, interpolation, and race-time formatting helpers.
 */
export class RedrockCanyonMathUtils extends Script {
  static scriptName = 'redrockCanyonMathUtils';

  static clamp(v, a, b) {
    return math.clamp(v, a, b);
  }

  static lerp(a, b, t) {
    return math.lerp(a, b, t);
  }

  static smoothstep(a, b, x) {
    const t = math.clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }

  static approach(cur, target, rate, dt) {
    return cur + (target - cur) * (1 - Math.exp(-rate * dt));
  }

  static damp(cur, target, rate, dt) {
    return RedrockCanyonMathUtils.approach(cur, target, rate, dt);
  }

  static sign(v) {
    return v < 0 ? -1 : v > 0 ? 1 : 0;
  }

  static wrap01(t) {
    return t - Math.floor(t);
  }

  static moveTowards(cur, target, maxStep) {
    const d = target - cur;
    return Math.abs(d) <= maxStep ? target : cur + Math.sign(d) * maxStep;
  }

  static formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '--:--.--';
    const m = Math.floor(sec / 60);
    const s = sec - m * 60;
    return `${m}:${s < 10 ? '0' : ''}${s.toFixed(2)}`;
  }
}
