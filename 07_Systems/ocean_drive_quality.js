import { Script } from 'playcanvas';

export const QUALITY_TIERS = {
  low: { dprCap: 1.25, shadowSize: 1024, hotelFar: 260, trafficCount: 3, birdCount: 8 },
  medium: { dprCap: 1.5, shadowSize: 2048, hotelFar: 420, trafficCount: 6, birdCount: 16 },
  high: { dprCap: 2.0, shadowSize: 2048, hotelFar: 700, trafficCount: 10, birdCount: 28 },
};

export function detectQualityTier() {
  const isTouch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const cores = typeof navigator !== 'undefined' ? (navigator.hardwareConcurrency || 4) : 4;
  const mem = typeof navigator !== 'undefined' ? (navigator.deviceMemory || 4) : 4;
  if (isTouch && (cores <= 4 || mem <= 4)) return 'low';
  if (cores >= 8 && mem >= 8 && !isTouch) return 'high';
  return 'medium';
}

export class OceanDriveQuality extends Script {
  static scriptName = 'oceanDriveQuality';

  /** @attribute */
  tier = 'auto';

  initialize() {
    this.resolvedTier = this.tier === 'auto' ? detectQualityTier() : this.tier;
    this.settings = QUALITY_TIERS[this.resolvedTier] || QUALITY_TIERS.medium;
    if (this.app?.graphicsDevice) {
      const dpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;
      this.app.graphicsDevice.maxPixelRatio = Math.min(dpr, this.settings.dprCap);
    }
  }

  getSettings() {
    return this.settings;
  }
}
