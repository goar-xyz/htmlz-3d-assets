import { Script, Vec3, Quat, Color, StandardMaterial } from 'playcanvas';

/**
 * Boss duel AI state machine with telegraphing
 */
export class ShinobiBossAI extends Script {
  static scriptName = 'shinobiBossAI';
  initialize() { this.active = true; }
  update(dt) {}
}
