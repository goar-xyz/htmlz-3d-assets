import { Script, Vec3, math } from 'playcanvas';

/**
 * Mounted rider animation and head-look controller for Valley Ride.
 * Syncs rider saddle position/animation speed to the horse mount and clamps head yaw.
 */
export class ValleyRideRiderController extends Script {
  static scriptName = 'valleyRideRiderController';

  /** @attribute */
  saddleBoneName = 'spine2';

  /** @attribute */
  headBoneName = 'head';

  /** @attribute */
  maxLookYawDeg = 105;

  /** @attribute */
  eyeOffsetY = 0.22;

  _saddleNode = null;
  _headNode = null;
  _eyePos = new Vec3();

  initialize() {
    if (this.entity.parent) {
      this._saddleNode = this.entity.parent.findByName(this.saddleBoneName);
    }
    this._headNode = this.entity.findByName(this.headBoneName);
  }

  getEyeWorldPosition(out = this._eyePos) {
    if (this._headNode) {
      out.copy(this._headNode.getPosition());
      out.y += this.eyeOffsetY;
      return out;
    }
    out.copy(this.entity.getPosition());
    out.y += 1.65;
    return out;
  }

  syncWithHorse(horseSpeed, lookYawRad, lookPitchRad) {
    if (this.entity.anim) {
      this.entity.anim.speed = Math.max(0.25, Math.abs(horseSpeed) / 10.0);
    }
    if (this._headNode) {
      const maxRad = this.maxLookYawDeg * math.DEG_TO_RAD;
      const clampedYaw = math.clamp(lookYawRad, -maxRad, maxRad) * math.RAD_TO_DEG;
      const clampedPitch = math.clamp(lookPitchRad, -0.7, 0.7) * math.RAD_TO_DEG;
      this._headNode.setLocalEulerAngles(clampedPitch, clampedYaw, 0);
    }
  }
}
