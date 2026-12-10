import { Script } from 'playcanvas';

/**
 * Spatial-grid 2D/3D cylinder and oriented-box collider system for Tropical Island.
 */
export class TropicalIslandColliders extends Script {
  static scriptName = 'tropicalIslandColliders';

  cellSize = 16;
  _cells = new Map();
  _items = [];

  _key(cx, cz) {
    return `${cx},${cz}`;
  }

  _insert(item, minX, maxX, minZ, maxZ) {
    const cs = this.cellSize;
    const x0 = Math.floor(minX / cs);
    const x1 = Math.floor(maxX / cs);
    const z0 = Math.floor(minZ / cs);
    const z1 = Math.floor(maxZ / cs);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const k = this._key(cx, cz);
        let arr = this._cells.get(k);
        if (!arr) {
          arr = [];
          this._cells.set(k, arr);
        }
        arr.push(item);
      }
    }
  }

  addCylinder(x, z, r, yMin = -1e4, yMax = 1e4) {
    const item = { type: 'cyl', x, z, r, yMin, yMax };
    this._items.push(item);
    this._insert(item, x - r, x + r, z - r, z + r);
  }

  addBox(x, z, hx, hz, yaw = 0, yMin = -1e4, yMax = 1e4) {
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const ex = Math.abs(hx * c) + Math.abs(hz * s);
    const ez = Math.abs(hx * s) + Math.abs(hz * c);
    const item = { type: 'box', x, z, hx, hz, c, s, yMin, yMax };
    this._items.push(item);
    this._insert(item, x - ex, x + ex, z - ez, z + ez);
  }

  resolve(pos, radius = 0.35, height = 1.75) {
    const cs = this.cellSize;
    const cx = Math.floor(pos.x / cs);
    const cz = Math.floor(pos.z / cs);
    const seen = new Set();
    const pMin = pos.y + 0.25;
    const pMax = pos.y + height;

    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const arr = this._cells.get(this._key(cx + dx, cz + dz));
        if (!arr) continue;
        for (const it of arr) {
          if (seen.has(it)) continue;
          seen.add(it);
          if (pMax < it.yMin || pMin > it.yMax) continue;

          if (it.type === 'cyl') {
            const rx = pos.x - it.x;
            const rz = pos.z - it.z;
            const d2 = rx * rx + rz * rz;
            const minD = it.r + radius;
            if (d2 < minD * minD && d2 > 1e-8) {
              const d = Math.sqrt(d2);
              const push = (minD - d) / d;
              pos.x += rx * push;
              pos.z += rz * push;
            }
          } else {
            const lx = (pos.x - it.x) * it.c + (pos.z - it.z) * it.s;
            const lz = -(pos.x - it.x) * it.s + (pos.z - it.z) * it.c;
            const clx = Math.max(-it.hx, Math.min(it.hx, lx));
            const clz = Math.max(-it.hz, Math.min(it.hz, lz));
            const dx2 = lx - clx;
            const dz2 = lz - clz;
            const d2 = dx2 * dx2 + dz2 * dz2;
            if (d2 < radius * radius && d2 > 1e-8) {
              const d = Math.sqrt(d2);
              const push = (radius - d) / d;
              const px = dx2 * push;
              const pz = dz2 * push;
              pos.x += px * it.c - pz * it.s;
              pos.z += px * it.s + pz * it.c;
            }
          }
        }
      }
    }
  }
}
