import { Script, math } from 'playcanvas';

/**
 * Rotating dual-beam lighthouse beacon controller activated at dusk and night.
 */
export class TropicalIslandLighthouse extends Script {
  static scriptName = 'tropicalIslandLighthouse';

  rpm = 3.2;
  maxIntensity = 18.0;
  angleDeg = 0;

  initialize() {
    this.timeOfDayEntity = null;
    this.beamEntity = null;
    this.lampEntity = null;
  }

  update(dt) {
    const tod = this.timeOfDayEntity?.script?.tropicalIslandTimeOfDay;
    const night = tod ? tod.nightFactor : 1.0;
    const on = math.smoothstep(0.15, 0.55, night);

    this.angleDeg = (this.angleDeg + this.rpm * 6 * dt) % 360;
    if (this.beamEntity) {
      this.beamEntity.setLocalEulerAngles(0, this.angleDeg, 0);
      this.beamEntity.enabled = on > 0.02;
    }
    if (this.lampEntity?.light) {
      this.lampEntity.light.intensity = this.maxIntensity * on;
      this.lampEntity.enabled = on > 0.02;
    }
  }
}
