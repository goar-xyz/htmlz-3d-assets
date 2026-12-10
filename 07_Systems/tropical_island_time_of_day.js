import { Script, Color, Vec3, math } from 'playcanvas';

/**
 * Tropical solar & lunar ephemeris and directional lighting controller.
 */
export class TropicalIslandTimeOfDay extends Script {
  static scriptName = 'tropicalIslandTimeOfDay';

  hour = 9.5;
  daySpeed = 0.0; // hours per real second when advancing automatically
  latitudeDeg = 14;

  sunDir = new Vec3(0.4, 0.7, 0.5).normalize();
  moonDir = new Vec3(-0.4, -0.7, -0.5).normalize();
  nightFactor = 0;
  sunElevation = 0.7;

  _sunColor = new Color(1, 0.96, 0.88);
  _ambientColor = new Color(0.45, 0.62, 0.82);

  update(dt) {
    if (this.daySpeed !== 0) {
      this.hour = (this.hour + dt * this.daySpeed) % 24;
      if (this.hour < 0) this.hour += 24;
    }

    const lat = this.latitudeDeg * math.DEG_TO_RAD;
    const ha = ((this.hour - 12) / 12) * Math.PI;
    const decl = 12 * math.DEG_TO_RAD;

    const sinAlt = Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(ha);
    const alt = Math.asin(math.clamp(sinAlt, -1, 1));
    this.sunElevation = alt;

    const cosAz = (Math.sin(decl) - Math.sin(lat) * sinAlt) / Math.max(1e-4, Math.cos(lat) * Math.cos(alt));
    let az = Math.acos(math.clamp(cosAz, -1, 1));
    if (Math.sin(ha) > 0) az = 2 * Math.PI - az;

    this.sunDir.set(
      Math.cos(alt) * Math.sin(az),
      Math.sin(alt),
      Math.cos(alt) * Math.cos(az)
    ).normalize();
    this.moonDir.copy(this.sunDir).mulScalar(-1);

    this.nightFactor = math.smoothstep(-0.08, 0.06, -this.sunDir.y);

    const dayMix = math.smoothstep(-0.04, 0.25, this.sunDir.y);
    const warm = math.smoothstep(0.35, 0.0, Math.abs(this.sunDir.y));
    this._sunColor.set(
      math.lerp(0.18, 1.0, dayMix),
      math.lerp(0.24, 0.94 - warm * 0.28, dayMix),
      math.lerp(0.42, 0.86 - warm * 0.45, dayMix)
    );
    this._ambientColor.set(
      math.lerp(0.06, 0.42, dayMix),
      math.lerp(0.09, 0.58, dayMix),
      math.lerp(0.16, 0.78, dayMix)
    );

    if (this.entity.light) {
      const dir = this.nightFactor > 0.6 ? this.moonDir : this.sunDir;
      this.entity.lookAt(
        this.entity.getPosition().x - dir.x,
        this.entity.getPosition().y - dir.y,
        this.entity.getPosition().z - dir.z
      );
      this.entity.light.color = this._sunColor;
      this.entity.light.intensity = this.nightFactor > 0.6 ? 0.35 : math.lerp(0.2, 2.2, dayMix);
    }

    if (this.app?.scene) {
      this.app.scene.ambientLight = this._ambientColor;
    }
  }
}
