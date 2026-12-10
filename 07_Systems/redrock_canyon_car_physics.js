import { Script, Vec3, Quat, math } from 'playcanvas';

const G = 9.81;
const MASS = 1180;
const IZZ = 1500;
const WB = 2.62;
const A = WB * 0.46;
const B = WB * 0.54;
const TYRE_B = 7.4;
const TYRE_C = 1.5;
const MU_BASE = 1.28;
const GEARS = [3.35, 2.15, 1.52, 1.15, 0.92, 0.78];
const FINAL = 3.9;
const MAX_RPM = 7400;
const IDLE_RPM = 1050;
const DRIVE_TORQUE = 305;
const REVERSE_MAX = 7.0;
const BOOST_N = 5400;
const BOOST_SEC = 1.2;

const tyreForce = (slip, load, mu) =>
  mu * load * Math.sin(TYRE_C * Math.atan(TYRE_B * slip));

/**
 * Two-axle bicycle rally car physics model with saturating tyre curve,
 * 6-speed gearbox, airborne attitude, and boost pads for PlayCanvas v2+.
 */
export class RedrockCanyonCarPhysics extends Script {
  static scriptName = 'redrockCanyonCarPhysics';

  /** @attribute */
  trackEntityName = 'TrackSpline';

  /** @attribute */
  bodyNodeName = 'Body';

  /** @attribute */
  steerRate = 5.2;

  /** @attribute */
  maxSteerRad = 0.48;

  s = 18;
  lateral = 0;
  heading = 0;
  vx = 0;
  vz = 0;
  vy = 0;
  yawRate = 0;
  steerAngle = 0;
  speed = 0;
  rpm = IDLE_RPM;
  gear = 1;
  airborne = false;
  airTime = 0;
  boostTimer = 0;
  surface = 'dirt';
  slipIntensity = 0;

  _track = null;
  _bodyNode = null;
  _wheels = [];
  _steerWheels = [];
  _wheelSpin = 0;
  _pos = new Vec3();
  _rot = new Quat();

  initialize() {
    const trackEnt = this.app.root.findByName(this.trackEntityName);
    this._track = trackEnt?.script?.redrockCanyonTrackSpline || null;
    this._bodyNode = this.entity.findByName(this.bodyNodeName) || null;

    for (const label of ['FL', 'FR', 'RL', 'RR']) {
      const hub = this.entity.findByName(`WheelHub_${label}`);
      const spin = this.entity.findByName(`WheelSpin_${label}`);
      if (hub) {
        this._wheels.push({ hub, spin, front: label.startsWith('F') });
        if (label.startsWith('F')) this._steerWheels.push(hub);
      }
    }
    this.resetCar(18, 0);
  }

  resetCar(s = 18, lateral = 0) {
    this.s = s;
    this.lateral = lateral;
    this.vx = 0;
    this.vz = 0;
    this.vy = 0;
    this.yawRate = 0;
    this.steerAngle = 0;
    this.speed = 0;
    this.rpm = IDLE_RPM;
    this.airborne = false;
    this.airTime = 0;
    this.boostTimer = 0;

    if (this._track) {
      const sp = this._track.sampleAt(s);
      if (sp) {
        this.heading = Math.atan2(sp.tangent.x, -sp.tangent.z);
        this._pos.copy(sp.pos).addScaled(sp.right, lateral);
        this.entity.setPosition(this._pos);
        this._rot.setFromEulerAngles(0, -this.heading * math.RAD_TO_DEG, 0);
        this.entity.setRotation(this._rot);
      }
    }
  }

  triggerBoost() {
    this.boostTimer = BOOST_SEC;
  }

  stepPhysics(dt, controls = {}) {
    const steerCmd = math.clamp(controls.steer || 0, -1, 1);
    const throttle = math.clamp(controls.throttle || 0, 0, 1);
    const brake = math.clamp(controls.brake || 0, 0, 1);
    const handbrake = math.clamp(controls.handbrake || 0, 0, 1);

    const targetSteer = steerCmd * this.maxSteerRad * (1 - math.clamp(this.speed / 65, 0, 0.55));
    this.steerAngle = math.lerp(this.steerAngle, targetSteer, 1 - Math.exp(-this.steerRate * dt));

    const vForward = Math.max(0.5, Math.abs(this.vz));
    const slipF = Math.atan2(this.vx + this.yawRate * A, vForward) - this.steerAngle;
    const slipR = Math.atan2(this.vx - this.yawRate * B, vForward);

    const loadF = (MASS * G * B) / WB;
    const loadR = (MASS * G * A) / WB;
    const mu = this.airborne ? 0 : MU_BASE;

    const latF = -tyreForce(slipF, loadF, mu);
    const latR = -tyreForce(slipR, loadR, mu * (handbrake > 0.5 ? 0.35 : 1.0));

    // Engine & Gearbox
    const wheelR = 0.50;
    const ratio = GEARS[this.gear - 1] * FINAL;
    const targetRpm = Math.max(IDLE_RPM, (Math.abs(this.vz) / wheelR) * ratio * (60 / (2 * Math.PI)));
    this.rpm = math.lerp(this.rpm, Math.min(MAX_RPM, targetRpm + throttle * 900), 1 - Math.exp(-10 * dt));
    if (this.rpm > 6700 && this.gear < GEARS.length) this.gear++;
    else if (this.rpm < 2400 && this.gear > 1) this.gear--;

    let driveF = throttle * DRIVE_TORQUE * ratio * 0.85;
    if (this.boostTimer > 0) {
      this.boostTimer = Math.max(0, this.boostTimer - dt);
      driveF += BOOST_N;
    }
    const brakeF = brake * (this.vz > 0.5 ? -9500 : -2800);
    const dragF = -0.42 * this.vz * Math.abs(this.vz) - 180 * Math.sign(this.vz);
    const slopeF = MASS * G * 0.09; // 9% canyon descent

    const longF = (this.airborne ? 0 : driveF + brakeF) + dragF + slopeF;
    const ax = (latF + latR) / MASS;
    const az = longF / MASS;
    const yawAcc = (latF * A - latR * B) / IZZ;

    this.vx += ax * dt;
    this.vz = Math.max(-REVERSE_MAX, this.vz + az * dt);
    this.yawRate += yawAcc * dt;
    this.yawRate *= Math.exp(-2.8 * dt);
    this.vx *= Math.exp(-(this.airborne ? 0.4 : 3.2) * dt);

    this.heading += this.yawRate * dt;
    this.speed = Math.hypot(this.vx, this.vz);
    this.slipIntensity = math.clamp(Math.abs(slipR) * 1.4, 0, 1);

    const sinH = Math.sin(this.heading);
    const cosH = Math.cos(this.heading);
    const worldVx = sinH * this.vz + cosH * this.vx;
    const worldVz = -cosH * this.vz + sinH * this.vx;

    this._pos.copy(this.entity.getPosition());
    this._pos.x += worldVx * dt;
    this._pos.z += worldVz * dt;

    if (this._track) {
      this.s += this.vz * dt;
      const groundY = this._track.surfaceHeight(this.s, this.lateral);
      if (this._pos.y > groundY + 0.08 || this.vy > 1.2) {
        this.airborne = true;
        this.airTime += dt;
        this.vy -= G * dt;
        this._pos.y += this.vy * dt;
        if (this._pos.y <= groundY) {
          this._pos.y = groundY;
          this.vy = 0;
          this.airborne = false;
          this.airTime = 0;
        }
      } else {
        this._pos.y = groundY;
        this.vy = 0;
        this.airborne = false;
        this.airTime = 0;
      }
    }

    this.entity.setPosition(this._pos);
    this._rot.setFromEulerAngles(0, -this.heading * math.RAD_TO_DEG, 0);
    this.entity.setRotation(this._rot);

    // Animate wheels & body roll
    this._wheelSpin += (this.vz / wheelR) * dt;
    for (const w of this._wheels) {
      if (w.front) w.hub.setLocalEulerAngles(0, -this.steerAngle * math.RAD_TO_DEG, 0);
      if (w.spin) w.spin.setLocalEulerAngles(-this._wheelSpin * math.RAD_TO_DEG, 0, 0);
    }
    if (this._bodyNode) {
      const roll = math.clamp(-ax * 0.65, -7, 7);
      const pitch = math.clamp(az * 0.35, -5, 5);
      this._bodyNode.setLocalEulerAngles(pitch, 0, roll);
    }
  }

  update(dt) {
    const input = this.app.root.findByName('GameManager')?.script?.redrockCanyonInputSystem;
    if (input) {
      this.stepPhysics(Math.min(dt, 0.05), {
        steer: input.steer,
        throttle: input.throttle,
        brake: input.brake,
        handbrake: input.handbrake,
      });
    }
  }
}
