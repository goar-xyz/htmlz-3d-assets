import { Script } from 'playcanvas';

export class OceanDriveBirdsFlocking extends Script {
  static scriptName = 'oceanDriveBirdsFlocking';

  /** @attribute */
  centerX = 48;
  /** @attribute */
  centerZ = 0;
  /** @attribute */
  orbitRadius = 28;
  /** @attribute */
  baseAltitude = 14;
  /** @attribute */
  cruiseSpeed = 7.5;

  initialize() {
    this.birds = [];
    this.time = 0;
  }

  registerBird(entity, seed = 1) {
    const phase = (seed * 1.6180339) % (Math.PI * 2);
    this.birds.push({
      entity,
      phase,
      radius: this.orbitRadius * (0.7 + ((seed * 37) % 10) * 0.06),
      alt: this.baseAltitude + ((seed * 19) % 8),
      speed: this.cruiseSpeed * (0.85 + ((seed * 13) % 5) * 0.08),
    });
  }

  update(dt) {
    this.time += dt;
    for (const b of this.birds) {
      const ang = b.phase + (this.time * b.speed) / b.radius;
      const x = this.centerX + Math.cos(ang) * b.radius;
      const z = this.centerZ + Math.sin(ang) * b.radius;
      const y = b.alt + Math.sin(ang * 2.0 + b.phase) * 1.4;
      const yawDeg = (-ang * 180) / Math.PI;
      const bankDeg = 14 + Math.sin(ang * 2.0) * 6;
      b.entity.setPosition(x, y, z);
      b.entity.setEulerAngles(0, yawDeg, bankDeg);
    }
  }
}
