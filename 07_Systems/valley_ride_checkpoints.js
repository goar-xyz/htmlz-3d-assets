import { Script, Vec3, math } from 'playcanvas';

/**
 * Trail lantern checkpoint system for Valley Ride.
 * Manages checkpoint progression, flicker glow, and nearest-pair point light pooling.
 */
export class ValleyRideCheckpoints extends Script {
  static scriptName = 'valleyRideCheckpoints';

  /** @attribute */
  passRadius = 11;

  points = [];
  nextIndex = 0;
  passed = [];
  night = 0;

  _time = 0;
  _swell = [];
  _lights = [];

  setCheckpoints(pts) {
    this.points = pts.map(([x, z]) => ({ x, z }));
    this.passed = this.points.map(() => false);
    this._swell = this.points.map(() => 0);
    this.nextIndex = 0;
  }

  registerLights(lightEntities) {
    this._lights = lightEntities || [];
  }

  reset() {
    this.passed = this.points.map(() => false);
    this._swell = this.points.map(() => 0);
    this.nextIndex = 0;
  }

  updateCheckpoints(dt, riderPos, onPass) {
    this._time += dt;
    for (let i = 0; i < this.points.length; i++) {
      if (this._swell[i] > 0) this._swell[i] = Math.max(0, this._swell[i] - dt * 0.8);
      if (i === this.nextIndex) {
        const d = Math.hypot(riderPos.x - this.points[i].x, riderPos.z - this.points[i].z);
        if (d <= this.passRadius) {
          this.passed[i] = true;
          this._swell[i] = 1.0;
          this.nextIndex++;
          onPass?.(i, this.nextIndex, this.points.length);
        }
      }
    }

    // Update pooled point light intensity for night visibility
    const lightIntensity = math.smoothstep(0.15, 0.85, this.night) * 3.2;
    for (let l = 0; l < this._lights.length; l++) {
      const ent = this._lights[l];
      if (ent && ent.light) {
        const flicker = 0.9 + Math.sin(this._time * 6.3 + l * 2.1) * 0.08;
        ent.light.intensity = lightIntensity * flicker;
      }
    }
  }
}
