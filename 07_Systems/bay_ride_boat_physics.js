import { Script, Vec3, Quat, math } from 'playcanvas';

/**
 * Hydrodynamic skiff physics controller for Bay Ride.
 * Drives buoyancy, wave pitch/roll, throttle/reverse, rudder/tiller steering, and propeller spin.
 */
export class BayRideBoatPhysics extends Script {
  static scriptName = 'bayRideBoatPhysics';

  /** @attribute */
  maxForwardSpeed = 11.5;

  /** @attribute */
  maxReverseSpeed = 3.2;

  /** @attribute */
  acceleration = 6.5;

  /** @attribute */
  drag = 1.65;

  /** @attribute */
  turnRate = 1.45;

  /** @attribute */
  waterlineOffset = 0.08;

  /** @attribute */
  motorNodeName = 'OutboardMotor';

  /** @attribute */
  propNodeName = 'Propeller';

  /** @attribute */
  waveEntityName = 'Water';

  throttle = 0;
  steer = 0;
  speed = 0;
  yaw = 0;
  isOccupied = false;

  _pos = new Vec3();
  _waveNormal = new Vec3();
  _targetRot = new Quat();
  _yawQuat = new Quat();
  _tiltQuat = new Quat();
  _up = new Vec3(0, 1, 0);
  _pitchRoll = { pitch: 0, roll: 0 };
  _propAngle = 0;
  _motorEntity = null;
  _propEntity = null;
  _wavesScript = null;

  initialize() {
    this._pos.copy(this.entity.getPosition());
    const euler = this.entity.getEulerAngles();
    this.yaw = euler.y * math.DEG_TO_RAD;
    this._motorEntity = this.entity.findByName(this.motorNodeName);
    this._propEntity = this.entity.findByName(this.propNodeName);
    const waveEntity = this.app.root.findByName(this.waveEntityName);
    if (waveEntity?.script?.bayRideWaterWaves) {
      this._wavesScript = waveEntity.script.bayRideWaterWaves;
    }
  }

  update(dt) {
    const clampedDt = Math.min(dt, 0.05);

    if (this.isOccupied) {
      const targetAccel = this.throttle >= 0
        ? this.throttle * this.acceleration
        : this.throttle * this.acceleration * 0.55;
      this.speed += targetAccel * clampedDt;
    }

    // Hydrodynamic drag
    this.speed *= Math.exp(-this.drag * clampedDt);
    this.speed = math.clamp(this.speed, -this.maxReverseSpeed, this.maxForwardSpeed);

    // Steering effectiveness scales with water flow past rudder/skeg
    const flowFactor = math.clamp(Math.abs(this.speed) / 2.2, 0.18, 1.0);
    const reverseSign = this.speed < -0.15 ? -1 : 1;
    if (this.isOccupied) {
      this.yaw -= this.steer * this.turnRate * flowFactor * reverseSign * clampedDt;
    }

    // Advance horizontal position (-Z is forward in skiff local frame)
    const fx = -Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);
    this._pos.x += fx * this.speed * clampedDt;
    this._pos.z += fz * this.speed * clampedDt;

    // Sample wave surface for buoyancy and pitch/roll
    let seaY = -3.0;
    if (this._wavesScript) {
      seaY = this._wavesScript.sampleHeight(this._pos.x, this._pos.z);
      this._wavesScript.sampleNormal(this._pos.x, this._pos.z, undefined, this._waveNormal);
    } else {
      this._waveNormal.set(0, 1, 0);
    }

    const targetY = seaY - this.waterlineOffset;
    this._pos.y = math.lerp(this._pos.y, targetY, 1 - Math.exp(-8.5 * clampedDt));
    this.entity.setPosition(this._pos);

    // Dynamic planing pitch & turning bank
    const planingPitch = math.clamp(this.speed / this.maxForwardSpeed, 0, 1) * 0.06;
    const bankRoll = -this.steer * Math.min(1, Math.abs(this.speed) / 6.0) * 0.14;
    this._pitchRoll.pitch = math.lerp(this._pitchRoll.pitch, planingPitch, 1 - Math.exp(-6 * clampedDt));
    this._pitchRoll.roll = math.lerp(this._pitchRoll.roll, bankRoll, 1 - Math.exp(-6 * clampedDt));

    this._tiltQuat.setFromAxisAngle(
      this._up.clone().cross(this._waveNormal).normalize(),
      Math.acos(math.clamp(this._up.dot(this._waveNormal), -1, 1)) * 0.55
    );
    this._yawQuat.setFromEulerAngles(
      this._pitchRoll.pitch * math.RAD_TO_DEG,
      this.yaw * math.RAD_TO_DEG,
      this._pitchRoll.roll * math.RAD_TO_DEG
    );
    this._targetRot.mul2(this._tiltQuat, this._yawQuat);
    this.entity.setRotation(this._targetRot);

    // Animate outboard tiller & propeller
    if (this._motorEntity) {
      const tillerDeg = this.steer * 28;
      this._motorEntity.setLocalEulerAngles(0, tillerDeg, 0);
    }
    if (this._propEntity) {
      const rpm = this.isOccupied ? 4.0 + Math.abs(this.speed) * 3.8 + Math.abs(this.throttle) * 8.0 : 0.4;
      this._propAngle = (this._propAngle + rpm * clampedDt * 360) % 360;
      this._propEntity.setLocalEulerAngles(0, 0, this._propAngle);
    }
  }
}
