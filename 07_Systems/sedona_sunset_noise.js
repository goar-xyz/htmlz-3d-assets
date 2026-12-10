import { Script } from 'playcanvas';

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const mix = (a, b, t) => a + (b - a) * t;
export const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

export function hash2(x, y) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function hash1(n) {
  let h = Math.imul(n | 0, 374761393);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function grad2(ix, iy, dx, dy) {
  const h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263)) | 0;
  const g = ((Math.imul(h ^ (h >>> 13), 1274126177) >>> 0) & 7);
  const u = g < 4 ? dx : dy;
  const v = g < 4 ? dy : dx;
  return ((g & 1) ? -u : u) + ((g & 2) ? -2 * v : 2 * v) * 0.5;
}

export function gnoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const uy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = grad2(ix, iy, fx, fy);
  const b = grad2(ix + 1, iy, fx - 1, fy);
  const c = grad2(ix, iy + 1, fx, fy - 1);
  const d = grad2(ix + 1, iy + 1, fx - 1, fy - 1);
  return mix(mix(a, b, ux), mix(c, d, ux), uy);
}

export function fbm(x, y, oct = 4, lac = 2.02, gain = 0.5) {
  let sum = 0, amp = 0.5, freq = 1, norm = 0;
  for (let i = 0; i < oct; i++) {
    sum += amp * gnoise(x * freq, y * freq);
    norm += amp;
    freq *= lac;
    amp *= gain;
  }
  return sum / norm;
}

export function ridged(x, y, oct = 4, lac = 2.1, gain = 0.52) {
  let sum = 0, amp = 0.5, freq = 1, norm = 0, w = 1;
  for (let i = 0; i < oct; i++) {
    let s = 1 - Math.abs(gnoise(x * freq, y * freq));
    s = s * s * w;
    w = clamp(s * 1.8, 0, 1);
    sum += s * amp;
    norm += amp;
    freq *= lac;
    amp *= gain;
  }
  return sum / norm;
}

export function pnoise(x, y, px, py = px) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const uy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const mod = (v, p) => ((v % p) + p) % p;
  const x0 = mod(ix, px), x1 = mod(ix + 1, px);
  const y0 = mod(iy, py), y1 = mod(iy + 1, py);
  const a = grad2(x0, y0, fx, fy);
  const b = grad2(x1, y0, fx - 1, fy);
  const c = grad2(x0, y1, fx, fy - 1);
  const d = grad2(x1, y1, fx - 1, fy - 1);
  return mix(mix(a, b, ux), mix(c, d, ux), uy);
}

export function pfbm(x, y, px, py, oct = 4, lac = 2, gain = 0.5) {
  let sum = 0, amp = 0.5, freq = 1, norm = 0;
  for (let i = 0; i < oct; i++) {
    sum += amp * pnoise(x * freq, y * freq, px * freq, py * freq);
    norm += amp;
    freq *= lac;
    amp *= gain;
  }
  return sum / norm;
}

export function pridged(x, y, px, py, oct = 4, lac = 2, gain = 0.5) {
  let sum = 0, amp = 0.5, freq = 1, norm = 0;
  for (let i = 0; i < oct; i++) {
    const s = 1 - Math.abs(pnoise(x * freq, y * freq, px * freq, py * freq));
    sum += amp * s * s;
    norm += amp;
    freq *= lac;
    amp *= gain;
  }
  return sum / norm;
}

export function pworley(x, y, px, py = px) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const mod = (v, p) => ((v % p) + p) % p;
  let d1 = 1e9, d2 = 1e9, bestId = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cx = ix + dx, cy = iy + dy;
      const wx = mod(cx, px), wy = mod(cy, py);
      const jx = cx + hash2(wx * 13 + 7, wy * 31 + 19);
      const jy = cy + hash2(wx * 29 + 3, wy * 17 + 41);
      const dist = Math.hypot(jx - x, jy - y);
      if (dist < d1) {
        d2 = d1;
        d1 = dist;
        bestId = hash2(wx * 53 + 11, wy * 71 + 23);
      } else if (dist < d2) {
        d2 = dist;
      }
    }
  }
  return { d1, d2, edge: d2 - d1, id: bestId };
}

export class SedonaSunsetNoiseScript extends Script {
  static scriptName = 'sedonaSunsetNoise';
  initialize() {
    this.noise = { hash2, hash1, rng, gnoise, fbm, ridged, pnoise, pfbm, pridged, pworley, clamp, smoothstep, mix };
  }
}
