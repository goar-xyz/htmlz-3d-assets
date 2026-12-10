import { Script, Vec3, Color, math } from 'playcanvas';

const LAT = (-16 * Math.PI) / 180;
const DECL = (14 * Math.PI) / 180;
const MOON_DECL = (6 * Math.PI) / 180;
const MOON_LAG = -1.2;

function celestial(hourAngle, decl, out) {
  const sinEl = Math.sin(LAT) * Math.sin(decl) + Math.cos(LAT) * Math.cos(decl) * Math.cos(hourAngle);
  const el = Math.asin(math.clamp(sinEl, -1, 1));
  const az = Math.atan2(
    -Math.sin(hourAngle) * Math.cos(decl),
    Math.cos(LAT) * Math.sin(decl) - Math.sin(LAT) * Math.cos(decl) * Math.cos(hourAngle),
  );
  return out.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
}

/**
 * Tropical 16S sun/moon ephemeris, directional light driver, and adaptive exposure
 * for Valley Ride. Supports smooth twilight-paced transitions via goTo(hour).
 */
export class ValleyRideTimeOfDay extends Script {
  static scriptName = 'valleyRideTimeOfDay';

  /** @attribute */
  hour = 16.95;

  /** @attribute */
  dayMinutes = 30;

  /** @attribute */
  frozen = true;

  /** @attribute */
  overcast = 0;

  sunDir = new Vec3();
  moonDir = new Vec3();
  night = 0;
  sunElevation = 0;
  exposure = 1;
  exposureTarget = 1;

  _sweep = null;
  _sunColor = new Color();

  get sweeping() {
    return this._sweep !== null;
  }

  setHour(h) {
    this.hour = ((h % 24) + 24) % 24;
    this._sweep = null;
    this._applyLighting(0);
  }

  goTo(h) {
    const to = ((h % 24) + 24) % 24;
    let by = to - this.hour;
    if (by > 12) by -= 24;
    if (by < -12) by += 24;
    if (Math.abs(by) < 1e-3) {
      this._sweep = null;
      return;
    }
    const N = 120;
    const w = new Float32Array(N + 1);
    const sun = new Vec3();
    for (let i = 0; i <= N; i++) {
      celestial(((this.hour + (by * i) / N - 12) / 24) * Math.PI * 2, DECL, sun);
      const el = Math.asin(sun.y);
      w[i] = 0.25 + Math.exp(-Math.pow((el + 0.03) / 0.11, 2)) * 3;
    }
    const at = new Float32Array(N + 1);
    for (let i = 1; i <= N; i++) at[i] = at[i - 1] + (w[i - 1] + w[i]) * 0.5;
    const sum = at[N] || 1;
    for (let i = 0; i <= N; i++) at[i] /= sum;
    this._sweep = { from: this.hour, by, t: 0, dur: Math.min(2.2, 0.55 + Math.abs(by) * 0.12), at };
  }

  update(dt) {
    if (this._sweep) {
      this._sweep.t += dt;
      const u = Math.min(1, this._sweep.t / this._sweep.dur);
      const s = u * u * (3 - 2 * u);
      const { at } = this._sweep;
      let idx = 0;
      while (idx < at.length - 1 && at[idx + 1] < s) idx++;
      const span = Math.max(1e-6, at[idx + 1] - at[idx]);
      const frac = (idx + (s - at[idx]) / span) / (at.length - 1);
      this.hour = ((this._sweep.from + this._sweep.by * frac) % 24 + 24) % 24;
      if (u >= 1) this._sweep = null;
    } else if (!this.frozen) {
      this.hour = (this.hour + (dt / (this.dayMinutes * 60)) * 24) % 24;
    }
    this._applyLighting(dt);
  }

  _applyLighting(dt) {
    const ha = ((this.hour - 12) / 24) * Math.PI * 2;
    celestial(ha, DECL, this.sunDir);
    celestial(ha + MOON_LAG, MOON_DECL, this.moonDir);

    this.sunElevation = Math.asin(math.clamp(this.sunDir.y, -1, 1));
    const dayW = math.smoothstep(-0.08, 0.14, this.sunDir.y);
    this.night = 1 - dayW;

    const useDir = this.sunDir.y > -0.04 ? this.sunDir : this.moonDir;
    const sunWarm = math.smoothstep(0.0, 0.35, this.sunDir.y);
    if (this.sunDir.y > -0.04) {
      this._sunColor.set(
        math.lerp(1.0, 1.0, sunWarm),
        math.lerp(0.52, 0.95, sunWarm),
        math.lerp(0.24, 0.88, sunWarm),
      );
    } else {
      this._sunColor.set(0.45, 0.56, 0.82);
    }

    if (this.entity.light) {
      const clearMul = 1 - this.overcast * 0.65;
      this.entity.light.color = this._sunColor;
      this.entity.light.intensity = (this.sunDir.y > -0.04 ? math.lerp(0.5, 2.4, sunWarm) : 0.35) * clearMul;
    }
    this.entity.lookAt(
      this.entity.getPosition().x - useDir.x,
      this.entity.getPosition().y - useDir.y,
      this.entity.getPosition().z - useDir.z,
    );

    this.exposureTarget = math.lerp(1.05, 1.85, this.night);
    const alpha = dt > 0 ? 1 - Math.exp(-dt * 2.5) : 1;
    this.exposure = math.lerp(this.exposure, this.exposureTarget, alpha);
    if (this.app.scene) {
      this.app.scene.exposure = this.exposure;
    }
  }
}
