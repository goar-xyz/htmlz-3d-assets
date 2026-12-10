import { Script } from 'playcanvas';

export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const range = (rng, lo, hi) => lo + rng() * (hi - lo);
export const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];

export class BalloonRideRng extends Script {
  static scriptName = 'balloonRideRng';
  seed = 1;

  initialize() {
    this.rng = mulberry32(this.seed);
  }

  next() {
    return this.rng();
  }

  range(lo, hi) {
    return range(this.rng, lo, hi);
  }

  pick(arr) {
    return pick(this.rng, arr);
  }
}
