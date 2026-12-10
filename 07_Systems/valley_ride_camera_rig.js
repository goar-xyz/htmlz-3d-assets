import { Script, Vec3, Quat, math } from 'playcanvas';

/**
 * Multi-mode camera rig for Valley Ride:
 * - first: rider eye view with subtle gait bobbing
 * - cinematic: smooth third-person chase camera behind the horse
 * - orbit: orbital inspection camera
 * - free: fly camera for photo mode
 */
export class ValleyRideCameraRig extends Script {
  static scriptName = 'valleyRideCameraRig';

  /** @attribute */
  mode = 'first'; // 'first' | 'cinematic' | 'orbit' | 'free'

  /** @attribute */
  followDist = 5.2;

  /** @attribute */
  baseFov = 60;

  /** @attribute */
  bobAmount = 0.6;

  yaw = 0;
  pitch = 0.08;
  targetPos = new Vec3();
  endFocus = null;

  _smoothPos = new Vec3();
  _lookTarget = new Vec3();
  _flyVel = new Vec3();
  _init = false;

  setMode(mode) {
    this.mode = mode;
    if (this.entity.camera) {
      this.entity.camera.fov = mode === 'cinematic' ? 56 : this.baseFov;
    }
  }

  updateCamera(dt, horsePos, horseYaw, eyePos, intent, heightfield) {
    if (!this._init) {
      this._smoothPos.copy(horsePos);
      this._init = true;
    }

    if (this.endFocus) {
      const fx = this.endFocus.x;
      const fz = this.endFocus.z;
      const midX = (horsePos.x + fx) * 0.5;
      const midZ = (horsePos.z + fz) * 0.5;
      const camX = midX - Math.sin(horseYaw + 0.6) * 6.5;
      const camZ = midZ - Math.cos(horseYaw + 0.6) * 6.5;
      const groundY = heightfield ? heightfield.height(camX, camZ) : horsePos.y;
      const desired = new Vec3(camX, Math.max(groundY + 1.4, horsePos.y + 2.1), camZ);
      this._smoothPos.lerp(this._smoothPos, desired, 1 - Math.exp(-dt * 2.5));
      this.entity.setPosition(this._smoothPos);
      this.entity.lookAt(midX, horsePos.y + 1.1, midZ);
      return;
    }

    if (this.mode === 'free') {
      this.yaw -= intent.lookX;
      this.pitch = math.clamp(this.pitch - intent.lookY, -1.4, 1.4);
      const speed = intent.sprint ? 28 : 10;
      const fwd = new Vec3(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
      const right = new Vec3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      const move = new Vec3()
        .add(fwd.mulScalar(intent.moveY))
        .add(right.mulScalar(intent.moveX));
      move.y += intent.up;
      if (move.lengthSq() > 0) move.normalize().mulScalar(speed);
      this._flyVel.lerp(this._flyVel, move, 1 - Math.exp(-dt * 8));
      const p = this.entity.getPosition();
      this.entity.setPosition(p.x + this._flyVel.x * dt, p.y + this._flyVel.y * dt, p.z + this._flyVel.z * dt);
      this.entity.setEulerAngles(this.pitch * math.RAD_TO_DEG, this.yaw * math.RAD_TO_DEG + 180, 0);
      return;
    }

    if (this.mode === 'orbit') {
      this.yaw -= intent.lookX;
      this.pitch = math.clamp(this.pitch - intent.lookY, -0.3, 1.2);
      this.followDist = math.clamp(this.followDist + intent.zoom * 0.5, 2.5, 25);
    }

    if (this.mode === 'first' && eyePos) {
      const yawWorld = horseYaw + this.yaw;
      this.entity.setPosition(eyePos);
      this._lookTarget.set(
        eyePos.x + Math.sin(yawWorld) * Math.cos(this.pitch) * 10,
        eyePos.y + Math.sin(this.pitch) * 10,
        eyePos.z + Math.cos(yawWorld) * Math.cos(this.pitch) * 10,
      );
      this.entity.lookAt(this._lookTarget);
      return;
    }

    // Cinematic chase camera
    const chaseYaw = horseYaw + this.yaw;
    const cx = horsePos.x - Math.sin(chaseYaw) * this.followDist * Math.cos(this.pitch);
    const cz = horsePos.z - Math.cos(chaseYaw) * this.followDist * Math.cos(this.pitch);
    const ground = heightfield ? heightfield.height(cx, cz) : horsePos.y;
    const cy = Math.max(ground + 0.65, horsePos.y + 1.55 + Math.sin(this.pitch) * this.followDist);
    const targetCam = new Vec3(cx, cy, cz);
    this._smoothPos.lerp(this._smoothPos, targetCam, 1 - Math.exp(-dt * 7));
    this.entity.setPosition(this._smoothPos);
    this.entity.lookAt(horsePos.x, horsePos.y + 1.35, horsePos.z);
  }
}
