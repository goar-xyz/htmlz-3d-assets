import { Script, Vec3, Quat, Color, StandardMaterial } from 'playcanvas';

/**
 * Smooth third-person chase camera
 */
export class BrickCameraChase extends Script {
  static scriptName = 'brickCameraChase';
  initialize() { this.speed = 0; }
  update(dt) {}
}
