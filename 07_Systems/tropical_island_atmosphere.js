import { Script, Color, FOG_EXP2, math } from 'playcanvas';

/**
 * Synchronizes PlayCanvas scene fog, sky exposure, and atmospheric haze with time-of-day and weather.
 */
export class TropicalIslandAtmosphere extends Script {
  static scriptName = 'tropicalIslandAtmosphere';

  baseExposure = 1.1;
  _fogColor = new Color(0.65, 0.78, 0.88);

  initialize() {
    this.timeOfDayEntity = null;
    this.weatherEntity = null;
  }

  update() {
    const tod = this.timeOfDayEntity?.script?.tropicalIslandTimeOfDay;
    const wx = this.weatherEntity?.script?.tropicalIslandWeather;
    const night = tod ? tod.nightFactor : 0;
    const rain = wx ? wx.rainIntensity : 0;
    const flash = wx ? wx.lightningFlash : 0;

    if (!this.app?.scene) return;
    const scene = this.app.scene;

    const r = math.lerp(0.66, 0.04, night) * (1 - rain * 0.25) + flash * 0.35;
    const g = math.lerp(0.78, 0.06, night) * (1 - rain * 0.22) + flash * 0.38;
    const b = math.lerp(0.89, 0.11, night) * (1 - rain * 0.18) + flash * 0.45;
    this._fogColor.set(r, g, b);

    scene.fog.type = FOG_EXP2;
    scene.fog.color = this._fogColor;
    scene.fog.density = math.lerp(0.00028, 0.0014, rain) + night * 0.00015;
    scene.exposure = this.baseExposure * math.lerp(1.0, 0.62, night) + flash * 0.6;
  }
}
