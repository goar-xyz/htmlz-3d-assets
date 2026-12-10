import { Script, Vec3 } from 'playcanvas';

export const L = 640;
export const CHUNK = 80;
export const NCHUNK = L / CHUNK;
export const ROAD_HALF = 2.4;
export const RIBBON_HALF = 3.6;
export const RAIL = 2.75;

const K1 = (2 * Math.PI) / L;
const K2 = (4 * Math.PI) / L;
const K3 = (6 * Math.PI) / L;

export function roadX(z) {
  return 10 * Math.sin(K1 * z) + 4.5 * Math.sin(K2 * z + 0.8) + 2 * Math.cos(K3 * z - 0.4);
}

export function roadDX(z) {
  return 10 * K1 * Math.cos(K1 * z) + 4.5 * K2 * Math.cos(K2 * z + 0.8) - 2 * K3 * Math.sin(K3 * z - 0.4);
}

export function roadYaw(z) {
  return Math.atan2(-roadDX(z), -1);
}

export function faceRoadFromRight(z) {
  return Math.atan2(-1, roadDX(z));
}

export function faceRoadFromLeft(z) {
  return Math.atan2(1, -roadDX(z));
}

export function groundH(u, z) {
  const a = Math.abs(u);
  if (a <= 3.1) return 0;
  if (a <= 4.35) {
    const t = (a - 3.1) / 1.25;
    return -0.22 * t * t * (3 - 2 * t);
  }
  const n = pnoise(u * 0.14, z * 0.14);
  return -0.22 + (n - 0.5) * 0.08;
}

export function pnoise(u, z, s = 0) {
  const x = u + s * 17.3;
  const y = z + s * 31.7;
  return 0.5 + 0.5 * Math.sin(x * 1.7 + Math.cos(y * 1.3)) * Math.cos(y * 1.1 - Math.sin(x * 0.9));
}

export function smooth(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export function noise2(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const h = (ix, iy) => {
    const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  };
  const a = h(xi, yi);
  const b = h(xi + 1, yi);
  const c = h(xi, yi + 1);
  const d = h(xi + 1, yi + 1);
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
}

export class SummerCycleRoad extends Script {
  static scriptName = 'summerCycleRoad';

  samplePoint(u, z, out = new Vec3()) {
    out.set(roadX(z) + u, groundH(u, z), z);
    return out;
  }

  sampleYaw(z) {
    return roadYaw(z);
  }
}
