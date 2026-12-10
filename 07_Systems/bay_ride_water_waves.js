import { Script, Vec3 } from 'playcanvas';

/**
 * Coastal Gerstner wave spectrum and surface query system for Bay Ride.
 * Provides deterministic wave elevation and surface normal sampling for boats, buoys, and wakes.
 */
export class BayRideWaterWaves extends Script {
  static scriptName = 'bayRideWaterWaves';

  /** @attribute */
  meanSeaLevel = -3.0;

  /** @attribute */
  waveScale = 1.0;

  /** @attribute */
  swellSpeed = 1.0;

  _time = 0;

  // Four-component coastal wave spectrum: [dirX, dirZ, wavelength, amplitude, steepness]
  static SPECTRUM = [
    [0.86, 0.51, 24.0, 0.24, 0.42],
    [0.52, -0.85, 13.5, 0.14, 0.36],
    [-0.78, 0.62, 7.2, 0.065, 0.28],
    [0.24, 0.97, 3.8, 0.028, 0.22],
  ];

  update(dt) {
    this._time += dt * this.swellSpeed;
  }

  get elapsedTime() {
    return this._time;
  }

  /**
   * Sample wave surface height at world (x, z) at time t (defaults to internal elapsedTime).
   */
  sampleHeight(x, z, t = this._time) {
    let y = this.meanSeaLevel;
    const scale = this.waveScale;
    for (let i = 0; i < BayRideWaterWaves.SPECTRUM.length; i++) {
      const [dx, dz, len, amp] = BayRideWaterWaves.SPECTRUM[i];
      const k = (Math.PI * 2) / len;
      const c = Math.sqrt(9.81 / k);
      const phase = k * (dx * x + dz * z - c * t);
      y += amp * scale * Math.sin(phase);
    }
    return y;
  }

  /**
   * Sample wave surface normal at world (x, z) into `out`.
   */
  sampleNormal(x, z, t = this._time, out = new Vec3()) {
    let nx = 0;
    let ny = 1;
    let nz = 0;
    const scale = this.waveScale;
    for (let i = 0; i < BayRideWaterWaves.SPECTRUM.length; i++) {
      const [dx, dz, len, amp, steep] = BayRideWaterWaves.SPECTRUM[i];
      const k = (Math.PI * 2) / len;
      const c = Math.sqrt(9.81 / k);
      const phase = k * (dx * x + dz * z - c * t);
      const wa = k * amp * scale;
      const cosP = Math.cos(phase);
      const sinP = Math.sin(phase);
      nx -= dx * wa * cosP;
      nz -= dz * wa * cosP;
      ny -= steep * wa * sinP;
    }
    return out.set(nx, Math.max(0.15, ny), nz).normalize();
  }
}
