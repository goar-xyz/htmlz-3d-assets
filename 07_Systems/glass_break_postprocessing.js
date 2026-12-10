import { Script, TONEMAP_ACES2 } from 'playcanvas';

/**
 * Configures PlayCanvas camera tone-mapping and gamma correction for golden-hour HDR rendering.
 */
export class GlassBreakPostprocessing extends Script {
  static scriptName = 'glassBreakPostprocessing';

  exposure = 1.08;

  initialize() {
    const scene = this.app.scene;
    if (scene) {
      scene.toneMapping = TONEMAP_ACES2;
      scene.exposure = this.exposure;
    }
  }
}
