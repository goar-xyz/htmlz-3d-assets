import { Script, Vec3, Quat, Color, StandardMaterial } from 'playcanvas';

/**
 * AABB rooftop collision and ledge-grab query world
 */
export class ParapetCollisionWorld extends Script {
  static scriptName = 'parapetCollisionWorld';
  initialize() {
    this.boxes = [];
  }
  addBox(min, max) {
    this.boxes.push({ min: new Vec3(min.x, min.y, min.z), max: new Vec3(max.x, max.y, max.z) });
  }
  pointInside(p) {
    return this.boxes.some(b => p.x >= b.min.x && p.x <= b.max.x && p.y >= b.min.y && p.y <= b.max.y && p.z >= b.min.z && p.z <= b.max.z);
  }
}
