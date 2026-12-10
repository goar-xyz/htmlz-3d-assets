import { Script } from 'playcanvas';

export const QTIERS = [
  { name: 'high', dpr: 1.0, shadowResolution: 2048, bloom: true, motes: 180 },
  { name: 'medium', dpr: 0.85, shadowResolution: 1024, bloom: true, motes: 90 },
  { name: 'low', dpr: 0.7, shadowResolution: 512, bloom: false, motes: 0 },
];

export function createPerf(app, onTierChange) {
  let tierIdx = 0;
  let accumTime = 0;
  let frames = 0;
  let cooldown = 2.0;

  return {
    get tier() {
      return QTIERS[tierIdx];
    },
    update(dt) {
      if (cooldown > 0) {
        cooldown -= dt;
        return;
      }
      accumTime += dt;
      frames++;
      if (accumTime >= 1.5) {
        const fps = frames / accumTime;
        accumTime = 0;
        frames = 0;
        if (fps < 28 && tierIdx < QTIERS.length - 1) {
          tierIdx++;
          cooldown = 3.0;
          if (onTierChange) onTierChange(QTIERS[tierIdx]);
        } else if (fps > 55 && tierIdx > 0) {
          tierIdx--;
          cooldown = 4.0;
          if (onTierChange) onTierChange(QTIERS[tierIdx]);
        }
      }
    },
  };
}

export class SedonaSunsetPerfGovernorScript extends Script {
  static scriptName = 'sedonaSunsetPerfGovernor';
  initialize() {
    this.governor = createPerf(this.app, (tier) => {
      this.app?.fire('sedona:qualityTier', tier);
    });
  }
  update(dt) {
    if (this.governor) this.governor.update(dt);
  }
}
