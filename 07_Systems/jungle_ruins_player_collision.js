import { Script } from 'playcanvas';
import { clamp } from './jungle_ruins_noise.js';

export class JungleRuinsPlayerCollision extends Script {
  static scriptName = 'jungleRuinsPlayerCollision';

  initialize() {
    this.boxes = [];
    this.cylinders = [];
    this.bounds = { minX: -80, maxX: 90, minZ: -440, maxZ: 36 };
    this.terrainHeight = () => 0;
  }

  setTerrainHeightFn(fn) {
    this.terrainHeight = fn;
  }

  addBox({ x, z, halfX, halfZ, angle = 0, minY = 0, maxY = 4, stepable = true }) {
    this.boxes.push({
      x, z, halfX, halfZ,
      cos: Math.cos(angle), sin: Math.sin(angle),
      minY, maxY, stepable,
    });
  }

  addCylinder({ x, z, r, minY = 0, maxY = 8 }) {
    this.cylinders.push({ x, z, r, minY, maxY });
  }

  supportHeight(x, z, footY, maxStepUp = 0.55) {
    let h = this.terrainHeight(x, z);
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (!b.stepable) continue;
      if (b.maxY > footY + maxStepUp) continue;
      const dx = x - b.x, dz = z - b.z;
      const lx = dx * b.cos + dz * b.sin;
      const lz = -dx * b.sin + dz * b.cos;
      if (Math.abs(lx) <= b.halfX && Math.abs(lz) <= b.halfZ && b.maxY > h) {
        h = b.maxY;
      }
    }
    return h;
  }

  resolveHorizontal(pos, radius = 0.35, footY = pos.y, height = 1.7, maxStepUp = 0.55) {
    const y0 = footY + maxStepUp;
    const y1 = footY + height;
    let x = clamp(pos.x, this.bounds.minX + radius, this.bounds.maxX - radius);
    let z = clamp(pos.z, this.bounds.minZ + radius, this.bounds.maxZ - radius);

    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < this.cylinders.length; i++) {
        const c = this.cylinders[i];
        if (y1 <= c.minY || y0 >= c.maxY) continue;
        const dx = x - c.x, dz = z - c.z;
        const minD = c.r + radius;
        const d2 = dx * dx + dz * dz;
        if (d2 < minD * minD && d2 > 1e-8) {
          const d = Math.sqrt(d2);
          x = c.x + (dx / d) * minD;
          z = c.z + (dz / d) * minD;
        }
      }
      for (let i = 0; i < this.boxes.length; i++) {
        const b = this.boxes[i];
        if (y1 <= b.minY || y0 >= b.maxY) continue;
        const dx = x - b.x, dz = z - b.z;
        const lx = dx * b.cos + dz * b.sin;
        const lz = -dx * b.sin + dz * b.cos;
        const cx = clamp(lx, -b.halfX, b.halfX);
        const cz = clamp(lz, -b.halfZ, b.halfZ);
        const px = lx - cx, pz = lz - cz;
        const d2 = px * px + pz * pz;
        if (d2 < radius * radius) {
          let nlx = lx, nlz = lz;
          if (d2 > 1e-8) {
            const d = Math.sqrt(d2);
            const push = radius - d;
            nlx += (px / d) * push;
            nlz += (pz / d) * push;
          } else {
            const ox = b.halfX - Math.abs(lx);
            const oz = b.halfZ - Math.abs(lz);
            if (ox < oz) nlx = (lx >= 0 ? 1 : -1) * (b.halfX + radius);
            else nlz = (lz >= 0 ? 1 : -1) * (b.halfZ + radius);
          }
          x = b.x + nlx * b.cos - nlz * b.sin;
          z = b.z + nlx * b.sin + nlz * b.cos;
        }
      }
    }
    pos.x = x;
    pos.z = z;
    return pos;
  }
}
