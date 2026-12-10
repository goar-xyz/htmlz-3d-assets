import { Script, Vec3 } from 'playcanvas';

/**
 * Mountain river, waterfall cascade, and plunge pool query system for Tropical Island.
 */
export class TropicalIslandRiver extends Script {
  static scriptName = 'tropicalIslandRiver';

  poolCenter = new Vec3(165, 38.37, -49);
  poolRadius = 17.0;
  fallsLip = new Vec3(146, 58.94, -55.5);
  fallsBottom = new Vec3(158, 38.37, -50.5);
  flowTime = 0;

  update(dt) {
    this.flowTime += dt;
  }

  isInPlungePool(x, z) {
    const dx = x - this.poolCenter.x;
    const dz = z - this.poolCenter.z;
    return dx * dx + dz * dz <= this.poolRadius * this.poolRadius;
  }

  getWaterSurfaceY(x, z) {
    if (this.isInPlungePool(x, z)) {
      return this.poolCenter.y;
    }
    return null;
  }

  distanceToWaterfall(pos) {
    return Math.hypot(pos.x - this.fallsBottom.x, pos.y - this.fallsBottom.y, pos.z - this.fallsBottom.z);
  }
}
