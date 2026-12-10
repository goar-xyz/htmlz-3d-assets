import { Script, Vec3 } from 'playcanvas';
import { mulberry32, range } from './summer_cycle_rng.js';
import { roadX } from './summer_cycle_road.js';

export class SummerCycleBirds extends Script {
  static scriptName = 'summerCycleBirds';

  /** @attribute */
  flockCount = 24;
  /** @attribute */
  activity = 1.0;

  initialize() {
    this._rng = mulberry32(4242);
    this._time = 0;
    this._birds = [];
    for (let i = 0; i < this.flockCount; i++) {
      this._birds.push({
        pos: new Vec3(range(this._rng, -40, 40), range(this._rng, 18, 48), range(this._rng, -120, 40)),
        speed: range(this._rng, 7.5, 12.5),
        phase: this._rng() * Math.PI * 2,
        angle: this._rng() * Math.PI * 2,
        radius: range(this._rng, 18, 45),
      });
    }
  }

  update(dt) {
    this._time += dt;
    const children = this.entity.children;
    for (let i = 0; i < this._birds.length && i < children.length; i++) {
      const b = this._birds[i];
      const ent = children[i];
      ent.enabled = i < Math.round(this._birds.length * this.activity);
      if (!ent.enabled) continue;

      b.angle += (b.speed / b.radius) * dt;
      const cx = roadX(b.pos.z) + Math.cos(b.angle) * b.radius;
      const cz = b.pos.z + Math.sin(b.angle) * b.radius * 0.4;
      ent.setPosition(cx, b.pos.y + Math.sin(this._time * 1.4 + b.phase) * 0.6, cz);
      ent.setEulerAngles(0, (-b.angle * 180) / Math.PI, 0);

      const flap = Math.sin(this._time * 11 + b.phase) * 32;
      const wingL = ent.findByName('Wing_L');
      const wingR = ent.findByName('Wing_R');
      if (wingL) wingL.setLocalEulerAngles(0, 0, flap);
      if (wingR) wingR.setLocalEulerAngles(0, 0, -flap);
    }
  }
}
