import { Script, Vec3, math } from 'playcanvas';

/**
 * Multi-mode camera rig for PlayCanvas: chase, cockpit, wingtip, flyby, and orbit.
 */
export class FjordFlightCameraRig extends Script {
  static scriptName = 'fjordFlightCameraRig';

  mode = 'chase';
  target = null;
  chaseDistance = 14.5;
  chaseHeight = 3.2;
  damping = 5.5;
  baseFov = 54;

  initialize() {
    this._pos = new Vec3();
    this._lookAt = new Vec3();
    this._desired = new Vec3();
    this._orbitAngle = 0;
    this._shots = ['chase', 'cockpit', 'wingtip', 'flyby', 'orbit'];
  }

  setMode(mode) {
    if (this._shots.includes(mode)) this.mode = mode;
  }

  nextMode() {
    const idx = this._shots.indexOf(this.mode);
    this.mode = this._shots[(idx + 1) % this._shots.length];
    return this.mode;
  }

  update(dt) {
    if (!this.target) return;
    const tPos = this.target.getPosition();
    const fwd = this.target.forward.clone().scale(-1);
    const up = this.target.up;
    const right = this.target.right;

    if (this.mode === 'cockpit') {
      this._desired.copy(tPos).addScaled(right, -0.28).addScaled(up, 0.52).addScaled(fwd, -0.35);
      this._lookAt.copy(tPos).addScaled(fwd, 12.0).addScaled(up, 0.25);
      this.entity.setPosition(this._desired);
      this.entity.lookAt(this._lookAt, up);
    } else if (this.mode === 'wingtip') {
      this._desired.copy(tPos).addScaled(right, 6.2).addScaled(up, 0.85).addScaled(fwd, -2.5);
      this._lookAt.copy(tPos).addScaled(fwd, 4.0);
      this.entity.setPosition(this._desired);
      this.entity.lookAt(this._lookAt, up);
    } else if (this.mode === 'orbit') {
      this._orbitAngle += dt * 0.35;
      const r = this.chaseDistance * 1.1;
      this._desired.set(
        tPos.x + Math.sin(this._orbitAngle) * r,
        tPos.y + this.chaseHeight,
        tPos.z + Math.cos(this._orbitAngle) * r
      );
      this.entity.setPosition(this._desired);
      this.entity.lookAt(tPos);
    } else if (this.mode === 'flyby') {
      this._desired.copy(tPos).addScaled(right, 16).addScaled(up, 2.5).addScaled(fwd, 28);
      this._pos.lerp(this._pos, this._desired, 1 - Math.exp(-dt * 2.0));
      this.entity.setPosition(this._pos);
      this.entity.lookAt(tPos);
    } else {
      // Chase cam
      this._desired.copy(tPos).addScaled(fwd, -this.chaseDistance).addScaled(up, this.chaseHeight);
      if (this._pos.lengthSq() === 0) this._pos.copy(this._desired);
      this._pos.lerp(this._pos, this._desired, 1 - Math.exp(-dt * this.damping));
      this._lookAt.copy(tPos).addScaled(fwd, 6.0);
      this.entity.setPosition(this._pos);
      this.entity.lookAt(this._lookAt);
    }

    if (this.entity.camera) {
      const targetFov = this.mode === 'cockpit' ? 52 : this.baseFov;
      this.entity.camera.fov = math.lerp(this.entity.camera.fov, targetFov, 1 - Math.exp(-dt * 6));
    }
  }
}
