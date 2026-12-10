import { Script, SHADOW_PCF3 } from 'playcanvas';

export const LAYER_SHADOW = 1;
export const LAYER_REFLECT = 2;

export class BalloonRideLightPasses extends Script {
  static scriptName = 'balloonRideLightPasses';

  sunEntity = null;
  shadowResolution = 2048;
  shadowDistance = 600;

  initialize() {
    if (this.sunEntity?.light) {
      const l = this.sunEntity.light;
      l.castShadows = true;
      l.shadowResolution = this.shadowResolution;
      l.shadowDistance = this.shadowDistance;
      l.shadowType = SHADOW_PCF3;
      l.shadowBias = 0.05;
      l.normalOffsetBias = 0.02;
    }
    this.app.fire('balloon_ride:light_passes_ready', {
      shadowResolution: this.shadowResolution,
      shadowDistance: this.shadowDistance,
    });
  }
}
