import { Script, Vec3, Quat, Color, StandardMaterial } from 'playcanvas';

/**
 * FPS movement controller for PlayCanvas
 */
export class CinderOpsPlayerController extends Script {
  static scriptName = 'cinderOpsPlayer';
  initialize() { this.speed = 6.5; this.vel = new Vec3(); }
  update(dt) { this.entity.translateLocal(this.vel.x * dt, 0, this.vel.z * dt); }
}
