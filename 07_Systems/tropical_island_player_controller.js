import { Script, Vec3, math } from 'playcanvas';

/**
 * Third-person island explorer controller with walk, sprint, jump, and swimming states.
 */
export class TropicalIslandPlayerController extends Script {
  static scriptName = 'tropicalIslandPlayerController';

  walkSpeed = 2.6;
  runSpeed = 5.4;
  swimSpeed = 2.4;
  jumpSpeed = 6.2;
  gravity = -19.5;
  waterLevel = 0;

  velocity = new Vec3();
  grounded = true;
  swimming = false;
  wading = false;
  heading = 0;
  stridePhase = 0;

  _forward = new Vec3();
  _right = new Vec3();
  _moveDir = new Vec3();

  initialize() {
    this.inputEntity = null;
    this.cameraEntity = null;
    this.heightfield = null;
    this.colliders = null;
  }

  update(dt) {
    const step = Math.min(dt, 0.05);
    const input = this.inputEntity?.script?.tropicalIslandInput;
    const moveX = input ? input.moveX : 0;
    const moveY = input ? input.moveY : 0;
    const sprint = input ? input.sprint : false;
    const jump = input ? input.consumeJump() : false;

    const camYaw = this.cameraEntity?.script?.tropicalIslandCameraRig?.yaw ?? 0;
    const rad = camYaw * math.DEG_TO_RAD;
    this._forward.set(-Math.sin(rad), 0, -Math.cos(rad));
    this._right.set(Math.cos(rad), 0, -Math.sin(rad));

    this._moveDir.set(0, 0, 0);
    this._moveDir.addScaled(this._forward, moveY);
    this._moveDir.addScaled(this._right, moveX);
    const hasMove = this._moveDir.lengthSq() > 1e-4;
    if (hasMove) {
      this._moveDir.normalize();
      const targetHeading = Math.atan2(this._moveDir.x, this._moveDir.z) * math.RAD_TO_DEG;
      let diff = ((targetHeading - this.heading + 540) % 360) - 180;
      this.heading += diff * Math.min(1, step * 12);
    }

    const pos = this.entity.getPosition().clone();
    const groundY = this.heightfield ? this.heightfield.height(pos.x, pos.z) : 0;
    const depth = this.waterLevel - groundY;
    this.swimming = depth > 1.05 && pos.y <= this.waterLevel - 0.55;
    this.wading = !this.swimming && depth > 0.08 && pos.y <= this.waterLevel + 0.1;

    const speed = this.swimming ? this.swimSpeed : (sprint ? this.runSpeed : this.walkSpeed);
    const targetVx = hasMove ? this._moveDir.x * speed : 0;
    const targetVz = hasMove ? this._moveDir.z * speed : 0;
    const accel = this.grounded ? 14 : 6;
    this.velocity.x += (targetVx - this.velocity.x) * Math.min(1, step * accel);
    this.velocity.z += (targetVz - this.velocity.z) * Math.min(1, step * accel);

    if (this.swimming) {
      const floatY = this.waterLevel - 1.15;
      this.velocity.y += (floatY - pos.y) * 8 * step;
      this.velocity.y *= Math.exp(-4 * step);
      this.grounded = false;
    } else {
      if (this.grounded && jump) {
        this.velocity.y = this.jumpSpeed;
        this.grounded = false;
      }
      this.velocity.y += this.gravity * step;
    }

    pos.x += this.velocity.x * step;
    pos.y += this.velocity.y * step;
    pos.z += this.velocity.z * step;

    if (this.colliders) {
      this.colliders.resolve(pos, 0.35, 1.75);
    }

    const newGroundY = this.heightfield ? this.heightfield.height(pos.x, pos.z) : 0;
    if (pos.y <= newGroundY) {
      pos.y = newGroundY;
      this.velocity.y = 0;
      this.grounded = true;
    } else if (!this.swimming && pos.y > newGroundY + 0.08) {
      this.grounded = false;
    }

    const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    if (hasMove && horizSpeed > 0.2) {
      this.stridePhase = (this.stridePhase + horizSpeed * step * 1.45) % 1;
    }

    this.entity.setPosition(pos);
    this.entity.setEulerAngles(0, this.heading, 0);
  }
}
