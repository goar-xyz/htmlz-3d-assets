import { Script, TONEMAP_ACES2 } from 'playcanvas';

export class CoasterPostFx extends Script {
  static scriptName = 'coasterPostFx';
  static attributes = {
    exposure: { type: 'number', default: 1.05 },
    bloomIntensity: { type: 'number', default: 0.22 },
    bloomThreshold: { type: 'number', default: 0.92 },
    vignetteDarkness: { type: 'number', default: 0.16 },
  };

  initialize() {
    this.applySettings();
  }

  applySettings() {
    const cam = this.entity?.camera;
    if (cam) {
      cam.toneMapping = TONEMAP_ACES2;
    }
    if (this.app?.scene) {
      this.app.scene.exposure = this.exposure ?? 1.05;
    }
  }

  getPostParams() {
    return {
      exposure: this.exposure ?? 1.05,
      bloomIntensity: this.bloomIntensity ?? 0.22,
      bloomThreshold: this.bloomThreshold ?? 0.92,
      vignetteDarkness: this.vignetteDarkness ?? 0.16,
    };
  }
}
