import { Script, Vec3 } from 'playcanvas';

export const VALLEY_RIDE_STEP_UP = 0.65;
export const VALLEY_RIDE_CLEARANCE = 2.9;

const CELL = 16;
const PAD = 0.6;

/**
 * Uniform spatial hash grid for static obstacle collision (circles, oriented boxes, ring walls)
 * and walkable elevated surfaces in Valley Ride.
 */
export class ValleyRideColliders extends Script {
  static scriptName = 'valleyRideColliders';

  count = 0;
  _grid = new Map();

  _key(i, j) {
    return (i + 4096) * 8192 + (j + 4096);
  }

  _cells(minX, maxX, minZ, maxZ, pad = 0) {
    minX -= pad; maxX += pad; minZ -= pad; maxZ += pad;
    const out = [];
    for (let i = Math.floor(minX / CELL); i <= Math.floor(maxX / CELL); i++) {
      for (let j = Math.floor(minZ / CELL); j <= Math.floor(maxZ / CELL); j++) {
        out.push(this._key(i, j));
      }
    }
    return out;
  }

  _bucket(k) {
    let b = this._grid.get(k);
    if (!b) {
      b = { obs: [], surf: [] };
      this._grid.set(k, b);
    }
    return b;
  }

  clear() {
    this._grid.clear();
    this.count = 0;
  }

  addCircle(x, z, r, y0 = -1e9, y1 = 1e9) {
    const o = { kind: 'circle', x, z, r, hx: r, hz: r, c: 1, s: 0, y0, y1 };
    for (const k of this._cells(x - r, x + r, z - r, z + r, PAD)) this._bucket(k).obs.push(o);
    this.count++;
  }

  addBox(x, z, hx, hz, yaw = 0, y0 = -1e9, y1 = 1e9) {
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const ex = Math.abs(hx * c) + Math.abs(hz * s);
    const ez = Math.abs(hx * s) + Math.abs(hz * c);
    const o = { kind: 'box', x, z, r: Math.hypot(hx, hz), hx, hz, c, s, y0, y1 };
    for (const k of this._cells(x - ex, x + ex, z - ez, z + ez, PAD)) this._bucket(k).obs.push(o);
    this.count++;
  }

  addSurface(surface) {
    for (const k of this._cells(surface.minX, surface.maxX, surface.minZ, surface.maxZ)) {
      this._bucket(k).surf.push(surface);
    }
  }

  surfaceHeight(x, z, maxY) {
    const b = this._grid.get(this._key(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (!b) return null;
    let best = null;
    for (const s of b.surf) {
      const h = s.height(x, z, maxY);
      if (h !== null && (best === null || h > best)) best = h;
    }
    return best;
  }

  resolve(pos, radius, height = VALLEY_RIDE_CLEARANCE) {
    const b = this._grid.get(this._key(Math.floor(pos.x / CELL), Math.floor(pos.z / CELL)));
    if (!b) return;
    const yBot = pos.y;
    const yTop = pos.y + height;
    for (const o of b.obs) {
      if (yTop <= o.y0 || yBot >= o.y1) continue;
      if (o.kind === 'circle') {
        const dx = pos.x - o.x;
        const dz = pos.z - o.z;
        const d = Math.hypot(dx, dz);
        const minD = o.r + radius;
        if (d < minD && d > 1e-5) {
          const push = minD - d;
          pos.x += (dx / d) * push;
          pos.z += (dz / d) * push;
        }
      } else if (o.kind === 'box') {
        const dx = pos.x - o.x;
        const dz = pos.z - o.z;
        const lx = dx * o.c + dz * o.s;
        const lz = -dx * o.s + dz * o.c;
        const cx = Math.max(-o.hx, Math.min(o.hx, lx));
        const cz = Math.max(-o.hz, Math.min(o.hz, lz));
        const px = lx - cx;
        const pz = lz - cz;
        const d = Math.hypot(px, pz);
        if (d < radius && d > 1e-5) {
          const push = radius - d;
          const nx = (px / d) * push;
          const nz = (pz / d) * push;
          pos.x += nx * o.c - nz * o.s;
          pos.z += nx * o.s + nz * o.c;
        }
      }
    }
  }
}
