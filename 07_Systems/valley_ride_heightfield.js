import { Script, Vec3, math } from 'playcanvas';

/**
 * Baked heightfield and river/pool water query system for Valley Ride.
 * Provides bilinear terrain elevation, surface normals, slope steepness, and water depth.
 */
export class ValleyRideHeightfield extends Script {
  static scriptName = 'valleyRideHeightfield';

  /** @attribute */
  worldSize = 2048;

  /** @attribute */
  hMin = -20;

  /** @attribute */
  hMax = 620;

  /** @attribute */
  gridResolution = 2048;

  heights = null;
  river = [];
  pool = { x: -174, z: -650, r: 15, level: 53.51 };

  _n = 2048;
  _halfWorld = 1024;
  _tmpN = new Vec3();

  initialize() {
    this._n = this.gridResolution;
    this._halfWorld = this.worldSize * 0.5;
  }

  /**
   * Load baked height.bin.gz and meta.json from a base URL (e.g., '/world/').
   */
  async loadFromUrl(baseUrl) {
    const [hBuf, metaRes] = await Promise.all([
      this._fetchGz(`${baseUrl}height.bin.gz`),
      fetch(`${baseUrl}meta.json`).then((r) => r.json()),
    ]);
    const N = metaRes.N || this._n;
    this._n = N;
    this.hMin = metaRes.H_MIN ?? this.hMin;
    this.hMax = metaRes.H_MAX ?? this.hMax;
    this.worldSize = metaRes.worldSize ?? this.worldSize;
    this._halfWorld = this.worldSize * 0.5;

    const raw = new Uint8Array(hBuf);
    const heights = new Float32Array(N * N);
    const half = N * N;
    for (let j = 0; j < N; j++) {
      let acc = 0;
      for (let i = 0; i < N; i++) {
        const o = j * N + i;
        const d = raw[o] | (raw[half + o] << 8);
        const signed = d & 0x8000 ? d - 0x10000 : d;
        acc = (acc + signed) & 0xffff;
        heights[o] = this.hMin + (acc / 65535) * (this.hMax - this.hMin);
      }
    }
    this.heights = heights;

    if (Array.isArray(metaRes.river)) {
      this.river = metaRes.river.map(([x, z, bed, water, w, s]) => ({ x, z, bed, water, w, s }));
    }
    if (metaRes.pool) {
      this.pool = {
        x: metaRes.pool.p[0],
        z: metaRes.pool.p[1],
        r: metaRes.pool.r,
        level: metaRes.pool.level,
      };
    }
    return this;
  }

  async _fetchGz(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
    const ab = await res.arrayBuffer();
    const bytes = new Uint8Array(ab);
    if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return ab;
    const ds = new DecompressionStream('gzip');
    const out = new Response(new Blob([bytes]).stream().pipeThrough(ds));
    return out.arrayBuffer();
  }

  height(x, z) {
    if (!this.heights) return 0;
    const N = this._n;
    const fx = math.clamp(((x + this._halfWorld) / this.worldSize) * (N - 1), 0, N - 1.0001);
    const fz = math.clamp(((z + this._halfWorld) / this.worldSize) * (N - 1), 0, N - 1.0001);
    const i = Math.floor(fx);
    const j = Math.floor(fz);
    const tx = fx - i;
    const tz = fz - j;
    const h00 = this.heights[j * N + i];
    const h10 = this.heights[j * N + i + 1];
    const h01 = this.heights[(j + 1) * N + i];
    const h11 = this.heights[(j + 1) * N + i + 1];
    return math.lerp(math.lerp(h00, h10, tx), math.lerp(h01, h11, tx), tz);
  }

  normal(x, z, out = this._tmpN) {
    const eps = 1.0;
    const hx0 = this.height(x - eps, z);
    const hx1 = this.height(x + eps, z);
    const hz0 = this.height(x, z - eps);
    const hz1 = this.height(x, z + eps);
    out.set(hx0 - hx1, 2 * eps, hz0 - hz1).normalize();
    return out;
  }

  slope(x, z) {
    const n = this.normal(x, z);
    return Math.acos(math.clamp(n.y, -1, 1));
  }

  waterAt(x, z) {
    const dp = Math.hypot(x - this.pool.x, z - this.pool.z);
    if (dp <= this.pool.r) return this.pool.level;
    let bestD = Infinity;
    let bestW = -Infinity;
    for (let i = 0; i < this.river.length; i += 2) {
      const s = this.river[i];
      const d = Math.hypot(x - s.x, z - s.z);
      if (d <= s.w && d < bestD) {
        bestD = d;
        bestW = s.water;
      }
    }
    return bestW;
  }
}
