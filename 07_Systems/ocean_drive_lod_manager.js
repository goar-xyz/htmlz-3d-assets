import { Script } from 'playcanvas';

export class OceanDriveLodManager extends Script {
  static scriptName = 'oceanDriveLodManager';

  /** @attribute */
  cameraEntity = null;
  /** @attribute */
  cullDistance = 360;

  initialize() {
    this.entries = [];
  }

  register(entity, maxDist = this.cullDistance) {
    this.entries.push({ entity, maxDistSq: maxDist * maxDist });
  }

  update() {
    if (!this.cameraEntity) return;
    const cp = this.cameraEntity.getPosition();
    for (const item of this.entries) {
      if (!item.entity) continue;
      const p = item.entity.getPosition();
      const dx = p.x - cp.x;
      const dz = p.z - cp.z;
      const visible = dx * dx + dz * dz <= item.maxDistSq;
      if (item.entity.enabled !== visible) {
        item.entity.enabled = visible;
      }
    }
  }
}
