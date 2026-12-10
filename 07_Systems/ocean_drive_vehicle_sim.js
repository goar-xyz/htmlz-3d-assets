import { Script, Vec3 } from 'playcanvas';
import { OCEAN_DRIVE_VEHICLE_SPECS, OCEAN_DRIVE_SURFACES } from './ocean_drive_vehicle_specs.js';
import { groundHeight, OCEAN_DRIVE_LAYOUT } from './ocean_drive_world_layout.js';

export class OceanDriveVehicleSim extends Script {
  static scriptName = 'oceanDriveVehicleSim';

  /** @attribute */
  vehicleKind = 'convertible';

  initialize() {
    this.spec = OCEAN_DRIVE_VEHICLE_SPECS[this.vehicleKind] || OCEAN_DRIVE_VEHICLE_SPECS.convertible;
    this.speed = 0;
    this.steer = 0;
    this.yaw = 0;
    this.wheelSpin = 0;
    this.rpm = 850;
    this.gear = 1;
    this.surface = 'asphalt';
    this.pos = this.entity.getPosition().clone();
    this._euler = new Vec3();
  }

  step(dt, input) {
    const clampedDt = Math.min(dt, 0.05);
    const s = this.spec;
    const throttle = input?.throttle || 0;
    const brake = input?.brake || 0;
    const steerIn = input?.steer || 0;

    // Determine surface under vehicle
    const x = this.pos.x;
    if (x >= 84) this.surface = 'water';
    else if (x >= 12) this.surface = 'sand';
    else if (x >= -10 && x < 12) this.surface = 'grass';
    else if (x >= -24 && x < -14.5) this.surface = 'asphalt';
    else this.surface = 'concrete';

    const surf = OCEAN_DRIVE_SURFACES[this.surface];
    const offroadScale = Math.max(0.25, s.offroad * surf.grip + (1 - s.offroad) * surf.grip * 0.8);
    const maxV = s.maxSpeed * offroadScale;

    if (throttle > 0) {
      this.speed += s.accel * surf.grip * throttle * clampedDt;
    } else if (brake > 0) {
      if (this.speed > 0.4) {
        this.speed -= s.brake * brake * clampedDt;
      } else {
        this.speed -= s.accel * 0.55 * brake * clampedDt;
      }
    } else {
      const drag = (surf.drag + 0.008 * Math.abs(this.speed)) * Math.sign(this.speed);
      this.speed -= drag * 18 * clampedDt;
      if (Math.abs(this.speed) < 0.08) this.speed = 0;
    }

    this.speed = Math.max(-s.reverseMax, Math.min(maxV, this.speed));

    const speedFactor = Math.max(0.35, 1 - Math.abs(this.speed) / (s.maxSpeed * 1.4));
    const targetSteer = steerIn * s.steerMax * speedFactor;
    this.steer += (targetSteer - this.steer) * Math.min(1, clampedDt * 8);

    if (Math.abs(this.speed) > 0.05) {
      this.yaw += (this.speed / s.wheelbase) * Math.tan(this.steer) * clampedDt;
    }

    const vx = -Math.sin(this.yaw) * this.speed;
    const vz = -Math.cos(this.yaw) * this.speed;
    this.pos.x += vx * clampedDt;
    this.pos.z += vz * clampedDt;

    // Soft world bounds
    this.pos.x = Math.max(-29, Math.min(88, this.pos.x));
    this.pos.z = Math.max(-OCEAN_DRIVE_LAYOUT.worldZ * 0.45, Math.min(OCEAN_DRIVE_LAYOUT.worldZ * 0.45, this.pos.z));
    this.pos.y = groundHeight(this.pos.x, this.pos.z);

    this.wheelSpin += (this.speed / s.wheelRadius) * clampedDt;
    const normSpeed = Math.abs(this.speed) / s.maxSpeed;
    this.gear = this.speed < -0.2 ? -1 : Math.min(5, Math.max(1, Math.floor(normSpeed * 5) + 1));
    this.rpm = 850 + ((normSpeed * 5) % 1) * 4800 + Math.abs(throttle) * 900;

    this.entity.setPosition(this.pos);
    this.entity.setEulerAngles(0, (this.yaw * 180) / Math.PI, 0);
  }
}
