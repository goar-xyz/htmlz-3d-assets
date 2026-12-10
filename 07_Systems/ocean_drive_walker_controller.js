import { Script, Vec3, KEY_W, KEY_S, KEY_A, KEY_D, KEY_SHIFT } from 'playcanvas';
import { groundHeight, OCEAN_DRIVE_LAYOUT } from './ocean_drive_world_layout.js';

export class OceanDriveWalkerController extends Script {
  static scriptName = 'oceanDriveWalkerController';

  /** @attribute */
  walkSpeed = 2.6;
  /** @attribute */
  sprintSpeed = 5.4;
  /** @attribute */
  active = false;

  initialize() {
    this.heading = 0;
    this.speed = 0;
    this.pos = this.entity.getPosition().clone();
    this._move = new Vec3();
  }

  update(dt) {
    if (!this.active) return;
    const kb = this.app.keyboard;
    let fwd = 0;
    let strafe = 0;
    if (kb) {
      if (kb.isPressed(KEY_W)) fwd += 1;
      if (kb.isPressed(KEY_S)) fwd -= 1;
      if (kb.isPressed(KEY_A)) strafe -= 1;
      if (kb.isPressed(KEY_D)) strafe += 1;
    }

    const sprinting = kb?.isPressed(KEY_SHIFT) && fwd > 0;
    const maxV = sprinting ? this.sprintSpeed : this.walkSpeed;

    this._move.set(strafe, 0, -fwd);
    if (this._move.lengthSq() > 0.001) {
      this._move.normalize();
      const rad = (this.heading * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const wx = this._move.x * cos - this._move.z * sin;
      const wz = this._move.x * sin + this._move.z * cos;
      this.pos.x += wx * maxV * dt;
      this.pos.z += wz * maxV * dt;
      this.speed = maxV;
      const faceYaw = (Math.atan2(-wx, -wz) * 180) / Math.PI;
      this.entity.setEulerAngles(0, faceYaw, 0);
    } else {
      this.speed = 0;
    }

    this.pos.x = Math.max(-29.5, Math.min(86, this.pos.x));
    this.pos.z = Math.max(-OCEAN_DRIVE_LAYOUT.worldZ * 0.45, Math.min(OCEAN_DRIVE_LAYOUT.worldZ * 0.45, this.pos.z));
    this.pos.y = groundHeight(this.pos.x, this.pos.z);
    this.entity.setPosition(this.pos);
  }
}
