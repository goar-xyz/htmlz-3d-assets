import { Script } from 'playcanvas';
import { mulberry32 } from './summer_cycle_rng.js';
import { roadX } from './summer_cycle_road.js';

export class SummerCycleFireflies extends Script {
  static scriptName = 'summerCycleFireflies';

  /** @attribute */
  intensity = 0;

  initialize() {
    this._rng = mulberry32(9001);
    this._time = 0;
    this._seeds = [];
    for (let i = 0; i < 64; i++) {
      this._seeds.push({
        u: (this._rng() > 0.5 ? 1 : -1) * (4.5 + this._rng() * 14),
        y: 0.4 + this._rng() * 1.8,
        z: -this._rng() * 160,
        ph: this._rng() * Math.PI * 2,
        sp: 0.6 + this._rng() * 0.8,
      });
    }
  }

  update(dt) {
    this._time += dt;
    const children = this.entity.children;
    const active = this.intensity > 0.05;
    for (let i = 0; i < children.length && i < this._seeds.length; i++) {
      const ent = children[i];
      ent.enabled = active;
      if (!active) continue;
      const s = this._seeds[i];
      const pulse = 0.5 + 0.5 * Math.sin(this._time * 3.2 * s.sp + s.ph);
      const x = roadX(s.z) + s.u + Math.sin(this._time * 0.9 + s.ph) * 0.8;
      const y = s.y + Math.sin(this._time * 1.3 + s.ph) * 0.3;
      ent.setPosition(x, y, s.z);
      const sc = 0.6 + pulse * 0.8 * this.intensity;
      ent.setLocalScale(sc, sc, sc);
    }
  }
}
