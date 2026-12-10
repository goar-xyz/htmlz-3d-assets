import { Script, Vec3 } from 'playcanvas';
import { mulberry32, range } from './balloon_ride_rng.js';

export class BalloonRideLifeSystem extends Script {
  static scriptName = 'balloonRideLifeSystem';

  groundHeightFn = null;
  sheepEntities = [];
  cowEntities = [];
  birdEntities = [];
  vehicleEntities = [];

  initialize() {
    this.time = 0;
    this.rng = mulberry32(42);
    this.animals = [];
    this.birds = [];
    this._pos = new Vec3();

    for (const e of this.sheepEntities) {
      const p = e.getPosition();
      this.animals.push({ entity: e, hx: p.x, hz: p.z, r: range(this.rng, 3, 9), speed: range(this.rng, 0.12, 0.25), phase: this.rng() * 6.28 });
    }
    for (const e of this.cowEntities) {
      const p = e.getPosition();
      this.animals.push({ entity: e, hx: p.x, hz: p.z, r: range(this.rng, 4, 11), speed: range(this.rng, 0.08, 0.18), phase: this.rng() * 6.28 });
    }
    for (let i = 0; i < this.birdEntities.length; i++) {
      this.birds.push({
        entity: this.birdEntities[i],
        cx: range(this.rng, -240, 240),
        cz: range(this.rng, -240, 240),
        alt: range(this.rng, 45, 110),
        rad: range(this.rng, 35, 95),
        speed: range(this.rng, 0.25, 0.45),
        phase: (i / Math.max(1, this.birdEntities.length)) * Math.PI * 2,
      });
    }
  }

  update(dt) {
    this.time += dt;
    const gFn = this.groundHeightFn || (() => 0);

    for (const a of this.animals) {
      const ang = this.time * a.speed + a.phase;
      const x = a.hx + Math.cos(ang) * a.r;
      const z = a.hz + Math.sin(ang * 0.7) * a.r;
      const y = gFn(x, z);
      a.entity.setPosition(x, y, z);
      a.entity.setEulerAngles(0, (-ang * 180) / Math.PI, 0);
    }

    for (const b of this.birds) {
      const ang = this.time * b.speed + b.phase;
      const x = b.cx + Math.cos(ang) * b.rad;
      const z = b.cz + Math.sin(ang) * b.rad;
      const y = b.alt + Math.sin(this.time * 1.4 + b.phase) * 3.5;
      b.entity.setPosition(x, y, z);
      b.entity.setEulerAngles(0, ((-ang + Math.PI / 2) * 180) / Math.PI, Math.sin(ang) * 12);
    }
  }
}
