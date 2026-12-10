import { Script } from 'playcanvas';

/**
 * Deterministic PRNG, 2D/3D gradient noise, and FBM utilities for Coral Reef.
 */
export class CoralReefNoise extends Script {
  static scriptName = 'coralReefNoise';

  static clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  static smooth(e0, e1, x) {
    const t = CoralReefNoise.clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  static mix(a, b, t) {
    return a + (b - a) * t;
  }

  static rng(seed = 1) {
    let s = seed >>> 0 || 1;
    const rand = () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    rand.range = (a, b) => a + rand() * (b - a);
    rand.int = (a, b) => Math.floor(a + rand() * (b - a + 1));
    rand.pick = (arr) => arr[Math.floor(rand() * arr.length)];
    rand.sign = () => (rand() < 0.5 ? -1 : 1);
    return rand;
  }

  static _hash(x, y, z) {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return h ^ (h >>> 16);
  }

  static _fade(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  static noise3(x, y, z) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    const fx = x - ix;
    const fy = y - iy;
    const fz = z - iz;
    const u = CoralReefNoise._fade(fx);
    const v = CoralReefNoise._fade(fy);
    const w = CoralReefNoise._fade(fz);

    const g = (dx, dy, dz) => {
      const h = CoralReefNoise._hash(ix + dx, iy + dy, iz + dz) & 15;
      const a = h < 8 ? fx - dx : fy - dy;
      const b = h < 4 ? fy - dy : (h === 12 || h === 14 ? fx - dx : fz - dz);
      return ((h & 1) === 0 ? a : -a) + ((h & 2) === 0 ? b : -b);
    };

    const m = CoralReefNoise.mix;
    return m(
      m(m(g(0, 0, 0), g(1, 0, 0), u), m(g(0, 1, 0), g(1, 1, 0), u), v),
      m(m(g(0, 0, 1), g(1, 0, 1), u), m(g(0, 1, 1), g(1, 1, 1), u), v),
      w
    );
  }

  static noise2(x, y) {
    return CoralReefNoise.noise3(x, y, 0.37);
  }

  static fbm2(x, y, octaves = 4) {
    let sum = 0;
    let amp = 0.5;
    let freq = 1;
    for (let i = 0; i < octaves; i++) {
      sum += amp * CoralReefNoise.noise2(x * freq, y * freq);
      freq *= 2.02;
      amp *= 0.5;
    }
    return sum;
  }

  static fbm3(x, y, z, octaves = 4) {
    let sum = 0;
    let amp = 0.5;
    let freq = 1;
    for (let i = 0; i < octaves; i++) {
      sum += amp * CoralReefNoise.noise3(x * freq, y * freq, z * freq);
      freq *= 2.03;
      amp *= 0.5;
    }
    return sum;
  }
}
