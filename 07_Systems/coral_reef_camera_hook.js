import { Script, Vec3 } from 'playcanvas';

/**
 * Automated camera inspection hook exposing world-space framing controls on window.__coralReefCamera.
 */
export class CoralReefCameraHook extends Script {
  static scriptName = 'coralReefCameraHook';

  _lookTarget = new Vec3();

  initialize() {
    if (typeof window === 'undefined') return;
    window.__coralReefCamera = {
      setPose: (pos, target) => {
        if (Array.isArray(pos) && pos.length === 3) {
          this.entity.setPosition(pos[0], pos[1], pos[2]);
        }
        if (Array.isArray(target) && target.length === 3) {
          this._lookTarget.set(target[0], target[1], target[2]);
          this.entity.lookAt(this._lookTarget);
        }
      },
      getPose: () => {
        const p = this.entity.getPosition();
        const f = this.entity.forward;
        return {
          position: [p.x, p.y, p.z],
          forward: [f.x, f.y, f.z],
        };
      },
    };
  }

  onDestroy() {
    if (typeof window !== 'undefined' && window.__coralReefCamera) {
      delete window.__coralReefCamera;
    }
  }
}
