import { Script, Vec3 } from 'playcanvas';

/**
 * Calm tropical lagoon swell spectrum for buoyancy, waterline checks, and surface splashes.
 */
export class CoralReefWaves extends Script {
  static scriptName = 'coralReefWaves';

  /** @attribute */
  meanWaterLevel = 0.0;

  /** @attribute */
  waveScale = 1.0;

  /** @attribute */
  timeScale = 1.0;

  _time = 0;

  static WAVES = [
    [0.96, 0.28, 13.0, 0.055, 0.0],
    [0.2, 0.98, 7.1, 0.036, 1.7],
    [-0.72, 0.69, 3.7, 0.018, 4.2],
    [0.86, -0.51, 2.15, 0.009, 2.6],
  ].map(([x, z, len, amp, p]) => {
    const l = Math.hypot(x, z);
    const k = (Math.PI * 2) / len;
    return { x: x / l, z: z / l, k, amp, w: Math.sqrt(9.81 * k), p };
  });

  update(dt) {
    this._time += dt * this.timeScale;
  }

  get elapsedTime() {
    return this._time;
  }

  waveHeight(x, z, t = this._time) {
    let h = this.meanWaterLevel;
    const scale = this.waveScale;
    for (let i = 0; i < CoralReefWaves.WAVES.length; i++) {
      const w = CoralReefWaves.WAVES[i];
      h += w.amp * scale * Math.sin((x * w.x + z * w.z) * w.k + t * w.w + w.p);
    }
    return h;
  }

  waveNormal(x, z, t = this._time, out = new Vec3()) {
    let dx = 0;
    let dz = 0;
    const scale = this.waveScale;
    for (let i = 0; i < CoralReefWaves.WAVES.length; i++) {
      const w = CoralReefWaves.WAVES[i];
      const ph = (x * w.x + z * w.z) * w.k + t * w.w + w.p;
      const c = Math.cos(ph) * w.amp * scale * w.k;
      dx += c * w.x;
      dz += c * w.z;
    }
    return out.set(-dx, 1, -dz).normalize();
  }
}
