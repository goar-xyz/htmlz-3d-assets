import { Script } from 'playcanvas';
import { groundHeight } from './ocean_drive_world_layout.js';

export const OCEAN_DRIVE_DESTINATIONS = [
  { id: 'strip_south', label: 'South Strip', x: -18, z: 40, yaw: 0 },
  { id: 'hotel_row', label: 'Art Deco Row', x: -26, z: -20, yaw: 20 },
  { id: 'promenade', label: 'Beach Promenade', x: 0, z: 0, yaw: 0 },
  { id: 'lifeguard_tower', label: 'Lifeguard Tower', x: 42, z: 5, yaw: -90 },
  { id: 'shoreline', label: 'Shoreline', x: 78, z: 12, yaw: -90 },
];

export class OceanDriveFastTravel extends Script {
  static scriptName = 'oceanDriveFastTravel';

  /** @attribute */
  target = null;

  teleportTo(id) {
    const dest = OCEAN_DRIVE_DESTINATIONS.find((d) => d.id === id) || OCEAN_DRIVE_DESTINATIONS[0];
    const ent = this.target || this.entity;
    const y = groundHeight(dest.x, dest.z);
    ent.setPosition(dest.x, y, dest.z);
    ent.setEulerAngles(0, dest.yaw, 0);
    const sim = ent.script?.oceanDriveVehicleSim;
    if (sim) {
      sim.pos.set(dest.x, y, dest.z);
      sim.yaw = (dest.yaw * Math.PI) / 180;
      sim.speed = 0;
    }
    return dest;
  }

  listDestinations() {
    return OCEAN_DRIVE_DESTINATIONS;
  }
}
