import { Script, Vec3, Quat, Color, StandardMaterial } from 'playcanvas';

/**
 * Recoil, spread, and ballistic raycast helper
 */
export class CinderOpsGunplaySystem extends Script {
  static scriptName = 'cinderOpsGunplay';
  initialize() { this.recoil = 0; }
  fire(origin, dir) { this.recoil += 0.04; return { origin: new Vec3(origin.x, origin.y, origin.z), dir: new Vec3(dir.x, dir.y, dir.z) }; }
  update(dt) { this.recoil *= Math.max(0, 1 - dt * 12); }
}
