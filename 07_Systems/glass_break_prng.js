import { Script } from 'playcanvas';

/**
 * Deterministic pseudo-random number generators (Mulberry32 & LCG) for repeatable layout and FX.
 */
export class GlassBreakPrng extends Script {
  static scriptName = 'glassBreakPrng';

  seed = 1337;
  _state = 1337;

  initialize() {
    this._state = this.seed >>> 0;
  }

  mulberry32(seed = this.seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  lcg(seed = this.seed) {
    let s = seed >>> 0;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }

  next() {
    this._state = (this._state + 0x6d2b79f5) | 0;
    let t = Math.imul(this._state ^ (this._state >>> 15), 1 | this._state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}
