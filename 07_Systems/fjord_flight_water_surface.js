import { Script, Vec2, Vec3 } from 'playcanvas';

/**
 * Procedural fjord water surface wave & wake controller for PlayCanvas.
 * Provides CPU-side wave height/normal queries for float buoyancy and animates
 * material texture offsets.
 */
export class FjordFlightWaterSurface extends Script {
  static scriptName = 'fjordFlightWaterSurface';

  waveAmplitude = 0.22;
  waveFrequency = 0.18;
  windSpeed = 1.4;

  initialize() {
    this._time = 0;
    this._uvOffset = new Vec2(0, 0);
  }

  sampleHeight(x, z, t = this._time) {
    const w1 = Math.sin(x * this.waveFrequency + t * this.windSpeed) * 0.55;
    const w2 = Math.cos(z * (this.waveFrequency * 1.37) - t * (this.windSpeed * 0.82)) * 0.45;
    const ripple = Math.sin((x + z) * 0.42 + t * 2.1) * 0.2;
    return (w1 + w2 + ripple) * this.waveAmplitude;
  }

  sampleNormal(x, z, out = new Vec3()) {
    const eps = 0.25;
    const hL = this.sampleHeight(x - eps, z);
    const hR = this.sampleHeight(x + eps, z);
    const hD = this.sampleHeight(x, z - eps);
    const hU = this.sampleHeight(x, z + eps);
    out.set(hL - hR, 2 * eps, hD - hU).normalize();
    return out;
  }

  update(dt) {
    this._time += dt;
    this._uvOffset.x = (this._uvOffset.x + dt * 0.015 * this.windSpeed) % 1;
    this._uvOffset.y = (this._uvOffset.y + dt * 0.011 * this.windSpeed) % 1;

    const render = this.entity.render;
    if (render && render.meshInstances) {
      for (const mi of render.meshInstances) {
        if (mi.material && mi.material.diffuseMapOffset) {
          mi.material.diffuseMapOffset.copy(this._uvOffset);
          mi.material.update();
        }
      }
    }
  }
}
