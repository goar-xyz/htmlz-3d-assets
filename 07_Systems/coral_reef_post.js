import { Script, TONEMAP_ACES, GAMMA_SRGB } from 'playcanvas';

/**
 * Post-processing & tone-mapping state manager for Coral Reef (lens wetness, glare, ACES tone mapping).
 */
export class CoralReefPost extends Script {
  static scriptName = 'coralReefPost';

  /** @attribute */
  baseExposure = 1.0;

  wetTime = 10.0;
  wetness = 0.0;

  initialize() {
    if (this.app.scene) {
      this.app.scene.toneMapping = TONEMAP_ACES;
      this.app.scene.gammaCorrection = GAMMA_SRGB;
      this.app.scene.exposure = this.baseExposure;
    }
  }
}
