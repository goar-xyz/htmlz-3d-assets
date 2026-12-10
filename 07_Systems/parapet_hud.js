import { Script, Vec3, Quat, Color, StandardMaterial } from 'playcanvas';

/**
 * Minimalist speedrun timer and reticle overlay
 */
export class ParapetHudSystem extends Script {
  static scriptName = 'parapetHud';
  initialize() {
    this.elapsed = 0;
    this.running = true;
  }
  update(dt) {
    if (this.running) this.elapsed += dt;
  }
}
