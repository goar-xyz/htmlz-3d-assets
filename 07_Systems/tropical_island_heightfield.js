import { Script, Vec3, math } from 'playcanvas';

/**
 * Heightfield sampler and terrain query system for Tropical Island.
 * Decodes 2048x2048 delta-encoded height data or samples from a heightmap buffer.
 */
export class TropicalIslandHeightfield extends Script {
  static scriptName = 'tropicalIslandHeightfield';

  worldSize = 2048;
  halfWorld = 1024;
  gridSize = 2048;
  hMin = -90;
  hMax = 250;
  heights = null;
  ready = false;

  initialize() {
    this._tmpNormal = new Vec3();
  }

  loadFromDeltaBuffer(arrayBuffer) {
    const N = this.gridSize;
    const planes = new Uint8Array(arrayBuffer);
    const heights = new Float32Array(N * N);
    const scale = (this.hMax - this.hMin) / 65535;
    let prevRowStart = 0;
    for (let j = 0; j < N; j++) {
      let prev = j > 0 ? prevRowStart : 0;
      for (let i = 0; i < N; i++) {
        const k = j * N + i;
        const d = planes[k] | (planes[N * N + k] << 8);
        const v = (prev + d) & 0xffff;
        if (i === 0) prevRowStart = v;
        heights[k] = this.hMin + v * scale;
        prev = v;
      }
    }
    this.heights = heights;
    this.ready = true;
  }

  height(x, z) {
    if (!this.heights) return 0;
    const N = this.gridSize;
    const fx = math.clamp(((x + this.halfWorld) / this.worldSize) * (N - 1), 0, N - 1.001);
    const fz = math.clamp(((z + this.halfWorld) / this.worldSize) * (N - 1), 0, N - 1.001);
    const i0 = Math.floor(fx);
    const j0 = Math.floor(fz);
    const tx = fx - i0;
    const tz = fz - j0;
    const h00 = this.heights[j0 * N + i0];
    const h10 = this.heights[j0 * N + i0 + 1];
    const h01 = this.heights[(j0 + 1) * N + i0];
    const h11 = this.heights[(j0 + 1) * N + i0 + 1];
    const hx0 = h00 + (h10 - h00) * tx;
    const hx1 = h01 + (h11 - h01) * tx;
    return hx0 + (hx1 - hx0) * tz;
  }

  normal(x, z, out = new Vec3()) {
    const eps = 1.0;
    const hL = this.height(x - eps, z);
    const hR = this.height(x + eps, z);
    const hD = this.height(x, z - eps);
    const hU = this.height(x, z + eps);
    out.set(hL - hR, 2 * eps, hD - hU).normalize();
    return out;
  }

  slope(x, z) {
    const n = this.normal(x, z, this._tmpNormal);
    return Math.acos(math.clamp(n.y, -1, 1));
  }
}
