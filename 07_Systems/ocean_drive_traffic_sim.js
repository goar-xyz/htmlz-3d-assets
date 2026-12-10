import { Script } from 'playcanvas';
import { OCEAN_DRIVE_LAYOUT, roadHeight } from './ocean_drive_world_layout.js';

export const SIGNAL_CYCLE = { green: 22, yellow: 3.5, red: 14.5 };
export const SIGNAL_PERIOD = SIGNAL_CYCLE.green + SIGNAL_CYCLE.yellow + SIGNAL_CYCLE.red;

export function getSignalState(t) {
  const m = ((t % SIGNAL_PERIOD) + SIGNAL_PERIOD) % SIGNAL_PERIOD;
  if (m < SIGNAL_CYCLE.green) return 'green';
  if (m < SIGNAL_CYCLE.green + SIGNAL_CYCLE.yellow) return 'yellow';
  return 'red';
}

export class OceanDriveTrafficSim extends Script {
  static scriptName = 'oceanDriveTrafficSim';

  /** @attribute */
  desiredSpeed = 11.5;
  /** @attribute */
  endZ = 460;

  initialize() {
    this.time = 0;
    this.agents = [];
  }

  registerAgent(entity, { dir = 1, z = 0, len = 4.8 } = {}) {
    const laneX = OCEAN_DRIVE_LAYOUT.lanes.centerX + (dir > 0 ? -1.75 : 1.75);
    this.agents.push({ entity, dir, x: laneX, z, speed: this.desiredSpeed * 0.7, len });
  }

  update(dt) {
    const cdt = Math.min(dt, 0.05);
    this.time += cdt;
    const sig = getSignalState(this.time);
    const sigZ = -190;

    for (const a of this.agents) {
      let gap = 120;
      let leadSpeed = this.desiredSpeed;

      for (const b of this.agents) {
        if (b === a || b.dir !== a.dir) continue;
        const dz = (b.z - a.z) * a.dir;
        if (dz > 0 && dz - b.len < gap) {
          gap = Math.max(0.5, dz - b.len);
          leadSpeed = b.speed;
        }
      }

      if (sig !== 'green') {
        const stopDz = (sigZ - a.dir * 3.5 - a.z) * a.dir;
        if (stopDz > 0 && stopDz < gap) {
          gap = stopDz;
          leadSpeed = 0;
        }
      }

      // IDM acceleration
      const sStar = 2.4 + Math.max(0, a.speed * 1.5 + (a.speed * (a.speed - leadSpeed)) / (2 * Math.sqrt(1.0 * 1.8)));
      const acc = 1.0 * (1 - Math.pow(a.speed / this.desiredSpeed, 4) - Math.pow(sStar / Math.max(0.4, gap), 2));
      a.speed = Math.max(0, Math.min(this.desiredSpeed * 1.1, a.speed + acc * cdt));
      a.z += a.dir * a.speed * cdt;

      if (a.z * a.dir > this.endZ) {
        a.z = -this.endZ * a.dir;
      }

      if (a.entity) {
        a.entity.setPosition(a.x, roadHeight(a.x), a.z);
        a.entity.setEulerAngles(0, a.dir > 0 ? 180 : 0, 0);
      }
    }
  }
}
