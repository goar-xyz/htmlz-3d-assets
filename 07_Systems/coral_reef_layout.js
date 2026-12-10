import { Script, Vec3 } from 'playcanvas';

/**
 * Spatial layout, seabed heightfield, reefness mask, bommies, and turtle patrol route for Coral Reef.
 */
export class CoralReefLayout extends Script {
  static scriptName = 'coralReefLayout';

  static SPAWN = {
    position: new Vec3(0.4, -3.15, 9.0),
    lookAt: new Vec3(0.3, -3.75, -1.0),
  };

  static ISLAND = { x: 86, z: -96, r: 42 };

  static BOMMIES = [
    { x: -1.4, z: 3.4, r: 5.5, h: 1.75 },
    { x: 9.6, z: -6.4, r: 6.2, h: 2.0 },
    { x: 11.4, z: -18.2, r: 4.9, h: 1.65 },
    { x: -13.2, z: -4.8, r: 5.4, h: 1.55 },
    { x: -20.5, z: -17.5, r: 5.2, h: 1.45 },
    { x: -29.0, z: -30.5, r: 4.5, h: 1.25 },
    { x: 2.0, z: -29.0, r: 5.8, h: 1.85 },
    { x: 6.7, z: 10.1, r: 4.6, h: 1.35 },
  ];

  static PATH_WAYPOINTS = [
    new Vec3(1.2, -3.15, 5.2),
    new Vec3(5.2, -3.35, 1.5),
    new Vec3(10.8, -3.1, -6.5),
    new Vec3(12.2, -3.0, -17.5),
    new Vec3(4.5, -3.3, -27.5),
    new Vec3(-10.5, -3.4, -31.0),
    new Vec3(-25.5, -2.95, -28.0),
    new Vec3(-19.5, -3.2, -16.5),
    new Vec3(-11.0, -3.3, -4.5),
    new Vec3(-3.5, -3.2, 3.0),
  ];

  static _clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  static _smooth(e0, e1, x) {
    const t = CoralReefLayout._clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  static _hash2(ix, iz) {
    const s = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  static _noise2(x, z) {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const fx = x - ix;
    const fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx);
    const uz = fz * fz * (3 - 2 * fz);
    const a = CoralReefLayout._hash2(ix, iz);
    const b = CoralReefLayout._hash2(ix + 1, iz);
    const c = CoralReefLayout._hash2(ix, iz + 1);
    const d = CoralReefLayout._hash2(ix + 1, iz + 1);
    return (a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz) * 2 - 1;
  }

  static _fbm2(x, z, oct = 3) {
    let sum = 0;
    let amp = 0.5;
    let freq = 1;
    for (let i = 0; i < oct; i++) {
      sum += amp * CoralReefLayout._noise2(x * freq, z * freq);
      freq *= 2.02;
      amp *= 0.5;
    }
    return sum;
  }

  /**
   * Sample closed Catmull-Rom patrol path at normalized t in [0, 1).
   */
  samplePath(t, out = new Vec3()) {
    const pts = CoralReefLayout.PATH_WAYPOINTS;
    const n = pts.length;
    const u = (((t % 1) + 1) % 1) * n;
    const i = Math.floor(u);
    const f = u - i;
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i % n];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const f2 = f * f;
    const f3 = f2 * f;
    out.set(
      0.5 * (2 * p1.x + (-p0.x + p2.x) * f + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * f2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * f3),
      0.5 * (2 * p1.y + (-p0.y + p2.y) * f + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * f2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * f3),
      0.5 * (2 * p1.z + (-p0.z + p2.z) * f + (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * f2 + (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * f3)
    );
    return out;
  }

  /**
   * Seabed elevation (negative below water level) at world (x, z).
   */
  seabed(x, z) {
    let y = -5.4 + CoralReefLayout._fbm2(x * 0.045, z * 0.045, 3) * 0.55;
    y += Math.sin(x * 0.85 + z * 0.35 + CoralReefLayout._noise2(x * 0.14, z * 0.14) * 1.4) * 0.045;

    for (const b of CoralReefLayout.BOMMIES) {
      const d = Math.hypot(x - b.x, z - b.z) / b.r;
      if (d < 1.25) {
        const mound = Math.pow(Math.max(0, 1 - d * d), 1.65);
        y += b.h * mound;
      }
    }

    const dropDist = -(x + 34) * 0.65 - (z + 34) * 0.76;
    if (dropDist > 0) {
      y -= CoralReefLayout._smooth(0, 22, dropDist) * 18.0;
    }

    const isleDist = Math.hypot(x - CoralReefLayout.ISLAND.x, z - CoralReefLayout.ISLAND.z);
    if (isleDist < CoralReefLayout.ISLAND.r * 1.8) {
      const f = CoralReefLayout._smooth(CoralReefLayout.ISLAND.r * 1.8, CoralReefLayout.ISLAND.r * 0.85, isleDist);
      y += f * 5.2;
    }
    return y;
  }

  /**
   * Reef rock vs sand mask in [0, 1] at world (x, z).
   */
  reefness(x, z) {
    let r = 0;
    for (const b of CoralReefLayout.BOMMIES) {
      const d = Math.hypot(x - b.x, z - b.z) / b.r;
      if (d < 1.15) {
        r = Math.max(r, CoralReefLayout._smooth(1.15, 0.25, d));
      }
    }
    return CoralReefLayout._clamp(r + CoralReefLayout._fbm2(x * 0.12 + 5, z * 0.12 - 3, 2) * 0.18, 0, 1);
  }

  seabedNormal(x, z, out = new Vec3()) {
    const e = 0.25;
    const hx = this.seabed(x + e, z) - this.seabed(x - e, z);
    const hz = this.seabed(x, z + e) - this.seabed(x, z - e);
    return out.set(-hx, e * 2, -hz).normalize();
  }
}
