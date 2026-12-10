import { Script, Vec3, Quat, Color, StandardMaterial } from 'playcanvas';

/**
 * Tone-mapping and exposure controller for PlayCanvas camera
 */
export class ParapetPostProcessing extends Script {
  static scriptName = 'parapetPostProcessing';
  initialize() {
    this.exposure = 1.15;
  }
  update() {
    if (this.app?.scene) this.app.scene.exposure = this.exposure;
  }
}
