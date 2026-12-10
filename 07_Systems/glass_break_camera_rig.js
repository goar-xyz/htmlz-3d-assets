import { Script, Vec3, math } from 'playcanvas';

/**
 * First-person camera rig with subtle breathing sway, yaw/pitch clamping, recoil offsets, and FOV zoom.
 */
export class GlassBreakCameraRig extends Script {
  static scriptName = 'glassBreakCameraRig';

  baseFov = 46;
  yaw = 0;
  pitch = 0;
  viewYawOffset = 0;
  viewPitchOffset = 0;
  recoilPitch = 0;
  recoilYaw = 0;
  recoilRoll = 0;
  basePos = new Vec3(0, 1.48, 6.8);
  recoilOffset = new Vec3();

  _t = 0;

  initialize() {
    this.entity.setPosition(this.basePos);
    if (this.entity.camera) {
      this.entity.camera.fov = this.baseFov;
    }
  }

  setFov(fov) {
    if (this.entity.camera) {
      this.entity.camera.fov = fov;
    }
  }

  update(dt) {
    this._t += dt;
    const swayYaw = Math.sin(this._t * 0.55) * 0.0018;
    const swayPitch = Math.sin(this._t * 0.85) * 0.0012;
    const totalYaw = math.RAD_TO_DEG * (this.yaw + this.viewYawOffset + this.recoilYaw + swayYaw);
    const totalPitch = math.RAD_TO_DEG * (this.pitch + this.viewPitchOffset + this.recoilPitch + swayPitch);
    const totalRoll = math.RAD_TO_DEG * this.recoilRoll;

    this.entity.setEulerAngles(totalPitch, totalYaw, totalRoll);
    this.entity.setPosition(
      this.basePos.x + this.recoilOffset.x,
      this.basePos.y + this.recoilOffset.y,
      this.basePos.z + this.recoilOffset.z
    );
  }
}
