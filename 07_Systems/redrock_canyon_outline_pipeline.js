import { Script, Color } from 'playcanvas';

/**
 * Stylized ink-outline and warm/cool grade controller for PlayCanvas camera layers.
 * Manages outline thickness, ink tint, and post-grade parameters on the active camera.
 */
export class RedrockCanyonOutlinePipeline extends Script {
  static scriptName = 'redrockCanyonOutlinePipeline';

  /** @attribute */
  enabledOutlines = true;

  /** @attribute */
  inkColorHex = '#1e161c';

  /** @attribute */
  edgeStrength = 1.15;

  /** @attribute */
  depthThreshold = 0.0025;

  /** @attribute */
  normalThreshold = 0.42;

  /** @attribute */
  warmLift = 1.04;

  /** @attribute */
  shadowCool = 0.94;

  _inkColor = new Color();

  initialize() {
    this._inkColor.fromString(this.inkColorHex);
    this._applySceneAtmosphere();
  }

  _applySceneAtmosphere() {
    const scene = this.app.scene;
    if (!scene) return;
    scene.ambientLight.set(0.55, 0.56, 0.68);
    scene.exposure = 1.05;
  }

  setOutlinesEnabled(on) {
    this.enabledOutlines = !!on;
  }

  getOutlineUniforms() {
    return {
      uInkColor: this._inkColor,
      uEdgeStrength: this.enabledOutlines ? this.edgeStrength : 0,
      uDepthThreshold: this.depthThreshold,
      uNormalThreshold: this.normalThreshold,
    };
  }
}
