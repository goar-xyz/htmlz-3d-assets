import { Script, Color, math } from 'playcanvas';

/**
 * Continuous coastal time-of-day cycle for Bay Ride.
 * Drives directional sun/moon lighting, ambient sky/fog colors, and lighthouse beam rotation.
 */
export class BayRideTimeOfDay extends Script {
  static scriptName = 'bayRideTimeOfDay';

  /** @attribute */
  timeHours = 10.5;

  /** @attribute */
  cycleSpeedHoursPerSec = 0.025;

  /** @attribute */
  paused = false;

  /** @attribute */
  sunEntityName = 'DirectionalLight';

  /** @attribute */
  lighthouseBeamName = 'LighthouseBeam';

  _sunEntity = null;
  _beamEntity = null;
  _sunColor = new Color();
  _fogColor = new Color();

  initialize() {
    this._sunEntity = this.app.root.findByName(this.sunEntityName);
    this._beamEntity = this.app.root.findByName(this.lighthouseBeamName);
  }

  update(dt) {
    if (!this.paused) {
      this.timeHours = (this.timeHours + dt * this.cycleSpeedHoursPerSec) % 24;
    }

    const dayAngle = ((this.timeHours - 6) / 24) * Math.PI * 2;
    const elevation = Math.sin(dayAngle);
    const isNight = elevation < -0.05;
    const duskFactor = math.clamp(1 - Math.abs(elevation) * 4.5, 0, 1);

    if (this._sunEntity?.light) {
      const pitchDeg = math.clamp(elevation * 72, -15, 78);
      const yawDeg = (dayAngle * math.RAD_TO_DEG) * 0.5 + 35;
      this._sunEntity.setEulerAngles(pitchDeg, yawDeg, 0);

      if (isNight) {
        this._sunColor.set(0.32, 0.42, 0.68);
        this._sunEntity.light.intensity = 0.35;
      } else {
        this._sunColor.lerp(new Color(1.0, 0.95, 0.86), new Color(1.0, 0.56, 0.32), duskFactor);
        this._sunEntity.light.intensity = math.lerp(0.55, 1.35, math.clamp(elevation, 0, 1));
      }
      this._sunEntity.light.color = this._sunColor;
    }

    if (this.app.scene) {
      if (isNight) {
        this._fogColor.set(0.06, 0.09, 0.16);
      } else {
        this._fogColor.lerp(new Color(0.68, 0.82, 0.92), new Color(0.92, 0.58, 0.44), duskFactor);
      }
      this.app.scene.fogColor = this._fogColor;
    }

    if (this._beamEntity) {
      this._beamEntity.enabled = isNight || duskFactor > 0.4;
      if (this._beamEntity.enabled) {
        this._beamEntity.rotate(0, dt * 42, 0);
      }
    }
  }
}
