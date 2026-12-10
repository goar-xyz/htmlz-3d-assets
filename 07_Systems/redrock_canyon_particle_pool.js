import { Script, Vec3, Color, Entity, StandardMaterial } from 'playcanvas';

/**
 * Pooled cel-shaded particle system for red-rock dust plumes, gravel spray,
 * and landing bursts in PlayCanvas v2+.
 */
export class RedrockCanyonParticlePool extends Script {
  static scriptName = 'redrockCanyonParticlePool';

  /** @attribute */
  poolSize = 48;

  /** @attribute */
  dustColorHex = '#c78c62';

  _pool = [];
  _cursor = 0;
  _mat = null;

  initialize() {
    this._mat = new StandardMaterial();
    this._mat.diffuse = new Color().fromString(this.dustColorHex);
    this._mat.useLighting = false;
    this._mat.opacity = 0.85;
    this._mat.blendType = 2; // BLEND_NORMAL
    this._mat.update();

    for (let i = 0; i < this.poolSize; i++) {
      const e = new Entity(`DustParticle_${i}`);
      e.addComponent('render', { type: 'box', material: this._mat });
      e.enabled = false;
      this.app.root.addChild(e);
      this._pool.push({
        entity: e,
        vel: new Vec3(),
        age: 0,
        life: 0,
        startScale: 0.3,
      });
    }
  }

  emit(pos, vel, life = 0.75, scale = 0.35) {
    const p = this._pool[this._cursor];
    this._cursor = (this._cursor + 1) % this._pool.length;
    p.entity.setPosition(pos);
    p.entity.setLocalScale(scale, scale, scale);
    p.entity.enabled = true;
    p.vel.copy(vel);
    p.age = 0;
    p.life = life;
    p.startScale = scale;
  }

  update(dt) {
    for (const p of this._pool) {
      if (!p.entity.enabled) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.entity.enabled = false;
        continue;
      }
      const t = p.age / p.life;
      p.vel.y += 1.4 * dt;
      p.vel.scale(Math.exp(-2.5 * dt));
      const pos = p.entity.getPosition();
      pos.addScaled(p.vel, dt);
      p.entity.setPosition(pos);
      const s = p.startScale * (1 + t * 2.2) * (1 - t * 0.45);
      p.entity.setLocalScale(s, s, s);
    }
  }

  destroy() {
    for (const p of this._pool) p.entity.destroy();
    this._pool.length = 0;
    if (this._mat) this._mat.destroy();
  }
}
