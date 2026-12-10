import { Script, Vec3, Quat, Color, StandardMaterial } from 'playcanvas';

/**
 * Parkour movement controller with sprint, wall-run, vault, and slide
 */
export class ParapetPlayerController extends Script {
  static scriptName = 'parapetPlayerController';
  initialize() {
    this.velocity = new Vec3();
    this.grounded = false;
    this.moveSpeed = 8.5;
    this.jumpSpeed = 7.2;
  }
  update(dt) {
    const pos = this.entity.getPosition();
    if (!this.grounded) this.velocity.y -= 19.6 * dt;
    pos.add(new Vec3(this.velocity.x * dt, this.velocity.y * dt, this.velocity.z * dt));
    if (pos.y < 0) { pos.y = 0; this.velocity.y = 0; this.grounded = true; }
    this.entity.setPosition(pos);
  }
}
