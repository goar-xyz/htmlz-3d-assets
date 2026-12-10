import { Script } from 'playcanvas';

export const OCEAN_DRIVE_SURFACES = {
  asphalt: { grip: 1.0, drag: 0.015, bump: 0.002 },
  concrete: { grip: 0.95, drag: 0.018, bump: 0.003 },
  grass: { grip: 0.72, drag: 0.055, bump: 0.018 },
  sand: { grip: 0.56, drag: 0.095, bump: 0.025 },
  water: { grip: 0.35, drag: 0.24, bump: 0.03 },
};

export const OCEAN_DRIVE_VEHICLE_SPECS = {
  convertible: {
    label: 'Classic Convertible',
    maxSpeed: 34,
    accel: 12.5,
    brake: 22.0,
    reverseMax: 10.0,
    steerMax: 0.52,
    wheelbase: 2.85,
    wheelRadius: 0.34,
    mass: 1580,
    offroad: 0.55,
  },
  sedan: {
    label: 'Coastal Sedan',
    maxSpeed: 36,
    accel: 13.0,
    brake: 24.0,
    reverseMax: 11.0,
    steerMax: 0.50,
    wheelbase: 2.75,
    wheelRadius: 0.33,
    mass: 1450,
    offroad: 0.5,
  },
  suv: {
    label: 'Beach SUV',
    maxSpeed: 32,
    accel: 11.2,
    brake: 21.0,
    reverseMax: 10.0,
    steerMax: 0.48,
    wheelbase: 2.85,
    wheelRadius: 0.38,
    mass: 1950,
    offroad: 0.85,
  },
  atv: {
    label: 'Lifeguard ATV',
    maxSpeed: 24,
    accel: 14.0,
    brake: 18.0,
    reverseMax: 8.0,
    steerMax: 0.58,
    wheelbase: 1.25,
    wheelRadius: 0.31,
    mass: 340,
    offroad: 1.0,
  },
  bicycle: {
    label: 'Beach Cruiser',
    maxSpeed: 12.5,
    accel: 5.5,
    brake: 12.0,
    reverseMax: 3.0,
    steerMax: 0.62,
    wheelbase: 1.22,
    wheelRadius: 0.335,
    mass: 18,
    offroad: 0.65,
  },
};

export class OceanDriveVehicleSpecs extends Script {
  static scriptName = 'oceanDriveVehicleSpecs';

  /** @attribute */
  vehicleKind = 'convertible';

  getSpec(kind = this.vehicleKind) {
    return OCEAN_DRIVE_VEHICLE_SPECS[kind] || OCEAN_DRIVE_VEHICLE_SPECS.convertible;
  }

  getSurface(surfaceName) {
    return OCEAN_DRIVE_SURFACES[surfaceName] || OCEAN_DRIVE_SURFACES.asphalt;
  }
}
