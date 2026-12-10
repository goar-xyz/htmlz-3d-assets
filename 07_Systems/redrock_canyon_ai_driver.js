import { Script, math } from 'playcanvas';

/**
 * AI rival rally driver controller with lookahead spline pursuit,
 * corner-speed modulation, and rubber-band pacing for PlayCanvas v2+.
 */
export class RedrockCanyonAiDriver extends Script {
  static scriptName = 'redrockCanyonAiDriver';

  /** @attribute */
  trackEntityName = 'TrackSpline';

  /** @attribute */
  playerEntityName = 'RallyCar';

  /** @attribute */
  preferredLane = 0.0;

  /** @attribute */
  skill = 0.92;

  _track = null;
  _car = null;
  _playerCar = null;

  initialize() {
    this._car = this.entity.script?.redrockCanyonCarPhysics || null;
    this._track = this.app.root.findByName(this.trackEntityName)?.script?.redrockCanyonTrackSpline || null;
    this._playerCar = this.app.root.findByName(this.playerEntityName)?.script?.redrockCanyonCarPhysics || null;
  }

  update(dt) {
    if (!this._car || !this._track) return;
    const ahead = this._track.sampleAt(this._car.s + 18);
    if (!ahead) return;

    const targetPos = ahead.pos.clone().addScaled(ahead.right, this.preferredLane);
    const carPos = this.entity.getPosition();
    const dx = targetPos.x - carPos.x;
    const dz = targetPos.z - carPos.z;
    const targetHeading = Math.atan2(dx, -dz);

    let err = targetHeading - this._car.heading;
    while (err > Math.PI) err -= Math.PI * 2;
    while (err < -Math.PI) err += Math.PI * 2;

    const steer = math.clamp(err * 2.1, -1, 1);
    const cornerBrake = Math.abs(err) > 0.35 && this._car.speed > 26 ? 0.55 : 0;

    let pace = this.skill;
    if (this._playerCar) {
      const gap = this._car.s - this._playerCar.s;
      if (gap > 65) pace *= 0.86;
      else if (gap < -65) pace = Math.min(1.05, pace * 1.12);
    }

    const throttle = cornerBrake > 0 ? 0.2 : math.clamp(pace, 0.5, 1.0);
    this._car.stepPhysics(Math.min(dt, 0.05), {
      steer,
      throttle,
      brake: cornerBrake,
      handbrake: 0,
    });
  }
}
