import { Script, Vec3 } from 'playcanvas';

/**
 * Deterministic orbital fly-in and scenic camera controller for Tiny Planet.
 * Smoothly orbits the planet and can be toggled for showcase previews.
 */
export class TinyPlanetCinematicCamera extends Script {
  static scriptName = 'tinyPlanetCinematicCamera';

  /** @attribute */
  orbitRadius = 96.0;

  /** @attribute */
  angularSpeed = 0.08;

  /** @attribute */
  active = false;

  _angle = 0;

  update(dt) {
    if (!this.active) return;
    this._angle += this.angularSpeed * dt;
    const x = Math.cos(this._angle) * this.orbitRadius;
    const z = Math.sin(this._angle) * this.orbitRadius;
    const y = Math.sin(this._angle * 0.5) * 28.0 + 18.0;
    this.entity.setPosition(x, y, z);
    this.entity.lookAt(Vec3.ZERO, Vec3.UP);
  }
}
