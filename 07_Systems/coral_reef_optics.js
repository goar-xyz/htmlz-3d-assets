import { Script, Color, FOG_EXP, math } from 'playcanvas';

/**
 * Underwater optical absorption, depth fog, and Snell's window transition controller for Coral Reef.
 */
export class CoralReefOptics extends Script {
  static scriptName = 'coralReefOptics';

  /** @attribute */
  underwaterFogDensity = 0.032;

  /** @attribute */
  airFogDensity = 0.0018;

  _shallowWater = new Color(0.051, 0.337, 0.486); // #0d567c
  _deepWater = new Color(0.031, 0.141, 0.220);    // #082438
  _airHorizon = new Color(0.765, 0.863, 0.937);   // #c3dcef
  _fogColor = new Color();
  _camera = null;

  initialize() {
    this._camera = this.app.root.findByName('Camera') || null;
    if (this.app.scene) {
      this.app.scene.fog = FOG_EXP;
    }
  }

  update() {
    if (!this._camera || !this.app.scene) return;
    const y = this._camera.getPosition().y;
    const air = math.smoothstep(y, -0.35, 0.18);
    const depth = math.clamp(-y / 14, 0, 1);

    this._fogColor.lerp(this._shallowWater, this._deepWater, depth);
    this._fogColor.lerp(this._fogColor, this._airHorizon, air);

    this.app.scene.fogColor.copy(this._fogColor);
    this.app.scene.fogDensity = math.lerp(this.underwaterFogDensity, this.airFogDensity, air);
  }
}
