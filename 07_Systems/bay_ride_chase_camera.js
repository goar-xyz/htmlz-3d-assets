import { Script, Vec3, math } from 'playcanvas';

/**
 * Smooth third-person orbit and boat chase camera for Bay Ride.
 * Automatically adapts follow distance between on-foot exploration and skiff cruising.
 */
export class BayRideChaseCamera extends Script {
  static scriptName = 'bayRideChaseCamera';

  /** @attribute */
  targetEntityName = 'Rider';

  /** @attribute */
  onFootDistance = 4.5;

  /** @attribute */
  boatDistance = 7.2;

  /** @attribute */
  heightOffset = 1.6;

  /** @attribute */
  minPitch = -0.35;

  /** @attribute */
  maxPitch = 0.95;

  /** @attribute */
  damping = 8.0;

  yaw = 0;
  pitch = 0.24;

  _currentPos = new Vec3();
  _desiredPos = new Vec3();
  _lookAt = new Vec3();
  _target = null;
  _input = null;

  initialize() {
    this._target = this.app.root.findByName(this.targetEntityName);
    this._input = this.app.root.findByName('InputManager')?.script?.bayRideInput || null;
    if (this._target) {
      this._currentPos.copy(this._target.getPosition()).add(new Vec3(0, 2.5, this.onFootDistance));
    }
  }

  postUpdate(dt) {
    if (!this._target) return;
    const clampedDt = Math.min(dt, 0.05);

    if (this._input) {
      this.yaw -= this._input.lookDeltaX * 0.004;
      this.pitch = math.clamp(this.pitch + this._input.lookDeltaY * 0.004, this.minPitch, this.maxPitch);
    }

    const riderCtrl = this._target.script?.bayRideRiderController;
    const isBoat = riderCtrl?.mode === 'seated';
    const dist = isBoat ? this.boatDistance : this.onFootDistance;

    const targetPos = this._target.getPosition();
    this._lookAt.set(targetPos.x, targetPos.y + this.heightOffset, targetPos.z);

    const cp = Math.cos(this.pitch);
    const sp = Math.sin(this.pitch);
    const sy = Math.sin(this.yaw);
    const cy = Math.cos(this.yaw);

    this._desiredPos.set(
      this._lookAt.x + dist * cp * sy,
      Math.max(-2.1, this._lookAt.y + dist * sp),
      this._lookAt.z + dist * cp * cy
    );

    const alpha = 1 - Math.exp(-this.damping * clampedDt);
    this._currentPos.lerp(this._currentPos, this._desiredPos, alpha);
    this.entity.setPosition(this._currentPos);
    this.entity.lookAt(this._lookAt);
  }
}
