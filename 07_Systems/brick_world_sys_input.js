import { Script, Vec3, Quat, Color, StandardMaterial } from 'playcanvas';

/**
 * Vehicle & camera input handler
 */
export class BrickInputSystem extends Script {
  static scriptName = 'brickInput';
  initialize() { this.speed = 0; }
  update(dt) {}
}
