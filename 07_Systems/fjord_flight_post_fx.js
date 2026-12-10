import { Script, Color, math } from 'playcanvas';

const GOLDEN_TO_NIGHT = [
  { t: 0.0, sunEl: 11.0, sunInt: 2.2, fogDensity: 0.00022, sun: [1.0, 0.78, 0.51], fog: [0.85, 0.74, 0.62] },
  { t: 0.25, sunEl: 6.2, sunInt: 1.9, fogDensity: 0.00025, sun: [1.0, 0.67, 0.37], fog: [0.82, 0.62, 0.48] },
  { t: 0.5, sunEl: 1.8, sunInt: 1.3, fogDensity: 0.00028, sun: [1.0, 0.48, 0.20], fog: [0.64, 0.49, 0.48] },
  { t: 0.75, sunEl: -3.5, sunInt: 0.45, fogDensity: 0.00024, sun: [0.54, 0.56, 0.82], fog: [0.28, 0.30, 0.44] },
  { t: 1.0, sunEl: -7.5, sunInt: 0.25, fogDensity: 0.00020, sun: [0.48, 0.55, 0.78], fog: [0.14, 0.18, 0.31] },
];

/**
 * Atmosphere, time-of-day sun/fog progression, and exposure grading controller for PlayCanvas.
 */
export class FjordFlightPostFx extends Script {
  static scriptName = 'fjordFlightPostFx';

  timeOfDay = 0.08;
  cycleDuration = 0; // 0 holds static hour; >0 animates continuously
  sunLight = null;

  initialize() {
    this._sunColor = new Color();
    this._fogColor = new Color();
    this._applyTime(this.timeOfDay);
  }

  setTimeOfDay(t) {
    this.timeOfDay = math.clamp(t, 0, 1);
    this._applyTime(this.timeOfDay);
  }

  _applyTime(t) {
    let i = 0;
    while (i < GOLDEN_TO_NIGHT.length - 2 && t > GOLDEN_TO_NIGHT[i + 1].t) i++;
    const a = GOLDEN_TO_NIGHT[i];
    const b = GOLDEN_TO_NIGHT[i + 1];
    const f = math.clamp((t - a.t) / (b.t - a.t), 0, 1);

    const sunEl = math.lerp(a.sunEl, b.sunEl, f);
    const sunInt = math.lerp(a.sunInt, b.sunInt, f);
    const fogDensity = math.lerp(a.fogDensity, b.fogDensity, f);

    this._sunColor.set(
      math.lerp(a.sun[0], b.sun[0], f),
      math.lerp(a.sun[1], b.sun[1], f),
      math.lerp(a.sun[2], b.sun[2], f)
    );
    this._fogColor.set(
      math.lerp(a.fog[0], b.fog[0], f),
      math.lerp(a.fog[1], b.fog[1], f),
      math.lerp(a.fog[2], b.fog[2], f)
    );

    if (this.app && this.app.scene) {
      this.app.scene.fogColor.copy(this._fogColor);
      this.app.scene.fogDensity = fogDensity;
    }
    if (this.sunLight && this.sunLight.light) {
      this.sunLight.light.color.copy(this._sunColor);
      this.sunLight.light.intensity = sunInt;
      this.sunLight.setLocalEulerAngles(sunEl, 28, 0);
    }
  }

  update(dt) {
    if (this.cycleDuration > 0) {
      this.timeOfDay = (this.timeOfDay + dt / this.cycleDuration) % 1;
      this._applyTime(this.timeOfDay);
    }
  }
}
