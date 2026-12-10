import { Script, TONEMAP_ACES, GAMMA_SRGB } from 'playcanvas';

export const SKY_ISLANDS_QUALITY_TIERS = [
  { maxPixels: 0.45e6, cloudScale: 0.4, cloudSteps: 40, msaa: 0, grassRatio: 0.22, leafRatio: 0.3 },
  { maxPixels: 0.9e6, cloudScale: 0.5, cloudSteps: 64, msaa: 2, grassRatio: 0.45, leafRatio: 0.5 },
  { maxPixels: 1.6e6, cloudScale: 0.6, cloudSteps: 96, msaa: 4, grassRatio: 0.75, leafRatio: 0.75 },
  { maxPixels: 2.6e6, cloudScale: 0.75, cloudSteps: 128, msaa: 4, grassRatio: 1.0, leafRatio: 1.0 },
];

export class SkyIslandsPostFx extends Script {
  static scriptName = 'skyIslandsPostFx';

  exposure = 1.15;
  qualityTier = 3;
  fogDensity = 0.00045;

  initialize() {
    this.fade = 1;
    this.dofFocus = 1;
    this.dofStrength = 0;

    this.applyToneMapping();

    this._onParams = (params) => {
      if (!params) return;
      if (typeof params.fade === 'number') this.fade = params.fade;
      if (typeof params.dofFocus === 'number') this.dofFocus = params.dofFocus;
      if (typeof params.dofStrength === 'number') this.dofStrength = params.dofStrength;
      if (typeof params.exposure === 'number') this.exposure = params.exposure;
      this.applyToneMapping();
    };
    this.app.on('sky_islands:post_fx_params', this._onParams);
    this.on('destroy', () => {
      this.app.off('sky_islands:post_fx_params', this._onParams);
    });
  }

  applyToneMapping() {
    const scene = this.app.scene;
    if (!scene) return;
    scene.toneMapping = TONEMAP_ACES;
    scene.gammaCorrection = GAMMA_SRGB;
    scene.exposure = this.exposure * this.fade;
    if (scene.fog) {
      scene.fogDensity = this.fogDensity;
    }
  }

  getQualityConfig() {
    const idx = Math.max(0, Math.min(SKY_ISLANDS_QUALITY_TIERS.length - 1, this.qualityTier | 0));
    return SKY_ISLANDS_QUALITY_TIERS[idx];
  }
}
