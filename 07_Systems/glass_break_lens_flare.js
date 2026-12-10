import { Script, Vec3 } from 'playcanvas';

/**
 * Golden-hour sun lens flare intensity controller based on camera-to-sun alignment.
 */
export class GlassBreakLensFlare extends Script {
  static scriptName = 'glassBreakLensFlare';

  sunDir = new Vec3(-0.62, 0.16, -0.77).normalize();
  intensity = 0;

  update() {
    const cam = this.app.root.findByName('Camera');
    if (!cam) return;
    const dot = Math.max(0, cam.forward.dot(this.sunDir));
    this.intensity = Math.pow(dot, 12);
  }
}
