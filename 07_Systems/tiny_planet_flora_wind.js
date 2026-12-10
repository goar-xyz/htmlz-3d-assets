import { Script, Vec3 } from 'playcanvas';

/**
 * Global spherical wind-sway controller for Tiny Planet flora.
 * Computes tangent-plane wind gusts and applies subtle sway to tagged foliage entities.
 */
export class TinyPlanetFloraWind extends Script {
  static scriptName = 'tinyPlanetFloraWind';

  /** @attribute */
  windStrength = 1.0;

  /** @attribute */
  gustFrequency = 1.35;

  /** @attribute */
  floraTag = 'wind_flora';

  _time = 0;

  update(dt) {
    this._time += dt;
    const entities = this.app.root.findByTag(this.floraTag);
    for (let i = 0; i < entities.length; i++) {
      const ent = entities[i];
      const phase = i * 0.73;
      const swayX = Math.sin(this._time * this.gustFrequency + phase) * 2.2 * this.windStrength;
      const swayZ = Math.cos(this._time * this.gustFrequency * 0.8 + phase) * 1.6 * this.windStrength;
      ent.setLocalEulerAngles(swayX, 0, swayZ);
    }
  }
}
