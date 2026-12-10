import { Script } from 'playcanvas';
import { OCEAN_DRIVE_LAYOUT } from './ocean_drive_world_layout.js';

export class OceanDriveSurfSim extends Script {
  static scriptName = 'oceanDriveSurfSim';

  /** @attribute */
  swashAmplitude = 4.2;
  /** @attribute */
  wavePeriod = 7.5;

  initialize() {
    this.time = 0;
    this.swashX = OCEAN_DRIVE_LAYOUT.sand.waterline;
  }

  update(dt) {
    this.time += dt;
    const phase = (this.time / this.wavePeriod) * Math.PI * 2;
    const wave = Math.sin(phase) * 0.65 + Math.sin(phase * 0.5 + 1.1) * 0.35;
    this.swashX = OCEAN_DRIVE_LAYOUT.sand.waterline - wave * this.swashAmplitude;
  }

  getWaterDepth(x, y) {
    if (x < this.swashX - 2) return 0;
    return Math.max(0, OCEAN_DRIVE_LAYOUT.seaLevel - y + 0.15 * Math.sin(this.time * 1.4));
  }
}
