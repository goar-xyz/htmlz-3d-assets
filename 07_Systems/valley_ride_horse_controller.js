import { Script, Vec3, Quat, math } from 'playcanvas';

export const VALLEY_RIDE_GAIT = {
  walk: 1.75,
  trot: 3.9,
  gallop: 10.0,
  strideGallop: 5.655,
};

/**
 * Equestrian mount controller for Valley Ride.
 * Drives walk/trot/gallop momentum, uphill slowdown, cliff/deep-water refusal,
 * jump arc physics, and distance-driven gallop animation phase on PlayCanvas anim.
 */
export class ValleyRideHorseController extends Script {
  static scriptName = 'valleyRideHorseController';

  /** @attribute */
  strideLength = 5.655;

  /** @attribute */
  maxSlopeRad = 0.68;

  /** @attribute */
  maxWaterDepth = 1.15;

  /** @attribute */
  turnSpeed = 1.85;

  speed = 0;
  wantSpeed = 0;
  yaw = 0;
  phase = 0;
  inWater = 0;
  airborne = false;
  vy = 0;
  groundY = 0;
  gaitValue = 0;

  _pos = new Vec3();
  _rot = new Quat();
  _nrm = new Vec3();

  initialize() {
    this._pos.copy(this.entity.getPosition());
    this.yaw = this.entity.getEulerAngles().y * math.DEG_TO_RAD;
  }

  gaitOf(speed) {
    if (speed <= VALLEY_RIDE_GAIT.walk) return 0;
    if (speed <= VALLEY_RIDE_GAIT.trot) return math.smoothstep(VALLEY_RIDE_GAIT.walk, VALLEY_RIDE_GAIT.trot, speed);
    return 1 + math.smoothstep(VALLEY_RIDE_GAIT.trot, VALLEY_RIDE_GAIT.gallop, speed);
  }

  step(dt, intent, heightfield, colliders) {
    // Target speed from intent
    let targetSpeed = 0;
    if (intent.moveY > 0.1) {
      targetSpeed = intent.sprint ? VALLEY_RIDE_GAIT.gallop : intent.walk ? VALLEY_RIDE_GAIT.walk : VALLEY_RIDE_GAIT.trot;
    } else if (intent.moveY < -0.1) {
      targetSpeed = -1.3;
    }
    this.wantSpeed = math.lerp(this.wantSpeed, targetSpeed, 1 - Math.exp(-dt * 4.5));

    // Steering
    const turnScale = Math.abs(this.speed) > 0.3 ? 1.0 : 0.65;
    this.yaw -= intent.moveX * this.turnSpeed * turnScale * dt;

    // Slope & water resistance
    const fx = Math.sin(this.yaw);
    const fz = Math.cos(this.yaw);
    const probeX = this._pos.x + fx * 1.4;
    const probeZ = this._pos.z + fz * 1.4;

    let slopeMul = 1.0;
    let blocked = false;
    if (heightfield) {
      const slope = heightfield.slope(probeX, probeZ);
      const hHere = heightfield.height(this._pos.x, this._pos.z);
      const hAhead = heightfield.height(probeX, probeZ);
      if (hAhead > hHere && slope > this.maxSlopeRad) {
        blocked = true;
      } else if (hAhead > hHere) {
        slopeMul = math.clamp(1 - slope * 0.7, 0.35, 1.0);
      }

      const waterY = heightfield.waterAt(probeX, probeZ);
      const depth = waterY - hAhead;
      this.inWater = Math.max(0, waterY - hHere);
      if (depth > this.maxWaterDepth) {
        blocked = true;
      } else if (this.inWater > 0.08) {
        slopeMul *= math.clamp(1 - this.inWater * 0.45, 0.45, 1.0);
      }
    }

    const desired = blocked && this.wantSpeed > 0 ? 0 : this.wantSpeed * slopeMul;
    const accel = desired > this.speed ? 5.5 : 7.5;
    this.speed = math.lerp(this.speed, desired, 1 - Math.exp(-dt * accel));

    // Jump
    if (intent.jump && !this.airborne && Math.abs(this.speed) > 1.5) {
      this.airborne = true;
      this.vy = 4.1;
    }

    this._pos.x += fx * this.speed * dt;
    this._pos.z += fz * this.speed * dt;

    if (colliders) {
      colliders.resolve(this._pos, 0.55);
    }

    this.groundY = heightfield ? heightfield.height(this._pos.x, this._pos.z) : 0;
    if (colliders) {
      const surfY = colliders.surfaceHeight(this._pos.x, this._pos.z, this._pos.y + 0.65);
      if (surfY !== null && surfY > this.groundY) this.groundY = surfY;
    }

    if (this.airborne) {
      this.vy -= 9.81 * dt;
      this._pos.y += this.vy * dt;
      if (this._pos.y <= this.groundY) {
        this._pos.y = this.groundY;
        this.vy = 0;
        this.airborne = false;
      }
    } else {
      this._pos.y = this.groundY;
    }

    // Orient to terrain normal + heading
    let pitchDeg = 0;
    if (heightfield && !this.airborne) {
      heightfield.normal(this._pos.x, this._pos.z, this._nrm);
      const fwdSlope = this._nrm.x * fx + this._nrm.z * fz;
      pitchDeg = math.clamp(Math.asin(math.clamp(-fwdSlope, -0.5, 0.5)) * math.RAD_TO_DEG, -24, 24);
    }

    this.entity.setPosition(this._pos);
    this._rot.setFromEulerAngles(pitchDeg, this.yaw * math.RAD_TO_DEG, 0);
    this.entity.setRotation(this._rot);

    // Distance-driven stride phase
    this.phase = (this.phase + (Math.abs(this.speed) * dt) / this.strideLength) % 1;
    this.gaitValue = this.gaitOf(Math.abs(this.speed));

    if (this.entity.anim && this.entity.anim.baseLayer) {
      const layer = this.entity.anim.baseLayer;
      layer.playing = Math.abs(this.speed) > 0.08;
      this.entity.anim.speed = Math.max(0.25, Math.abs(this.speed) / VALLEY_RIDE_GAIT.gallop);
    }
  }
}
