import { Script } from 'playcanvas';

export const OCEAN_DRIVE_LAYOUT = {
  worldZ: 2500,
  district: { zMin: -340, zMax: 340 },
  sidewalkW: { x0: -30, x1: -24 },
  parking: { x0: -24, x1: -21.5 },
  lanes: { x0: -21.5, x1: -14.5, centerX: -18 },
  sidewalkE: { x0: -14.5, x1: -10 },
  park: { x0: -10, x1: 12, promenadeX: 0, wallX: 12 },
  sand: { x0: 12, waterline: 90 },
  seaLevel: -1.0,
  curbHeight: 0.15,
  roadCrown: 0.09,
  crosswalkZ: -10,
  accessZs: [-30, 32, -322, -245, -134, 134, 245, 322],
  crossStreets: [-322, -245, -190, -134, -74, 74, 134, 245, 322],
  sun: { azimuthDeg: 100, elevationDeg: 7 },
};

export function roadHeight(x) {
  const hw = 5.5;
  const dx = (x - OCEAN_DRIVE_LAYOUT.lanes.centerX) / hw;
  return Math.max(0, 1 - dx * dx) * OCEAN_DRIVE_LAYOUT.roadCrown;
}

export function sandHeight(x) {
  if (x <= 12) return 0.15;
  const t = Math.min(1, Math.max(0, (x - 12) / (90 - 12)));
  return 0.15 * (1 - t) + OCEAN_DRIVE_LAYOUT.seaLevel * t;
}

export function promenadeX(z) {
  return OCEAN_DRIVE_LAYOUT.park.promenadeX + 2.6 * Math.sin(z / 19) + 1.2 * Math.sin(z / 7.3);
}

export function groundHeight(x, z) {
  if (x < -24) return OCEAN_DRIVE_LAYOUT.curbHeight;
  if (x < -14.5) return roadHeight(x);
  if (x < 12) return OCEAN_DRIVE_LAYOUT.curbHeight + 0.02 * Math.sin(z * 0.05);
  return sandHeight(x);
}

export class OceanDriveWorldLayout extends Script {
  static scriptName = 'oceanDriveWorldLayout';

  /** @attribute */
  seaLevel = OCEAN_DRIVE_LAYOUT.seaLevel;
  /** @attribute */
  curbHeight = OCEAN_DRIVE_LAYOUT.curbHeight;

  getGroundHeight(x, z) {
    return groundHeight(x, z);
  }

  getSurfaceType(x, y = 0) {
    if (x >= 84 || y <= this.seaLevel + 0.05) return 'water';
    if (x >= 12) return 'sand';
    if (x >= -10 && x < 12) return 'grass';
    if (x >= -24 && x < -14.5) return 'asphalt';
    return 'concrete';
  }
}
