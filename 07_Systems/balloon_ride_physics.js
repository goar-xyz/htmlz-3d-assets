import { Script, Vec2, Vec3 } from 'playcanvas';
import { windAt } from './balloon_ride_wind.js';

export const PHYS = {
  burnRate: 0.1,
  ventRate: 0.08,
  coolTau: 25,
  restHeat: -0.06,
  liftTau: 5,
  liftTauVent: 2,
  velTau: 3,
  liftGain: 6,
  softUp: 4.2,
  softDown: 3.6,
  maxUp: 5,
  maxDown: 4,
  ceiling: [800, 1150],
  hardCeiling: 1200,
  driftTau: 4,
  cushion: 10,
  touch: 0.3,
  swayPeriod: 7,
  swayDamp: 0.35,
  swayMax: 1.5 * (Math.PI / 180),
  start: [-520, 120, 140],
};

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export class BalloonRidePhysics extends Script {
  static scriptName = 'balloonRidePhysics';

  groundHeightFn = null;

  initialize() {
    this.pos = new Vec3(...PHYS.start);
    this.vel = new Vec3();
    this.heat = 0;
    this.lift = 0;
    this.burner = false;
    this.vent = false;
    this.yaw = 0;
    this.grounded = false;
    this.sway = new Vec2();
    this.swayV = new Vec2();
    this.wasBurning = false;
    this._wind = new Vec2();
    this._lastWind = new Vec2();
    this.time = 0;

    this.entity.setPosition(this.pos);
    this.app.on('balloon_ride:controls', (c) => {
      if (!c) return;
      this.burner = Boolean(c.burner);
      this.vent = Boolean(c.vent);
    });
  }

  floor(x, z) {
    const g = this.groundHeightFn ? this.groundHeightFn(x, z) : 0;
    return Math.max(g, 0);
  }

  get agl() {
    return this.pos.y - this.floor(this.pos.x, this.pos.z);
  }

  update(dt) {
    if (dt <= 0) return;
    this.time += dt;
    const alt = this.pos.y;
    const ceilK = 1 - smooth(PHYS.ceiling[0], PHYS.ceiling[1], alt);

    if (this.burner) this.heat += PHYS.burnRate * ceilK * dt;
    if (this.vent) this.heat -= PHYS.ventRate * dt;
    this.heat += (PHYS.restHeat - this.heat) * (1 - Math.exp(-dt / PHYS.coolTau));
    this.heat = clamp(this.heat, -0.8, 1.2);

    const tauL = this.vent ? PHYS.liftTauVent : PHYS.liftTau;
    this.lift += (this.heat - this.lift) * (1 - Math.exp(-dt / tauL));

    let targetVy = this.lift * PHYS.liftGain;
    if (targetVy > 0) targetVy = Math.tanh(targetVy / PHYS.softUp) * PHYS.maxUp;
    else targetVy = Math.tanh(targetVy / PHYS.softDown) * PHYS.maxDown;

    const fl = this.floor(this.pos.x, this.pos.z);
    const hAgl = this.pos.y - fl;
    if (hAgl < PHYS.cushion && targetVy < 0) {
      const ck = clamp(hAgl / PHYS.cushion, 0, 1);
      targetVy = Math.max(targetVy, -PHYS.touch - (PHYS.maxDown - PHYS.touch) * ck);
    }

    this.vel.y += (targetVy - this.vel.y) * (1 - Math.exp(-dt / PHYS.velTau));
    windAt(this.pos.x, this.pos.y, this.pos.z, this.time, this._wind);
    const dk = 1 - Math.exp(-dt / PHYS.driftTau);
    this.vel.x += (this._wind.x - this.vel.x) * dk;
    this.vel.z += (this._wind.y - this.vel.z) * dk;

    this.pos.x += this.vel.x * dt;
    this.pos.y = clamp(this.pos.y + this.vel.y * dt, fl, PHYS.hardCeiling);
    this.pos.z += this.vel.z * dt;

    this.grounded = this.pos.y <= fl + 0.05 && this.vel.y <= 0.05;
    if (this.grounded) {
      this.vel.y = Math.max(0, this.vel.y);
      this.vel.x *= 0.85;
      this.vel.z *= 0.85;
    }

    const w0 = (Math.PI * 2) / PHYS.swayPeriod;
    const ax = (this._wind.x - this._lastWind.x) / Math.max(dt, 0.001);
    const az = (this._wind.y - this._lastWind.y) / Math.max(dt, 0.001);
    this._lastWind.copy(this._wind);

    this.swayV.x += (-w0 * w0 * this.sway.x - PHYS.swayDamp * this.swayV.x + az * 0.02) * dt;
    this.swayV.y += (-w0 * w0 * this.sway.y - PHYS.swayDamp * this.swayV.y - ax * 0.02) * dt;
    this.sway.x = clamp(this.sway.x + this.swayV.x * dt, -PHYS.swayMax, PHYS.swayMax);
    this.sway.y = clamp(this.sway.y + this.swayV.y * dt, -PHYS.swayMax, PHYS.swayMax);

    this.yaw += 0.015 * dt;
    this.entity.setPosition(this.pos);
    this.entity.setEulerAngles(
      this.sway.x * (180 / Math.PI),
      this.yaw * (180 / Math.PI),
      this.sway.y * (180 / Math.PI)
    );

    this.app.fire('balloon_ride:flight_state', {
      pos: this.pos,
      vel: this.vel,
      agl: this.agl,
      heat: this.heat,
      burner: this.burner,
      vent: this.vent,
      grounded: this.grounded,
    });
  }
}
