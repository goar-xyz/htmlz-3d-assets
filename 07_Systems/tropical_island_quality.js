import { Script } from 'playcanvas';

/**
 * Adaptive render quality tier manager (pixel ratio and shadow distance) for Tropical Island.
 */
export class TropicalIslandQuality extends Script {
  static scriptName = 'tropicalIslandQuality';

  tier = 'high';
  maxPixelRatio = 2.0;

  initialize() {
    this.applyTier(this.tier);
  }

  applyTier(tier) {
    this.tier = tier;
    if (!this.app?.graphicsDevice) return;
    const dpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;
    const cap = tier === 'low' ? 1.0 : tier === 'medium' ? 1.5 : this.maxPixelRatio;
    this.app.graphicsDevice.maxPixelRatio = Math.min(dpr, cap);
  }
}
