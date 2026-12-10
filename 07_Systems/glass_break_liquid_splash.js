import { Script, Vec3 } from 'playcanvas';

/**
 * Ballistic liquid droplet spray & wet-spot splatter simulation on bottle shatter.
 */
export class GlassBreakLiquidSplash extends Script {
  static scriptName = 'glassBreakLiquidSplash';

  gravity = -9.81;
  _drops = [];

  spawn(origin, dir, count = 48, color = '#d89a2a') {
    for (let i = 0; i < count; i++) {
      const vel = dir.clone().mulScalar(2.0 + Math.random() * 4.5);
      vel.x += (Math.random() - 0.5) * 2.8;
      vel.y += Math.random() * 2.6;
      vel.z += (Math.random() - 0.5) * 2.8;
      this._drops.push({ pos: origin.clone(), vel, color, age: 0, alive: true });
    }
  }

  clear() {
    this._drops.length = 0;
  }

  update(dt) {
    for (let i = this._drops.length - 1; i >= 0; i--) {
      const d = this._drops[i];
      d.age += dt;
      d.vel.y += this.gravity * dt;
      d.pos.x += d.vel.x * dt;
      d.pos.y += d.vel.y * dt;
      d.pos.z += d.vel.z * dt;
      if (d.pos.y <= 0 || d.age > 2.5) {
        this._drops.splice(i, 1);
      }
    }
  }
}
