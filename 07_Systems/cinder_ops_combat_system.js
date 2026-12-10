import { Script, Vec3, Quat, Color, StandardMaterial } from 'playcanvas';

/**
 * Hit registration and damage calculation
 */
export class CinderOpsCombatSystem extends Script {
  static scriptName = 'cinderOpsCombat';
  initialize() { this.health = 100; }
  applyDamage(dmg) { this.health = Math.max(0, this.health - dmg); return this.health; }
}
