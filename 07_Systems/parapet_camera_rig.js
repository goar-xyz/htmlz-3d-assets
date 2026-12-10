import { Script, Vec3, Quat, Color, StandardMaterial } from 'playcanvas';

/**
 * First-person parkour camera rig with landing tilt and FOV kick
 */
export class ParapetCameraRig extends Script {
  static scriptName = 'parapetCameraRig';
  initialize() {
    this.baseFov = 75;
    this.tilt = 0;
    this.bobPhase = 0;
  }
  update(dt) {
    this.bobPhase += dt * 6.0;
    this.tilt *= Math.max(0, 1 - dt * 10);
    if (this.entity.camera) {
      this.entity.camera.fov = this.baseFov;
    }
  }
}
