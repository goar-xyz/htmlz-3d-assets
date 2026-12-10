import { Script, Vec3, Quat, math } from 'playcanvas';

/**
 * Aerodynamic and hydrodynamic floatplane flight physics for PlayCanvas.
 * Handles lift, drag, thrust, banking turns, water buoyancy/planing, and
 * optional child control-surface / propeller animation.
 */
export class FjordFlightPhysics extends Script {
  static scriptName = 'fjordFlightPhysics';

  cruiseSpeed = 47;
  minSpeed = 22;
  maxSpeed = 92;
  waterLevel = 0;
  floatDraft = 2.4;
  rollRate = 1.6;
  pitchRate = 1.1;
  yawRate = 0.7;

  initialize() {
    this.velocity = new Vec3(0, 0, this.cruiseSpeed);
    this.speed = this.cruiseSpeed;
    this.throttle = 0.58;
    this.pitch = 0.02;
    this.roll = 0;
    this.yaw = 0;
    this.waterContact = 0;
    this.propAngle = 0;

    this._input = { pitch: 0, roll: 0, yaw: 0, throttleDelta: 0 };
    this._tmpQuat = new Quat();
    this._fwd = new Vec3();
  }

  setControls({ pitch = 0, roll = 0, yaw = 0, throttleDelta = 0 } = {}) {
    this._input.pitch = math.clamp(pitch, -1, 1);
    this._input.roll = math.clamp(roll, -1, 1);
    this._input.yaw = math.clamp(yaw, -1, 1);
    this._input.throttleDelta = math.clamp(throttleDelta, -1, 1);
  }

  update(dt) {
    const safeDt = Math.min(dt, 0.05);
    this.throttle = math.clamp(this.throttle + this._input.throttleDelta * safeDt * 0.45, 0, 1);

    const targetSpeed = math.lerp(this.minSpeed, this.maxSpeed, this.throttle);
    this.speed += (targetSpeed - this.speed) * (1 - Math.exp(-safeDt * 0.9));

    // Attitude integration with gentle self-leveling
    this.roll += (this._input.roll * this.rollRate - this.roll * 0.9) * safeDt;
    this.roll = math.clamp(this.roll, -0.75, 0.75);

    this.pitch += (this._input.pitch * this.pitchRate - this.pitch * 0.6) * safeDt;
    this.pitch = math.clamp(this.pitch, -0.45, 0.55);

    const bankTurn = -Math.sin(this.roll) * (9.81 / Math.max(this.speed, 18)) * 0.85;
    this.yaw += (this._input.yaw * this.yawRate + bankTurn) * safeDt;

    this._tmpQuat.setFromEulerAngles(
      -this.pitch * math.RAD_TO_DEG,
      this.yaw * math.RAD_TO_DEG,
      this.roll * math.RAD_TO_DEG
    );
    this.entity.setLocalRotation(this._tmpQuat);

    this._fwd.copy(this.entity.forward).scale(-1); // +Z nose convention
    this.velocity.copy(this._fwd).scale(this.speed);

    const pos = this.entity.getLocalPosition();
    pos.addScaled(this.velocity, safeDt);

    // Hydrodynamic float buoyancy when near waterLevel
    const keelY = pos.y - this.floatDraft;
    if (keelY < this.waterLevel) {
      const submerge = this.waterLevel - keelY;
      this.waterContact = math.clamp(submerge / 0.6, 0, 1);
      pos.y += submerge * Math.min(1, safeDt * 8.0);
      this.speed *= 1 - this.waterContact * 0.18 * safeDt;
      if (this.pitch < 0) this.pitch *= 0.85;
    } else {
      this.waterContact = 0;
    }

    this.entity.setLocalPosition(pos);

    // Animate articulated sub-parts if present
    this.propAngle = (this.propAngle + (18 + this.throttle * 48) * safeDt) % (Math.PI * 2);
    const propNode = this.entity.findByName('PropellerGroup');
    if (propNode) propNode.setLocalEulerAngles(0, 0, this.propAngle * math.RAD_TO_DEG);

    const aileronL = this.entity.findByName('AileronLeft');
    const aileronR = this.entity.findByName('AileronRight');
    const elevator = this.entity.findByName('Elevator');
    const rudder = this.entity.findByName('Rudder');
    if (aileronL) aileronL.setLocalEulerAngles(this._input.roll * 18, 0, 0);
    if (aileronR) aileronR.setLocalEulerAngles(-this._input.roll * 18, 0, 0);
    if (elevator) elevator.setLocalEulerAngles(this._input.pitch * 16, 0, 0);
    if (rudder) rudder.setLocalEulerAngles(0, this._input.yaw * 20, 0);
  }
}
