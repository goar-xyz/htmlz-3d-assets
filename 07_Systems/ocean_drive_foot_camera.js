import { Script, Vec3 } from 'playcanvas';

export class OceanDriveFootCamera extends Script {
  static scriptName = 'oceanDriveFootCamera';

  /** @attribute */
  target = null;
  /** @attribute */
  armLength = 3.0;
  /** @attribute */
  height = 1.45;
  /** @attribute */
  pitch = -6;
  /** @attribute */
  yaw = 0;

  initialize() {
    this._look = new Vec3();
    this._pos = new Vec3();
    this._onMouseMove = (e) => {
      if (typeof document !== 'undefined' && document.pointerLockElement) {
        this.yaw -= e.movementX * 0.18;
        this.pitch = Math.max(-55, Math.min(28, this.pitch - e.movementY * 0.14));
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('mousemove', this._onMouseMove);
    }
  }

  destroy() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('mousemove', this._onMouseMove);
    }
  }

  postUpdate() {
    if (!this.target) return;
    const walker = this.target.script?.oceanDriveWalkerController;
    if (walker) walker.heading = this.yaw;

    const p = this.target.getPosition();
    const yr = (this.yaw * Math.PI) / 180;
    const pr = (this.pitch * Math.PI) / 180;
    const hDist = Math.cos(pr) * this.armLength;
    const vDist = Math.sin(-pr) * this.armLength;

    this._pos.set(
      p.x + Math.sin(yr) * hDist,
      p.y + this.height + vDist,
      p.z + Math.cos(yr) * hDist
    );
    this.entity.setPosition(this._pos);
    this._look.set(p.x, p.y + 1.35, p.z);
    this.entity.lookAt(this._look);
  }
}
