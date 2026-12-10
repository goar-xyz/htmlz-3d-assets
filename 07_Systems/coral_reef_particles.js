import { Script, Vec3 } from 'playcanvas';

/**
 * Marine snow, rising bubble plumes, coral crumbs, and surface water spray pool for Coral Reef.
 */
export class CoralReefParticles extends Script {
  static scriptName = 'coralReefParticles';

  /** @attribute */
  maxPooled = 600;

  _pool = [];
  _cursor = 0;
  _waves = null;

  initialize() {
    this._waves = this.app.root.findByName('WaveSystem')?.script?.coralReefWaves || null;
    for (let i = 0; i < this.maxPooled; i++) {
      this._pool.push({
        active: false,
        kind: 0, // 0=bubble, 1=crumb, 2=spray
        pos: new Vec3(),
        vel: new Vec3(),
        life: 0,
        maxLife: 1,
        size: 0.01,
      });
    }
  }

  _alloc(kind, pos, vel, life, size) {
    const p = this._pool[this._cursor];
    this._cursor = (this._cursor + 1) % this._pool.length;
    p.active = true;
    p.kind = kind;
    p.pos.copy(pos);
    p.vel.copy(vel);
    p.life = 0;
    p.maxLife = life;
    p.size = size;
    return p;
  }

  spawnBubbles(origin, count = 16) {
    for (let i = 0; i < count; i++) {
      const p = new Vec3(
        origin.x + (Math.random() - 0.5) * 0.25,
        origin.y + (Math.random() - 0.5) * 0.25,
        origin.z + (Math.random() - 0.5) * 0.25
      );
      const v = new Vec3(
        (Math.random() - 0.5) * 0.25,
        0.35 + Math.random() * 0.45,
        (Math.random() - 0.5) * 0.25
      );
      this._alloc(0, p, v, 1.2 + Math.random() * 2.2, 0.004 + Math.random() * 0.018);
    }
  }

  spawnSpray(origin, count = 20, upward = 1.4) {
    for (let i = 0; i < count; i++) {
      const p = new Vec3(
        origin.x + (Math.random() - 0.5) * 0.35,
        origin.y,
        origin.z + (Math.random() - 0.5) * 0.35
      );
      const v = new Vec3(
        (Math.random() - 0.5) * 1.6,
        upward * (0.5 + Math.random() * 0.8),
        (Math.random() - 0.5) * 1.6
      );
      this._alloc(2, p, v, 0.5 + Math.random() * 0.7, 0.006 + Math.random() * 0.014);
    }
  }

  update(dt) {
    const clampedDt = Math.min(dt, 0.05);
    for (let i = 0; i < this._pool.length; i++) {
      const p = this._pool[i];
      if (!p.active) continue;
      p.life += clampedDt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      if (p.kind === 2) {
        p.vel.y -= 9.81 * clampedDt;
      } else if (p.kind === 0) {
        p.vel.x += Math.sin(p.life * 6 + i) * 0.15 * clampedDt;
      }
      p.pos.addScaledVector(p.vel, clampedDt);
      if (p.kind === 0) {
        const surfY = this._waves ? this._waves.waveHeight(p.pos.x, p.pos.z) : 0;
        if (p.pos.y >= surfY) p.active = false;
      }
    }
  }
}
