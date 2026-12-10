import { Script, Vec3 } from 'playcanvas';

/**
 * Multi-component Gerstner ocean wave simulator for Tropical Island.
 * Provides real-time surface height and normal queries for boats, swimmers, and surf.
 */
export class TropicalIslandOceanSim extends Script {
  static scriptName = 'tropicalIslandOceanSim';

  time = 0;
  seaLevel = 0;

  _waves = [
    { dx: 0.85, dz: 0.52, amp: 0.22, len: 28.0, speed: 1.35, steep: 0.45 },
    { dx: 0.42, dz: 0.91, amp: 0.14, len: 16.5, speed: 1.65, steep: 0.4 },
    { dx: -0.6, dz: 0.8, amp: 0.08, len: 9.2, speed: 2.1, steep: 0.35 },
    { dx: 0.95, dz: -0.31, amp: 0.05, len: 5.4, speed: 2.5, steep: 0.3 },
  ];

  update(dt) {
    this.time += dt;
  }

  sampleHeight(x, z) {
    let y = this.seaLevel;
    for (const w of this._waves) {
      const k = (Math.PI * 2) / w.len;
      const phase = k * (w.dx * x + w.dz * z) - w.speed * this.time;
      y += w.amp * Math.sin(phase);
    }
    return y;
  }

  sampleDisplacement(x, z, out = new Vec3()) {
    let dx = 0, dy = this.seaLevel, dz = 0;
    for (const w of this._waves) {
      const k = (Math.PI * 2) / w.len;
      const phase = k * (w.dx * x + w.dz * z) - w.speed * this.time;
      const c = Math.cos(phase);
      const s = Math.sin(phase);
      dx += w.steep * w.amp * w.dx * c;
      dz += w.steep * w.amp * w.dz * c;
      dy += w.amp * s;
    }
    out.set(dx, dy, dz);
    return out;
  }

  sampleNormal(x, z, out = new Vec3()) {
    let nx = 0, ny = 1, nz = 0;
    for (const w of this._waves) {
      const k = (Math.PI * 2) / w.len;
      const phase = k * (w.dx * x + w.dz * z) - w.speed * this.time;
      const c = Math.cos(phase);
      nx -= w.dx * k * w.amp * c;
      nz -= w.dz * k * w.amp * c;
    }
    out.set(nx, ny, nz).normalize();
    return out;
  }
}
