import { Script, math } from 'playcanvas';

/**
 * Daytime seabird flock controller (wheeling gulls and soaring frigatebirds; roosts at night).
 */
export class TropicalIslandBirds extends Script {
  static scriptName = 'tropicalIslandBirds';

  _birds = [];
  _time = 0;

  initialize() {
    this.timeOfDayEntity = null;
  }

  registerBird(entity, cx, cz, height, radius, speed = 8.5, phase = 0) {
    this._birds.push({
      entity,
      cx,
      cz,
      height,
      radius,
      omega: speed / Math.max(1, radius),
      phase,
    });
  }

  update(dt) {
    this._time += dt;
    const tod = this.timeOfDayEntity?.script?.tropicalIslandTimeOfDay;
    const night = tod ? tod.nightFactor : 0;
    const active = night < 0.75;

    for (const b of this._birds) {
      b.entity.enabled = active;
      if (!active) continue;
      const a = b.phase + this._time * b.omega;
      const driftX = Math.sin(this._time * 0.13 + b.phase) * 8;
      const driftZ = Math.cos(this._time * 0.11 + b.phase) * 8;
      const x = b.cx + driftX + Math.cos(a) * b.radius;
      const z = b.cz + driftZ + Math.sin(a) * b.radius;
      const y = b.height + Math.sin(this._time * 0.6 + b.phase) * 2.2;
      const yaw = (-a * math.RAD_TO_DEG) % 360;
      const bank = 16;
      b.entity.setPosition(x, y, z);
      b.entity.setEulerAngles(0, yaw, bank);
    }
  }
}
