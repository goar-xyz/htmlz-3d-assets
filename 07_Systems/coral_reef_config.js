import { Script, Vec3 } from 'playcanvas';

/**
 * Central configuration, quality tiers, and URL parameter flags for Coral Reef.
 */
export class CoralReefConfig extends Script {
  static scriptName = 'coralReefConfig';

  /** @attribute */
  waterLevel = 0.0;

  /** @attribute */
  qualityOverride = 'auto';

  /** @attribute */
  enableHud = true;

  sunDir = new Vec3(0.44, 0.87, 0.2).normalize();
  isTouch = false;
  flags = {};
  activeQuality = null;

  static QUALITY_TIERS = {
    high: {
      shadow: 2048,
      beamSteps: 28,
      snowCount: 5000,
      schoolScale: 1.0,
      causticSize: 1024,
      maxPixels: 2560 * 1440,
      lodNear: 10,
      lodMid: 24,
      density: 1.0,
      msaa: 4,
    },
    low: {
      shadow: 1024,
      beamSteps: 14,
      snowCount: 1800,
      schoolScale: 0.55,
      causticSize: 512,
      maxPixels: 1600 * 900,
      lodNear: 6,
      lodMid: 15,
      density: 0.6,
      msaa: 4,
    },
  };

  initialize() {
    const search = typeof location !== 'undefined' ? location.search : '';
    const q = new URLSearchParams(search);
    const hasMatchMedia = typeof matchMedia === 'function';
    this.isTouch = (hasMatchMedia && matchMedia('(pointer: coarse)').matches) || q.has('touch');

    this.flags = {
      hud: this.enableHud && q.get('hud') !== '0',
      cam: q.get('cam') || null,
      record: q.has('record'),
      debug: q.has('debug'),
      quality: q.get('q') || (this.qualityOverride !== 'auto' ? this.qualityOverride : null),
      show: q.get('show') || null,
    };

    const tier = this.pickQuality();
    this.activeQuality = CoralReefConfig.QUALITY_TIERS[tier];
  }

  pickQuality() {
    if (this.flags.quality === 'low') return 'low';
    if (this.flags.quality === 'high') return 'high';
    if (this.isTouch) return 'low';
    return 'high';
  }
}
