import { Script, Vec3, math } from 'playcanvas';

/**
 * Coastal wildlife animation manager for Bay Ride.
 * Animates circling seagulls (including articulated wing flapping), leaping fish, and butterflies.
 */
export class BayRideLifeManager extends Script {
  static scriptName = 'bayRideLifeManager';

  /** @attribute */
  circleRadius = 26.0;

  /** @attribute */
  flightHeight = 14.0;

  /** @attribute */
  angularSpeed = 0.24;

  /** @attribute */
  flapSpeed = 6.5;

  _time = 0;
  _center = new Vec3();
  _wingL = null;
  _wingLOuter = null;
  _wingR = null;
  _wingROuter = null;

  initialize() {
    this._center.copy(this.entity.getPosition());
    this._wingL = this.entity.findByName('WingL_Inner') || this.entity.findByName('WingL');
    this._wingLOuter = this.entity.findByName('WingL_Outer');
    this._wingR = this.entity.findByName('WingR_Inner') || this.entity.findByName('WingR');
    this._wingROuter = this.entity.findByName('WingR_Outer');
  }

  update(dt) {
    this._time += dt;
    const angle = this._time * this.angularSpeed;
    const x = this._center.x + Math.cos(angle) * this.circleRadius;
    const z = this._center.z + Math.sin(angle) * this.circleRadius;
    const y = this._center.y + this.flightHeight + Math.sin(this._time * 0.7) * 1.4;

    this.entity.setPosition(x, y, z);
    const headingDeg = (-angle * math.RAD_TO_DEG);
    this.entity.setEulerAngles(0, headingDeg, Math.sin(this._time * 0.5) * 12);

    // Flapping burst envelope
    const flapEnv = Math.max(0, Math.sin(this._time * 0.65));
    const flap = Math.sin(this._time * this.flapSpeed) * 28 * flapEnv;
    const outerFlap = Math.sin(this._time * this.flapSpeed - 0.5) * 22 * flapEnv;

    if (this._wingL) this._wingL.setLocalEulerAngles(0, 0, flap);
    if (this._wingLOuter) this._wingLOuter.setLocalEulerAngles(0, 0, outerFlap);
    if (this._wingR) this._wingR.setLocalEulerAngles(0, 0, -flap);
    if (this._wingROuter) this._wingROuter.setLocalEulerAngles(0, 0, -outerFlap);
  }
}
