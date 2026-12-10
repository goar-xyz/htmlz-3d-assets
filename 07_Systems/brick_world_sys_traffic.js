import { Script, Vec3, Quat, Color, StandardMaterial } from 'playcanvas';

/**
 * Town traffic spline follower
 */
export class BrickTrafficSystem extends Script {
  static scriptName = 'brickTraffic';
  initialize() { this.speed = 0; }
  update(dt) {}
}
