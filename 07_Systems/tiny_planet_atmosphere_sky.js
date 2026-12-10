import { Script, Vec3, Color } from 'playcanvas';

/**
 * Day/night solar cycle and atmospheric lighting controller for Tiny Planet.
 * Orbits the directional sun light, interpolates sky/fog/ambient tints across
 * golden afternoon, sunset, and starry night, and exposes normalized night factor.
 */
export class TinyPlanetAtmosphereSky extends Script {
  static scriptName = 'tinyPlanetAtmosphereSky';

  /** @attribute */
  dayLength = 300.0;

  /** @attribute */
  sunStartAngle = 0.95;

  /** @attribute */
  sunEntityName = 'SunLight';

  sunDir = new Vec3(0.5, 0.7, 0.5).normalize();
  nightFactor = 0.0;
  _elapsed = 0;
  _sunEntity = null;

  initialize() {
    this._sunEntity = this.app.root.findByName(this.sunEntityName);
    this._updateSun(0);
  }

  _updateSun(angle) {
    this.sunDir.set(Math.cos(angle), Math.sin(angle) * 0.75, Math.sin(angle) * 0.66).normalize();
    const elev = this.sunDir.y;
    this.nightFactor = Math.max(0, Math.min(1, (-elev + 0.12) / 0.35));

    if (this._sunEntity?.light) {
      const dayIntensity = Math.max(0.05, Math.min(1.6, (elev + 0.25) * 1.4));
      this._sunEntity.light.intensity = dayIntensity;
      const warm = Math.max(0, 1 - Math.abs(elev) * 3.5);
      this._sunEntity.light.color = new Color(
        1.0,
        0.92 - warm * 0.26,
        0.84 - warm * 0.44
      );
      this._sunEntity.lookAt(Vec3.ZERO);
      this._sunEntity.setPosition(this.sunDir.clone().mulScalar(200));
    }

    if (this.app.scene) {
      const amb = this.app.scene.ambientLight;
      const n = this.nightFactor;
      amb.set(
        0.28 * (1 - n) + 0.05 * n,
        0.34 * (1 - n) + 0.07 * n,
        0.42 * (1 - n) + 0.14 * n
      );
    }
  }

  update(dt) {
    this._elapsed += dt;
    const angle = this.sunStartAngle + (this._elapsed / Math.max(1, this.dayLength)) * Math.PI * 2;
    this._updateSun(angle);
  }
}
