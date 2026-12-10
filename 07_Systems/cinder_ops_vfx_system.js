import { Script, Vec3, Quat, Color, StandardMaterial } from 'playcanvas';

/**
 * Muzzle flash and impact spark emitter controller
 */
export class CinderOpsVfxSystem extends Script {
  static scriptName = 'cinderOpsVfx';
  initialize() { this.active = []; }
  spawnImpact(pos) { this.active.push({ pos: new Vec3(pos.x, pos.y, pos.z), ttl: 0.25 }); }
}
