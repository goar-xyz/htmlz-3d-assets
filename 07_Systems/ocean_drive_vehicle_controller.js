import { Script, KEY_W, KEY_S, KEY_A, KEY_D, KEY_UP, KEY_DOWN, KEY_LEFT, KEY_RIGHT, KEY_H } from 'playcanvas';

export class OceanDriveVehicleController extends Script {
  static scriptName = 'oceanDriveVehicleController';

  /** @attribute */
  active = true;

  initialize() {
    this.headlightsOn = true;
    this.sim = this.entity.script?.oceanDriveVehicleSim || null;
    this.wheels = {
      fl: this.entity.findByName('wheel_FL') || this.entity.findByName('WheelFL'),
      fr: this.entity.findByName('wheel_FR') || this.entity.findByName('WheelFR'),
      rl: this.entity.findByName('wheel_RL') || this.entity.findByName('WheelRL'),
      rr: this.entity.findByName('wheel_RR') || this.entity.findByName('WheelRR'),
    };
    this.steeringWheel = this.entity.findByName('steering_wheel') || this.entity.findByName('Handlebars');
    this.needle = this.entity.findByName('speedo_needle');
    this.externalInput = null;
  }

  setExternalInput(input) {
    this.externalInput = input;
  }

  update(dt) {
    if (!this.active) return;
    if (!this.sim) this.sim = this.entity.script?.oceanDriveVehicleSim;
    if (!this.sim) return;

    const kb = this.app.keyboard;
    let throttle = 0;
    let brake = 0;
    let steer = 0;

    if (kb) {
      if (kb.isPressed(KEY_W) || kb.isPressed(KEY_UP)) throttle = 1;
      if (kb.isPressed(KEY_S) || kb.isPressed(KEY_DOWN)) brake = 1;
      if (kb.isPressed(KEY_A) || kb.isPressed(KEY_LEFT)) steer += 1;
      if (kb.isPressed(KEY_D) || kb.isPressed(KEY_RIGHT)) steer -= 1;
      if (kb.wasPressed(KEY_H)) this.headlightsOn = !this.headlightsOn;
    }

    if (this.externalInput) {
      throttle = Math.max(throttle, this.externalInput.throttle || 0);
      brake = Math.max(brake, this.externalInput.brake || 0);
      if (Math.abs(this.externalInput.steer || 0) > 0.05) steer = this.externalInput.steer;
    }

    this.sim.step(dt, { throttle, brake, steer });

    // Animate articulated wheels & steering wheel
    const spinDeg = (this.sim.wheelSpin * 180) / Math.PI;
    const steerDeg = (this.sim.steer * 180) / Math.PI;
    if (this.wheels.fl) this.wheels.fl.setLocalEulerAngles(spinDeg, steerDeg, 0);
    if (this.wheels.fr) this.wheels.fr.setLocalEulerAngles(spinDeg, steerDeg, 0);
    if (this.wheels.rl) this.wheels.rl.setLocalEulerAngles(spinDeg, 0, 0);
    if (this.wheels.rr) this.wheels.rr.setLocalEulerAngles(spinDeg, 0, 0);
    if (this.steeringWheel) this.steeringWheel.setLocalEulerAngles(0, 0, -steerDeg * 2.4);
    if (this.needle) {
      const ratio = Math.min(1, Math.abs(this.sim.speed) / (this.sim.spec?.maxSpeed || 34));
      this.needle.setLocalEulerAngles(0, 0, -135 + ratio * 270);
    }
  }
}
