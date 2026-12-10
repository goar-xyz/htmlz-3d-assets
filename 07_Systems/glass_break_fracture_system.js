import { Script, Vec3 } from 'playcanvas';

/**
 * Ballistic rigid-body shard simulation for shattered glass bottles (gravity, rail/ground bounce, settle).
 */
export class GlassBreakFractureSystem extends Script {
  static scriptName = 'glassBreakFractureSystem';

  gravity = -9.81;
  railY = 1.165;
  groundY = 0.0;
  _shards = [];

  shatter(impactPoint, impactDir, shardCount = 36) {
    for (let i = 0; i < shardCount; i++) {
      const spread = new Vec3(
        (Math.random() - 0.5) * 3.2,
        Math.random() * 2.4 + 0.4,
        (Math.random() - 0.5) * 3.2
      );
      const vel = impactDir.clone().mulScalar(3.5 + Math.random() * 4.0).add(spread);
      this._shards.push({
        pos: impactPoint.clone(),
        vel,
        age: 0,
        settled: false,
      });
    }
  }

  clear() {
    this._shards.length = 0;
  }

  update(dt) {
    for (const sh of this._shards) {
      if (sh.settled) continue;
      sh.age += dt;
      sh.vel.y += this.gravity * dt;
      sh.pos.x += sh.vel.x * dt;
      sh.pos.y += sh.vel.y * dt;
      sh.pos.z += sh.vel.z * dt;
      if (sh.pos.y <= this.groundY) {
        sh.pos.y = this.groundY;
        sh.vel.y = Math.abs(sh.vel.y) * 0.25;
        sh.vel.x *= 0.65;
        sh.vel.z *= 0.65;
        if (sh.vel.length() < 0.15) sh.settled = true;
      }
    }
  }
}
