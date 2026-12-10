import { Script, Vec3 } from 'playcanvas';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const PI = Math.PI;

export function createWorldCollision(app = null, { colliders = [], spawn = { x: 0, z: 24 }, halfSize = 30 } = {}) {
  const SPAWN = spawn, HALF = halfSize;

  function blocked(x, z, y0, y1, radius) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (y1 <= c.minY + 0.02 || y0 >= c.maxY - 0.02) continue;
      const cx = clamp(x, c.minX, c.maxX), cz = clamp(z, c.minZ, c.maxZ);
      const dx = x - cx, dz = z - cz;
      if (dx * dx + dz * dz < radius * radius) return true;
    }
    return false;
  }

  function depenetrate(pos, radius, y0, y1) {
    for (let pass = 0; pass < 2; pass++) {
      let moved = false;
      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        if (y1 <= c.minY + 0.02 || y0 >= c.maxY - 0.02) continue;
        const cx = clamp(pos.x, c.minX, c.maxX), cz = clamp(pos.z, c.minZ, c.maxZ);
        const dx = pos.x - cx, dz = pos.z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= radius * radius) continue;
        moved = true;
        if (d2 > 1e-8) {
          const d = Math.sqrt(d2), push = radius - d;
          pos.x += (dx / d) * push; pos.z += (dz / d) * push;
        } else {
          const l = pos.x - c.minX, r = c.maxX - pos.x;
          const b = pos.z - c.minZ, f = c.maxZ - pos.z;
          const m = Math.min(l, r, b, f);
          if (m === l) pos.x = c.minX - radius;
          else if (m === r) pos.x = c.maxX + radius;
          else if (m === b) pos.z = c.minZ - radius;
          else pos.z = c.maxZ + radius;
        }
      }
      if (!moved) break;
    }
  }

  function moveSlide(pos, dx, dz, radius, height) {
    const y0 = pos.y + 0.30, y1 = pos.y + height - 0.05;
    if (blocked(pos.x, pos.z, y0, y1, radius)) {
      pos.x += dx; pos.z += dz;
      depenetrate(pos, radius, y0, y1);
      return;
    }
    if (dx !== 0 && !blocked(pos.x + dx, pos.z, y0, y1, radius)) pos.x += dx;
    if (dz !== 0 && !blocked(pos.x, pos.z + dz, y0, y1, radius)) pos.z += dz;
  }

  function nearestFree(x, z, radius, height, maxR = 7, baseY = 0) {
    const free = (px, pz) => !blocked(px, pz, baseY + 0.30, baseY + height - 0.05, radius);
    if (free(x, z)) return [x, z];
    for (let r = 0.8; r <= maxR; r += 0.8) {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * PI * 2 + r;
        const nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r;
        if (Math.abs(nx) > HALF - 1.5 || Math.abs(nz) > HALF - 1.5) continue;
        if (free(nx, nz)) return [nx, nz];
      }
    }
    return [x, z];
  }

  const walkable = (() => {
    const STEP = 0.5, W = Math.round((HALF * 2) / STEP) + 1;
    const cell = v => Math.round((v + HALF) / STEP);
    const world = c => c * STEP - HALF;
    let ok = null;
    function build() {
      const free = new Uint8Array(W * W);
      for (let j = 0; j < W; j++) for (let i = 0; i < W; i++)
        free[j * W + i] = blocked(world(i), world(j), 0.30, 1.65, 0.34) ? 0 : 1;
      ok = new Uint8Array(W * W);
      const s = cell(SPAWN.z) * W + cell(SPAWN.x);
      const q = [s]; ok[s] = 1;
      for (let h = 0; h < q.length; h++) {
        const cur = q[h], ci = cur % W, cj = (cur - ci) / W;
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue;
          const ni = ci + di, nj = cj + dj;
          if (ni < 0 || nj < 0 || ni >= W || nj >= W) continue;
          const n = nj * W + ni;
          if (ok[n] || !free[n]) continue;
          if (di && dj && (!free[cj * W + ni] || !free[nj * W + ci])) continue;
          ok[n] = 1; q.push(n);
        }
      }
    }
    return (x, z) => {
      if (!ok) build();
      const i = cell(x), j = cell(z);
      if (i < 0 || j < 0 || i >= W || j >= W) return false;
      return !!ok[j * W + i];
    };
  })();

  function nearestReachable(x, z, radius, height, maxR = 10) {
    const good = (px, pz) => !blocked(px, pz, 0.30, height - 0.05, radius) && walkable(px, pz);
    if (good(x, z)) return [x, z];
    for (let r = 0.8; r <= maxR; r += 0.8) {
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * PI * 2 + r;
        const nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r;
        if (Math.abs(nx) > HALF - 1.5 || Math.abs(nz) > HALF - 1.5) continue;
        if (good(nx, nz)) return [nx, nz];
      }
    }
    return nearestFree(x, z, radius, height, maxR, 0);
  }

  function groundAt(x, z, maxY) {
    if (app?.systems?.rigidbody) {
      const from = new Vec3(x, maxY + 0.12, z);
      const to = new Vec3(x, maxY - 90, z);
      const hit = app.systems.rigidbody.raycastFirst(from, to);
      if (hit && hit.point.y <= maxY + 0.02) return hit.point.y;
    }
    let bestY = 0;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ && c.maxY <= maxY + 0.02) {
        if (c.maxY > bestY) bestY = c.maxY;
      }
    }
    return bestY;
  }

  function ceilingAt(x, z, headY) {
    if (app?.systems?.rigidbody) {
      const from = new Vec3(x, headY - 0.05, z);
      const to = new Vec3(x, headY + 12, z);
      const hit = app.systems.rigidbody.raycastFirst(from, to);
      if (hit) return hit.point.y;
    }
    let bestY = Infinity;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ && c.minY >= headY - 0.05) {
        if (c.minY < bestY) bestY = c.minY;
      }
    }
    return bestY;
  }

  return { blocked, depenetrate, moveSlide, nearestFree, nearestReachable, groundAt, ceilingAt };
}

export class TacticalFpsWorldCollision extends Script {
  static scriptName = 'tacticalFpsWorldCollision';
  halfSize = 30;
  colliders = [];

  initialize() {
    const p = this.entity.getPosition();
    this.collision = createWorldCollision(this.app, {
      colliders: this.colliders,
      spawn: { x: p.x, z: p.z },
      halfSize: this.halfSize
    });
  }
}
