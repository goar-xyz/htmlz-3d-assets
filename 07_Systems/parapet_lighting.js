import { Script, Vec3, Quat, Color, StandardMaterial } from 'playcanvas';

/**
 * Daylight directional sun and sky ambient setup for PlayCanvas
 */
export class ParapetLightingSystem extends Script {
  static scriptName = 'parapetLighting';
  initialize() {
    this.sunColor = new Color(1.0, 0.96, 0.88);
    this.ambientColor = new Color(0.45, 0.55, 0.7);
  }
}
