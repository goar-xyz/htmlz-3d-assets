import { Script, Vec3, Quat, Color, StandardMaterial } from 'playcanvas';

/**
 * Ammo, health, and wave HUD state script
 */
export class CinderOpsHudUI extends Script {
  static scriptName = 'cinderOpsHud';
  initialize() { this.ammo = 30; this.wave = 1; }
}
