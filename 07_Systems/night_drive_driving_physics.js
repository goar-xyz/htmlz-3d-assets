import { Script, Vec3, Quat } from 'playcanvas';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, l, dt) => lerp(a, b, 1 - Math.exp(-l * dt));

export const NIGHT_DRIVE_CAR_PARAMS = {
  m: 1290,
  Iz: 1750,
  lf: 1.48,
  lr: 1.52,
  Cf: 132000,
  Cr: 146000,
  muF: 1.26,
  muR: 1.42,
  engine: 10600,
  power: 250000,
  brakeF: 16200,
  drag: 0.78,
  roll: 22,
  maxSteer: 0.58,
  hcg: 0.46,
  brakeBias: 0.68,
};

const GRAV = 9.81;
const RIDE = 0.045;
const SUSP_K = 165;
const SUSP_C = 19.5;
const TRAVEL = 0.34;
const WB = NIGHT_DRIVE_CAR_PARAMS.lf + NIGHT_DRIVE_CAR_PARAMS.lr;
const KUS = 0.0017;

export function steerCapAt(spd) {
  const v = Math.max(spd, 6);
  return Math.min(
    NIGHT_DRIVE_CAR_PARAMS.maxSteer,
    (1.45 * NIGHT_DRIVE_CAR_PARAMS.muF * GRAV * (WB + KUS * v * v)) / (v * v)
  );
}

export class NightDriveDrivingPhysics extends Script {
  static scriptName = 'nightDriveDrivingPhysics';

  groundHeight = 0;
  enableKeyboard = true;

  initialize() {
    this.car = {
      x: 0,
      z: 0,
      yaw: 0,
      vLong: 0,
      vLat: 0,
      omega: 0,
      y: this.groundHeight + RIDE - GRAV / SUSP_K,
      vy: 0,
      air: false,
      airT: 0,
      pitch: 0,
      roll: 0,
      ride: 0,
      wheelSpin: 0,
      steer: 0,
      steerVis: 0,
      boost: 1,
      boosting: false,
      boostAmt: 0,
      slip: 0,
      screech: 0,
      offroad: 0,
      dist: 0,
      rpm: 900,
      gear: 1,
      shiftT: 0,
      landImpact: 0,
      ax: 0,
    };

    this.input = { th: 0, br: 0, st: 0, hb: 0, bo: false };
    this._keys = new Set();
    this._wasBoosting = false;

    this._flPivot = this.entity.findByName('FrontLeftWheelPivot');
    this._frPivot = this.entity.findByName('FrontRightWheelPivot');
    this._rlPivot = this.entity.findByName('RearLeftWheelPivot');
    this._rrPivot = this.entity.findByName('RearRightWheelPivot');
    this._steerWheel = this.entity.findByName('SteeringWheelPivot');
    this._tachNeedle = this.entity.findByName('TachometerDialNeedlePivot');
    this._speedoNeedle = this.entity.findByName('SpeedometerDialNeedlePivot');

    this._onKeyDown = (e) => this._keys.add(e.code);
    this._onKeyUp = (e) => this._keys.delete(e.code);
    if (this.enableKeyboard && typeof window !== 'undefined') {
      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
    }
  }

  _readKeyboard(dt) {
    if (!this.enableKeyboard) return;
    const k = this._keys;
    const thT = k.has('KeyW') || k.has('ArrowUp') ? 1 : 0;
    const brT = k.has('KeyS') || k.has('ArrowDown') ? 1 : 0;
    const stT = (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0) + (k.has('KeyD') || k.has('ArrowRight') ? -1 : 0);
    const hbT = k.has('Space') ? 1 : 0;
    const boT = k.has('ShiftLeft') || k.has('ShiftRight');

    this.input.th = damp(this.input.th, thT, 12, dt);
    this.input.br = damp(this.input.br, brT, 12, dt);
    this.input.st = damp(this.input.st, stT, 10, dt);
    this.input.hb = damp(this.input.hb, hbT, 14, dt);
    this.input.bo = boT;
  }

  update(dt) {
    const stepDt = Math.min(dt, 0.05);
    this._readKeyboard(stepDt);

    const c = this.car;
    const inp = this.input;
    const P = NIGHT_DRIVE_CAR_PARAMS;

    const boostOn = inp.bo && c.boost > 0.02 && c.vLong > 3;
    if (boostOn && !this._wasBoosting) {
      this.app.fire('car:boost');
    }
    this._wasBoosting = boostOn;
    c.boosting = boostOn;
    c.boost = clamp(c.boost + (boostOn ? -stepDt * 0.30 : stepDt * 0.135), 0, 1);
    c.boostAmt = damp(c.boostAmt, boostOn ? 1 : 0, 7, stepDt);

    const spd = Math.hypot(c.vLong, c.vLat);
    const maxS = steerCapAt(spd);
    c.steer = damp(c.steer, inp.st * maxS, 14, stepDt);
    c.steerVis = damp(c.steerVis, inp.st * 0.44, 14, stepDt);

    const gripScale = (1 - c.airT * 0.93) * (1 - c.offroad * 0.20);
    const muF = P.muF * gripScale;
    const muR = (1 - inp.hb * 0.54) * P.muR * gripScale;

    const vAbs = Math.max(Math.abs(c.vLong), 0.5);
    const alphaF = c.steer - Math.atan2(c.vLat + P.lf * c.omega, vAbs);
    const alphaR = -Math.atan2(c.vLat - P.lr * c.omega, vAbs);

    const axNorm = clamp(c.ax / GRAV, -1.2, 1.2);
    const loadF = clamp((P.lr / WB - (P.hcg / WB) * axNorm) * P.m * GRAV, 1200, P.m * GRAV * 0.95);
    const loadR = clamp((P.lf / WB + (P.hcg / WB) * axNorm) * P.m * GRAV, 1200, P.m * GRAV * 0.95);

    const rawFyF = P.Cf * alphaF;
    const rawFyR = P.Cr * alphaR;
    const maxFyF = muF * loadF;
    const maxFyR = muR * loadR;
    const FyF = maxFyF * Math.tanh(rawFyF / Math.max(maxFyF, 1));
    const FyR = maxFyR * Math.tanh(rawFyR / Math.max(maxFyR, 1));

    const driveCap = Math.min(P.engine, P.power / Math.max(Math.abs(c.vLong), 4));
    const driveF = inp.th * driveCap * (boostOn ? 1.55 : 1.0);
    const brakeForce = inp.br * P.brakeF * (c.vLong >= 0 ? 1 : -0.45);
    const aeroDrag = P.drag * c.vLong * Math.abs(c.vLong);
    const rollRes = P.roll * c.vLong * (1 + c.offroad * 4.5);
    const fxTotal = driveF - brakeForce - aeroDrag - rollRes - inp.hb * 4200 * Math.sign(c.vLong);

    c.ax = fxTotal / P.m;
    const ay = (FyF + FyR) / P.m;
    const alphaYaw = (P.lf * FyF - P.lr * FyR) / P.Iz;

    c.vLong += (c.ax + c.vLat * c.omega) * stepDt;
    c.vLat += (ay - c.vLong * c.omega) * stepDt;
    c.omega += alphaYaw * stepDt;

    if (Math.abs(c.vLong) < 0.1 && inp.th < 0.05 && inp.br < 0.05) {
      c.vLong = 0;
      c.vLat *= 0.85;
      c.omega *= 0.85;
    }

    c.yaw += c.omega * stepDt;
    const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw);
    const vx = c.vLong * sn + c.vLat * cs;
    const vz = c.vLong * cs - c.vLat * sn;
    c.x += vx * stepDt;
    c.z += vz * stepDt;
    c.dist += Math.hypot(vx, vz) * stepDt;

    // Suspension & ground contact
    const groundY = this.groundHeight;
    const comp = groundY + RIDE - c.y;
    if (comp > 0) {
      const wasAir = c.air;
      c.air = false;
      c.airT = damp(c.airT, 0, 12, stepDt);
      if (wasAir && c.vy < -2.2) {
        c.landImpact = clamp(-c.vy / 10, 0, 1);
        this.app.fire('car:land', c.landImpact);
      }
      const suspF = comp * SUSP_K - c.vy * SUSP_C;
      c.vy += (suspF - GRAV) * stepDt;
      c.y = Math.max(c.y + c.vy * stepDt, groundY + RIDE - TRAVEL);
    } else {
      c.air = true;
      c.airT = damp(c.airT, 1, 6, stepDt);
      c.vy -= GRAV * stepDt;
      c.y += c.vy * stepDt;
    }

    // Body pitch, roll, RPM, slip
    c.pitch = damp(c.pitch, clamp(-c.ax * 0.0085, -0.07, 0.07), 10, stepDt);
    c.roll = damp(c.roll, clamp(ay * 0.011, -0.09, 0.09), 10, stepDt);
    c.wheelSpin += (c.vLong / 0.36) * stepDt;

    const slipAngle = Math.abs(Math.atan2(c.vLat, Math.max(Math.abs(c.vLong), 2)));
    c.slip = damp(c.slip, clamp(slipAngle * 1.8, 0, 1), 10, stepDt);
    c.screech = clamp((c.slip - 0.18) * 1.6 * (1 - c.airT), 0, 1);

    const kph = Math.abs(c.vLong) * 3.6;
    const gearThresholds = [0, 48, 92, 138, 188, 242, 320];
    let gear = 1;
    while (gear < 6 && kph > gearThresholds[gear]) gear++;
    c.gear = gear;
    const gMin = gearThresholds[gear - 1] * 0.65;
    const gMax = gearThresholds[gear];
    const ratio = clamp((kph - gMin) / Math.max(gMax - gMin, 1), 0, 1);
    c.rpm = damp(c.rpm, 950 + ratio * 7400 + inp.th * 450, 12, stepDt);

    // Apply transform to entity and child nodes
    this.entity.setLocalPosition(c.x, c.y, c.z);
    const yawDeg = (c.yaw * 180) / Math.PI;
    const pitchDeg = (c.pitch * 180) / Math.PI;
    const rollDeg = (c.roll * 180) / Math.PI;
    this.entity.setLocalEulerAngles(pitchDeg, yawDeg, rollDeg);

    const steerDeg = (c.steerVis * 180) / Math.PI;
    const spinDeg = (c.wheelSpin * 180) / Math.PI;
    if (this._flPivot) {
      this._flPivot.setLocalEulerAngles(0, steerDeg, 0);
      if (this._flPivot.children[0]) this._flPivot.children[0].setLocalEulerAngles(spinDeg, 180, 0);
    }
    if (this._frPivot) {
      this._frPivot.setLocalEulerAngles(0, steerDeg, 0);
      if (this._frPivot.children[0]) this._frPivot.children[0].setLocalEulerAngles(spinDeg, 0, 0);
    }
    if (this._rlPivot && this._rlPivot.children[0]) {
      this._rlPivot.children[0].setLocalEulerAngles(spinDeg, 180, 0);
    }
    if (this._rrPivot && this._rrPivot.children[0]) {
      this._rrPivot.children[0].setLocalEulerAngles(spinDeg, 0, 0);
    }
    if (this._steerWheel) {
      this._steerWheel.setLocalEulerAngles(-19.5, 0, -steerDeg * 2.2);
    }
    if (this._tachNeedle) {
      const tachAngle = lerp(135, -135, clamp((c.rpm - 800) / 7800, 0, 1));
      this._tachNeedle.setLocalEulerAngles(0, 0, tachAngle);
    }
    if (this._speedoNeedle) {
      const speedAngle = lerp(135, -135, clamp(kph / 320, 0, 1));
      this._speedoNeedle.setLocalEulerAngles(0, 0, speedAngle);
    }

    this.app.fire('car:telemetry', {
      speed: c.vLong,
      kph,
      rpm: c.rpm,
      gear: c.gear,
      throttle: inp.th,
      boost: c.boost,
      boostAmt: c.boostAmt,
      offroad: c.offroad,
      screech: c.screech,
      slip: c.slip,
    });
  }

  destroy() {
    if (this.enableKeyboard && typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
    }
  }
}
