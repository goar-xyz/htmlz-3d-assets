import { Script, Vec3 } from 'playcanvas';

export class OceanDriveChaseCamera extends Script {
  static scriptName = 'oceanDriveChaseCamera';

  /** @attribute */
  target = null;
  /** @attribute */
  distance = 6.2;
  /** @attribute */
  height = 2.25;
  /** @attribute */
  stiffness = 7.5;

  initialize() {
    this._desiredPos = new Vec3();
    this._lookTarget = new Vec3();
    this._currentPos = this.entity.getPosition().clone();
  }

  postUpdate(dt) {
    if (!this.target) return;
    const tPos = this.target.getPosition();
    const fwd = this.target.forward;
    const sim = this.target.script?.oceanDriveVehicleSim;
    const speedNorm = sim ? Math.min(1, Math.abs(sim.speed) / 34) : 0;

    const arm = this.distance + speedNorm * 1.4;
    this._desiredPos.set(
      tPos.x - fwd.x * arm,
      tPos.y + this.height + speedNorm * 0.25,
      tPos.z - fwd.z * arm
    );

    const alpha = Math.min(1, dt * this.stiffness);
    this._currentPos.lerp(this._currentPos, this._desiredPos, alpha);
    this.entity.setPosition(this._currentPos);

    this._lookTarget.set(tPos.x + fwd.x * 3.0, tPos.y + 1.1, tPos.z + fwd.z * 3.0);
    this.entity.lookAt(this._lookTarget);

    if (this.entity.camera) {
      this.entity.camera.fov = 56 + speedNorm * 10;
    }
  }
}
