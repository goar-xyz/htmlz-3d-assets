import { Script, math } from 'playcanvas';

/**
 * Tropical trade-wind, cloud cover, rain intensity, wetness, and lightning state machine.
 */
export class TropicalIslandWeather extends Script {
  static scriptName = 'tropicalIslandWeather';

  windSpeed = 5.5;
  windDirRad = 1.1;
  cloudCoverage = 0.42;
  rainIntensity = 0.0;
  targetRain = 0.0;
  wetness = 0.0;
  lightningFlash = 0.0;

  _nextStormCheck = 25;
  _nextFlash = 8;

  setWeatherPreset(preset) {
    if (preset === 'clear') {
      this.targetRain = 0.0;
      this.cloudCoverage = 0.25;
      this.windSpeed = 4.5;
    } else if (preset === 'trade') {
      this.targetRain = 0.0;
      this.cloudCoverage = 0.44;
      this.windSpeed = 6.2;
    } else if (preset === 'squall') {
      this.targetRain = 0.85;
      this.cloudCoverage = 0.92;
      this.windSpeed = 12.5;
    }
  }

  update(dt) {
    this._nextStormCheck -= dt;
    if (this._nextStormCheck <= 0) {
      this._nextStormCheck = 35 + Math.random() * 40;
      if (Math.random() < 0.28) {
        this.setWeatherPreset('squall');
      } else {
        this.setWeatherPreset('trade');
      }
    }

    this.rainIntensity += (this.targetRain - this.rainIntensity) * Math.min(1, dt * 0.25);

    if (this.rainIntensity > 0.05) {
      this.wetness = Math.min(1, this.wetness + dt * 0.08 * this.rainIntensity);
    } else {
      this.wetness = Math.max(0, this.wetness - dt * 0.025);
    }

    if (this.rainIntensity > 0.6) {
      this._nextFlash -= dt;
      if (this._nextFlash <= 0) {
        this._nextFlash = 6 + Math.random() * 14;
        this.lightningFlash = 1.0;
      }
    }
    this.lightningFlash = Math.max(0, this.lightningFlash - dt * 4.5);

    this.cloudCoverage = math.clamp(this.cloudCoverage, 0.05, 1.0);
  }
}
