import { Script, math } from 'playcanvas';

/**
 * Dynamic weather state controller (clear, overcast, rain, wind gusts, surface wetness)
 * for Valley Ride.
 */
export class ValleyRideWeather extends Script {
  static scriptName = 'valleyRideWeather';

  /** @attribute */
  state = 'clear'; // 'clear' | 'overcast' | 'rain'

  /** @attribute */
  transitionSpeed = 0.25;

  overcast = 0;
  rain = 0;
  wetness = 0;
  windStrength = 0.35;
  windGust = 0;
  _time = 0;

  setWeather(nextState) {
    this.state = nextState;
  }

  update(dt) {
    this._time += dt;
    const targetOvercast = this.state === 'clear' ? 0 : this.state === 'overcast' ? 0.65 : 0.92;
    const targetRain = this.state === 'rain' ? 1.0 : 0.0;
    const targetWet = this.state === 'rain' ? 1.0 : 0.0;

    const k = 1 - Math.exp(-dt * this.transitionSpeed);
    this.overcast = math.lerp(this.overcast, targetOvercast, k);
    this.rain = math.lerp(this.rain, targetRain, k);
    this.wetness = math.lerp(this.wetness, targetWet, k * 0.6);

    const baseWind = 0.28 + this.overcast * 0.45;
    this.windGust = Math.max(0, Math.sin(this._time * 0.7) * Math.sin(this._time * 1.9)) * (0.4 + this.rain * 0.6);
    this.windStrength = baseWind + this.windGust * 0.5;
  }
}
