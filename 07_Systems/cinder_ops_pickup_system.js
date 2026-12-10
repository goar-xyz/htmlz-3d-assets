import { Script, Vec3, Quat, Color, StandardMaterial } from 'playcanvas';

/**
 * Ammo and medkit pickup trigger system
 */
export class CinderOpsPickupSystem extends Script {
  static scriptName = 'cinderOpsPickup';
  initialize() { this.pickups = []; }
  collect(id) { this.pickups = this.pickups.filter(p => p.id !== id); }
}
