import { Script, Vec3, Color, math } from 'playcanvas';

/**
 * Sun directional light and underwater-to-air hemisphere ambient lighting controller for Coral Reef.
 * Snaps shadow box to whole texels around the swimmer to eliminate shadow edge crawl.
 */
export class CoralReefLights extends Script {
  static scriptName = 'coralReefLights';

  /** @attribute */
  shadowExtent = 22.0;

  /** @attribute */
  shadowMapSize = 2048;

  _sunDirAir = new Vec3(0.44, 0.87, 0.2).normalize();
  _sunDirWater = new Vec3(0.32, 0.93, 0.14).normalize();
  _underSky = new Color(0.706, 0.863, 0.949);
  _airSky = new Color(0.725, 0.831, 0.961);
  _ambient = new Color();
  _dir = new Vec3();
  _forward = new Vec3();
  _camera = null;

  initialize() {
    this._camera = this.app.root.findByName('Camera') || null;
    if (this.entity.light) {
      this.entity.light.shadowResolution = this.shadowMapSize;
      this.entity.light.shadowDistance = this.shadowExtent * 2.5;
      this.entity.light.shadowBias = 0.05;
      this.entity.light.normalOffsetBias = 0.04;
    }
  }

  update() {
    if (!this._camera) return;
    const camPos = this._camera.getPosition();
    const air = math.smoothstep(camPos.y, -0.5, 0.35);

    this._dir.lerp(this._sunDirWater, this._sunDirAir, air).normalize();
    this._forward.copy(this._camera.forward);
    this._forward.y = 0;
    if (this._forward.lengthSq() > 1e-6) this._forward.normalize();

    const snap = ((this.shadowExtent * 2) / this.shadowMapSize) * 4;
    const tx = Math.round((camPos.x + this._forward.x * 11) / snap) * snap;
    const tz = Math.round((camPos.z + this._forward.z * 11) / snap) * snap;

    const target = new Vec3(tx, -5, tz);
    this.entity.setPosition(target.x + this._dir.x * 55, target.y + this._dir.y * 55, target.z + this._dir.z * 55);
    this.entity.lookAt(target);

    if (this.app.scene) {
      this._ambient.lerp(this._underSky, this._airSky, air);
      this.app.scene.ambientLight.copy(this._ambient);
    }
  }
}
