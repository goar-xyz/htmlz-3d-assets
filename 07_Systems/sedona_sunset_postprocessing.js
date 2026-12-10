import { Script, TONEMAP_ACES } from 'playcanvas';

export const POST_DEFAULTS = {
  exposure: 0.95,
  bloomIntensity: 0.22,
  vignette: 0.18,
  grain: 0.025,
  saturation: 1.06,
  contrast: 1.04,
};

export function createPost(app, opts = {}) {
  const cfg = { ...POST_DEFAULTS, ...opts };
  if (app && app.scene) {
    app.scene.toneMapping = TONEMAP_ACES;
    app.scene.exposure = cfg.exposure;
  }
  return {
    config: cfg,
    setExposure(val) {
      cfg.exposure = val;
      if (app && app.scene) app.scene.exposure = val;
    },
    setTier(tier) {
      if (!tier) return;
      cfg.bloomIntensity = tier.bloom ? POST_DEFAULTS.bloomIntensity : 0;
    },
  };
}

export class SedonaSunsetPostprocessingScript extends Script {
  static scriptName = 'sedonaSunsetPostprocessing';
  static attributes = {
    exposure: { type: 'number', default: 0.95 },
  };
  initialize() {
    this.post = createPost(this.app, { exposure: this.exposure });
  }
}
