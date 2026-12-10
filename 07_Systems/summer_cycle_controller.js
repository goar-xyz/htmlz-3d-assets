import { Script, Vec3 } from 'playcanvas';
import { roadX, roadDX, roadYaw, RAIL } from './summer_cycle_road.js';
import { clamp } from './summer_cycle_rng.js';

export const SPRINT_MAX = 13.5;

export class SummerCycleController extends Script {
  static scriptName = 'summerCycleController';

  /** @attribute */
  wheelRadius = 0.34;
  /** @attribute */
  wheelbase = 1.05;
  /** @attribute */
  cruiseMax = 9.5;
  /** @attribute */
  sprintMax = SPRINT_MAX;

  initialize() {
    this.z = 0;
    this.u = 0.9;
    this.x = roadX(0) + this.u;
    this.yaw = roadYaw(0);
    this.speed = 0;
    this.steer = 0;
    this.lean = 0;
    this.crank = 0;
    this.wheel = 0;
    this.pedaling = 0;
    this.sprintBlend = 0;
    this.time = 0;
    this.pos = new Vec3(this.x, 0, this.z);
  }

  step(dt, input, locked = false) {
    this.time += dt;
    const throttle = locked ? 0 : (input?.throttle || 0);
    const brake = locked ? 1 : (input?.brake || 0);
    const steerIn = locked ? 0 : (input?.steer || 0);
    const sprinting = !locked && Boolean(input?.sprint) && throttle > 0;

    this.sprintBlend += ((sprinting ? 1 : 0) - this.sprintBlend) * Math.min(1, dt * 5);
    const maxV = this.cruiseMax + (this.sprintMax - this.cruiseMax) * this.sprintBlend;

    if (throttle > 0) {
      const accel = sprinting ? 5.8 : 4.0;
      this.speed += accel * throttle * dt;
    } else if (brake > 0) {
      this.speed -= 9.5 * brake * dt;
    } else {
      this.speed -= (0.45 + 0.018 * this.speed * this.speed) * dt;
    }
    this.speed = clamp(this.speed, 0, maxV);

    const maxSteer = clamp(0.45 - this.speed * 0.022, 0.14, 0.45);
    const targetSteer = steerIn * maxSteer;
    this.steer += (targetSteer - this.steer) * Math.min(1, dt * 8);

    if (this.speed > 0.05) {
      this.yaw += (this.speed / this.wheelbase) * Math.tan(this.steer) * dt;
    }

    const vx = -Math.sin(this.yaw) * this.speed;
    const vz = -Math.cos(this.yaw) * this.speed;
    this.x += vx * dt;
    this.z += vz * dt;

    const rx = roadX(this.z);
    this.u = this.x - rx;
    if (Math.abs(this.u) > RAIL) {
      this.u = Math.sign(this.u) * RAIL;
      this.x = rx + this.u;
      const ry = roadYaw(this.z);
      this.yaw += (ry - this.yaw) * Math.min(1, dt * 6);
    }

    const targetLean = clamp((this.speed * this.steer) * 0.16, -0.35, 0.35);
    this.lean += (targetLean - this.lean) * Math.min(1, dt * 9);

    this.wheel += (this.speed / this.wheelRadius) * dt;
    this.pedaling += ((throttle > 0 && this.speed > 0.2 ? 1 : 0) - this.pedaling) * Math.min(1, dt * 8);
    if (this.pedaling > 0.02) {
      this.crank += (this.speed / 0.52) * this.pedaling * dt;
    }

    this.pos.set(this.x, 0, this.z);
    this.entity.setPosition(this.pos);
    this.entity.setEulerAngles(0, (this.yaw * 180) / Math.PI, (this.lean * 180) / Math.PI);
  }
}
