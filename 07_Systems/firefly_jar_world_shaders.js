import { Script, Color, Vec3, math } from 'playcanvas';
import { OAK, HOUSE, HOUSE_YAW, GATE, FENCE } from './firefly_jar_world_layout.js';

export const SWING = new Vec3(OAK.x + 5.7, 0, OAK.z + 3.7);
export const GRASS_ROOT = new Color(0x24 / 255, 0x40 / 255, 0x1a / 255);
export const GRASS_LUSH = new Color(0x4c / 255, 0x8a / 255, 0x2a / 255);
export const GRASS_DRY = new Color(0x7d / 255, 0x8a / 255, 0x2e / 255);
export const GRASS_TIP = new Color(0xa9 / 255, 0xb8 / 255, 0x62 / 255);

const fract = (v) => v - Math.floor(v);

export function hash21(x, y) {
  const qx = fract(x * 0.1031);
  const qy = fract(y * 0.1030);
  const qz = fract(x * 0.0973);
  const d = qx * (qy + 33.33) + qy * (qz + 33.33) + qz * (qx + 33.33);
  return fract((qx + d + qy + d) * (qz + d));
}

export function vnoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3.0 - 2.0 * fx);
  const uy = fy * fy * (3.0 - 2.0 * fy);
  const a = hash21(ix, iy);
  const b = hash21(ix + 1, iy);
  const c = hash21(ix, iy + 1);
  const d = hash21(ix + 1, iy + 1);
  return math.lerp(math.lerp(a, b, ux), math.lerp(c, d, ux), uy);
}

function segDist(px, py, ax, ay, bx, by) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const h = math.clamp((pax * bax + pay * bay) / (bax * bax + bay * bay), 0, 1);
  return Math.hypot(pax - bax * h, pay - bay * h);
}

export function yardMask(x, z) {
  const beyondFence = math.smoothstep(FENCE.minZ + 1.2, FENCE.minZ - 1.2, z);
  const d = Math.hypot((x - HOUSE.x) * 0.8, z - HOUSE.z);
  const near = math.smoothstep(26.0, 17.0, d);
  return beyondFence * near;
}

export function dirtMask(x, z) {
  const wob = (vnoise(x * 1.7, z * 1.7) - 0.5) * 0.5;
  const swing = math.smoothstep(1.75, 0.75, Math.hypot(x - SWING.x, (z - SWING.z) * 0.72) + wob);
  const path = math.smoothstep(0.95, 0.35, segDist(x, z, GATE.x, GATE.z + 3.5, HOUSE.x + 1.2, HOUSE.z + 7.0) + wob);
  const trunk = math.smoothstep(2.3, 1.0, Math.hypot(x - OAK.x, z - OAK.z) + wob);
  return math.clamp(Math.max(swing, path, trunk * 0.75), 0, 1);
}

export function patchNoise(x, z) {
  const a = vnoise(x * 0.045 + 3.1, z * 0.045 + 7.7);
  const b = vnoise(x * 0.16 + 11.3, z * 0.16 + 2.9);
  return math.clamp(a * 0.75 + b * 0.35 - 0.08, 0, 1);
}

/**
 * Shared meadow shader math, ground masks, and dynamic jar/porch lighting uniforms for Firefly Jar.
 */
export class FireflyJarWorldShaders extends Script {
  static scriptName = 'fireflyJarWorldShaders';

  jarPos = new Vec3(0, 1, 0);
  jarCol = new Color(1.0, 0.784, 0.439);
  jarInt = 0;
  porchOn = 0;
  flyLights = [
    [0, -99, 0, 0],
    [0, -99, 0, 0],
    [0, -99, 0, 0],
    [0, -99, 0, 0],
  ];

  jarLightAt(wx, wy, wz, nx, ny, nz, wrap = 0.3) {
    const lx = this.jarPos.x - wx;
    const ly = this.jarPos.y - wy;
    const lz = this.jarPos.z - wz;
    const d = Math.hypot(lx, ly, lz);
    const invD = 1 / Math.max(0.001, d);
    const nl = math.clamp((nx * lx + ny * ly + nz * lz) * invD * (1 - wrap) + wrap, 0, 1);
    const atten = Math.min(0.42, 1.0 / (d * d * 3.4 + 1.0)) * math.smoothstep(3.2, 1.1, d);
    const k = this.jarInt * atten * nl;
    return [this.jarCol.r * k, this.jarCol.g * k, this.jarCol.b * k];
  }

  porchLightAt(wx, wz) {
    const dx = wx - HOUSE.x;
    const dz = wz - HOUSE.z;
    if (dx * dx + dz * dz >= 26 * 26 || this.porchOn <= 0.01) return [0, 0, 0];
    const hc = Math.cos(HOUSE_YAW);
    const hs = Math.sin(HOUSE_YAW);
    const lx = dx * hc - dz * hs;
    const lz = dx * hs + dz * hc;
    const Lx = 0.98, Ly = 2.55, Lz = 3.7, edge = 5.78;
    const t = (edge - Lz) / Math.max(0.05, lz - Lz);
    const xc = (lx - Lx) * t + Lx;
    const yc = Ly * (1 - t);
    let post = 0;
    for (const px of [-4.45, -2.35, -0.95, 0.95, 2.35, 4.45]) {
      post = Math.max(post, math.smoothstep(0.13, 0.06, Math.abs(xc - px)));
    }
    const railed = math.smoothstep(0.9, 1.0, Math.abs(xc)) * math.smoothstep(4.5, 4.4, Math.abs(xc));
    const baluster = math.smoothstep(0.3, 0.42, Math.abs(fract(xc / 0.21) - 0.5) * 2.0) * 0.55;
    const rail = Math.max(
      math.smoothstep(0.05, 0.02, Math.abs(yc - 1.48)),
      math.smoothstep(0.05, 0.02, Math.abs(yc - 0.76)),
      baluster * math.smoothstep(0.74, 0.8, yc) * math.smoothstep(1.5, 1.44, yc)
    ) * railed;
    const floorMask = math.smoothstep(0.62, 0.5, yc);
    const lit = 1.0 - Math.max(post, rail, floorMask);
    const dist = Math.hypot(lx - Lx, lz - Lz);
    const inFront = math.smoothstep(5.8, 6.6, lz) * math.smoothstep(8.5, 3.0, Math.abs(xc));
    const fall = (1.0 / (dist * dist * 0.02 + 1.0)) * math.smoothstep(19.0, 9.0, dist);
    const k = lit * inFront * fall * this.porchOn;
    return [1.0 * k, 0.66 * k, 0.34 * k];
  }
}
