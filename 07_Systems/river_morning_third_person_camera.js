import { Script, Vec3, math } from 'playcanvas';

/**
 * Smooth third-person orbit and follow camera with mouse look and zoom.
 */
export class RiverMorningThirdPersonCamera extends Script {
  static scriptName = 'riverMorningThirdPersonCamera';

  /** @attribute */
  targetEntityName = 'Angler';

  /** @attribute */
  distance = 4.2;

  /** @attribute */
  minDistance = 2.0;

  /** @attribute */
  maxDistance = 8.5;

  /** @attribute */
  heightOffset = 1.48;

  /** @attribute */
  sensitivity = 0.22;

  /** @attribute */
  followSharpness = 10.0;

  _target = null;
  _yaw = 180;
  _pitch = -12;
  _desiredPos = new Vec3();
  _lookTarget = new Vec3();
  _dragging = false;

  initialize() {
    this._target = this.app.root.findByName(this.targetEntityName);
    if (this.app.mouse) {
      this.app.mouse.on('mousemove', this._onMouseMove, this);
      this.app.mouse.on('mousedown', () => { this._dragging = true; });
      this.app.mouse.on('mouseup', () => { this._dragging = false; });
      this.app.mouse.on('mousewheel', this._onWheel, this);
    }
  }

  _onMouseMove(e) {
    const locked = typeof document !== 'undefined' && document.pointerLockElement != null;
    if (!locked && !this._dragging) return;
    this._yaw -= e.dx * this.sensitivity;
    this._pitch = math.clamp(this._pitch - e.dy * this.sensitivity, -65, 25);
  }

  _onWheel(e) {
    this.distance = math.clamp(this.distance - e.wheelDelta * 0.35, this.minDistance, this.maxDistance);
  }

  postUpdate(dt) {
    if (!this._target) {
      this._target = this.app.root.findByName(this.targetEntityName);
      if (!this._target) return;
    }

    const tPos = this._target.getPosition();
    this._lookTarget.set(tPos.x, tPos.y + this.heightOffset, tPos.z);

    const yawRad = this._yaw * math.DEG_TO_RAD;
    const pitchRad = this._pitch * math.DEG_TO_RAD;
    const cosP = Math.cos(pitchRad);

    this._desiredPos.set(
      this._lookTarget.x + Math.sin(yawRad) * cosP * this.distance,
      Math.max(0.45, this._lookTarget.y - Math.sin(pitchRad) * this.distance),
      this._lookTarget.z + Math.cos(yawRad) * cosP * this.distance
    );

    const cur = this.entity.getPosition();
    const alpha = 1 - Math.exp(-this.followSharpness * dt);
    cur.lerp(cur, this._desiredPos, alpha);
    this.entity.setPosition(cur);
    this.entity.lookAt(this._lookTarget);
  }

  destroy() {
    if (this.app.mouse) {
      this.app.mouse.off('mousemove', this._onMouseMove, this);
      this.app.mouse.off('mousewheel', this._onWheel, this);
    }
  }
}
