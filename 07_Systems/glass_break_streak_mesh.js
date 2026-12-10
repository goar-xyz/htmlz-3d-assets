import { Script, Vec3 } from 'playcanvas';

/**
 * Axis-aligned billboard streak helper for high-velocity tracers and glass glint trails.
 */
export class GlassBreakStreakMesh extends Script {
  static scriptName = 'glassBreakStreakMesh';

  width = 0.0025;
  tail = new Vec3();
  head = new Vec3();

  setEndpoints(a, b) {
    this.tail.copy(a);
    this.head.copy(b);
    this.entity.setPosition(a);
    this.entity.lookAt(b);
    this.entity.setLocalScale(this.width, this.width, Math.max(0.001, a.distance(b)));
  }
}
