import { Script, Vec3 } from 'playcanvas';

export class SteamTrainCameraShots extends Script {
  static scriptName = 'steamTrainCameraShots';
  targetEntity = null;
  mode = 'chase';
  distance = 18;
  height = 5.5;
  damping = 4.5;

  initialize() {
    this._desired = new Vec3();
    this._lookAt = new Vec3();
    this._modes = ['chase', 'trackside', 'cab', 'overhead'];
    this._idx = 0;
  }

  cycleShot() {
    this._idx = (this._idx + 1) % this._modes.length;
    this.mode = this._modes[this._idx];
  }

  update(dt) {
    if (!this.targetEntity) return;
    const tPos = this.targetEntity.getPosition();
    const fwd = this.targetEntity.forward;
    const right = this.targetEntity.right;

    if (this.mode === 'cab') {
      this._desired.copy(tPos).addScaled(fwd, -2.5).addScaled(Vec3.UP, 3.1);
      this._lookAt.copy(tPos).addScaled(fwd, 30).addScaled(Vec3.UP, 2.2);
    } else if (this.mode === 'trackside') {
      this._desired.copy(tPos).addScaled(right, 14).addScaled(fwd, 10).addScaled(Vec3.UP, 2.8);
      this._lookAt.copy(tPos).addScaled(Vec3.UP, 2.0);
    } else if (this.mode === 'overhead') {
      this._desired.copy(tPos).addScaled(fwd, -12).addScaled(Vec3.UP, 22);
      this._lookAt.copy(tPos).addScaled(fwd, 6);
    } else {
      this._desired.copy(tPos).addScaled(fwd, -this.distance).addScaled(right, 6).addScaled(Vec3.UP, this.height);
      this._lookAt.copy(tPos).addScaled(Vec3.UP, 2.2);
    }

    const alpha = 1 - Math.exp(-this.damping * dt);
    const cur = this.entity.getPosition();
    cur.lerp(cur, this._desired, alpha);
    this.entity.setPosition(cur);
    this.entity.lookAt(this._lookAt);
  }
}
