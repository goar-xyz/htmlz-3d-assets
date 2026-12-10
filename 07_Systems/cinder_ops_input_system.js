import { Script, Vec3, Quat, Color, StandardMaterial } from 'playcanvas';

/**
 * Pointer-lock and WASD input handler
 */
export class CinderOpsInputSystem extends Script {
  static scriptName = 'cinderOpsInput';
  initialize() { this.keys = new Set(); }
  isDown(k) { return this.keys.has(k); }
}
