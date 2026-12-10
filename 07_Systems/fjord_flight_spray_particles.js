import { Script, Entity, Vec3, Color } from 'playcanvas';

/**
 * Pooled water spray droplets and waterfall mist particle system for PlayCanvas.
 */
export class FjordFlightSprayParticles extends Script {
  static scriptName = 'fjordFlightSprayParticles';

  maxParticles = 64;
  gravity = 9.81;
  emitRate = 24;

  initialize() {
    this._pool = [];
    this._emitAccum = 0;
    this._active = false;
    this._origin = new Vec3();

    for (let i = 0; i < this.maxParticles; i++) {
      const p = new Entity(`spray_droplet_${i}`);
      p.addComponent('render', { type: 'sphere' });
      p.setLocalScale(0.18, 0.18, 0.18);
      p.enabled = false;
      this.entity.addChild(p);
      this._pool.push({
        entity: p,
        vel: new Vec3(),
        life: 0,
        maxLife: 1,
        alive: false,
      });
    }
  }

  setEmission(active, worldOrigin) {
    this._active = active;
    if (worldOrigin) this._origin.copy(worldOrigin);
  }

  _spawn() {
    const slot = this._pool.find((s) => !s.alive);
    if (!slot) return;
    slot.alive = true;
    slot.life = 0;
    slot.maxLife = 0.65 + Math.random() * 0.55;
    slot.entity.setPosition(
      this._origin.x + (Math.random() - 0.5) * 1.4,
      this._origin.y + Math.random() * 0.25,
      this._origin.z + (Math.random() - 0.5) * 1.4
    );
    slot.vel.set(
      (Math.random() - 0.5) * 5.5,
      2.4 + Math.random() * 3.8,
      (Math.random() - 0.5) * 5.5
    );
    slot.entity.enabled = true;
  }

  update(dt) {
    if (this._active) {
      this._emitAccum += dt * this.emitRate;
      while (this._emitAccum >= 1) {
        this._emitAccum -= 1;
        this._spawn();
      }
    }

    for (const s of this._pool) {
      if (!s.alive) continue;
      s.life += dt;
      if (s.life >= s.maxLife) {
        s.alive = false;
        s.entity.enabled = false;
        continue;
      }
      s.vel.y -= this.gravity * dt;
      s.vel.scale(1 - 0.4 * dt);
      const p = s.entity.getPosition();
      p.addScaled(s.vel, dt);
      s.entity.setPosition(p);
      const scale = 0.18 * (1 - s.life / s.maxLife);
      s.entity.setLocalScale(scale, scale, scale);
    }
  }
}
