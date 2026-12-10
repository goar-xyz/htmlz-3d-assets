import { Script, Vec3, KEY_W, KEY_A, KEY_S, KEY_D, KEY_SHIFT } from 'playcanvas';

/**
 * Third-person angler movement controller with river/dock/bank surface detection.
 */
export class RiverMorningPlayerController extends Script {
  static scriptName = 'riverMorningPlayerController';

  /** @attribute */
  walkSpeed = 2.6;

  /** @attribute */
  runSpeed = 4.6;

  /** @attribute */
  turnSpeed = 10.0;

  /** @attribute */
  waterSystemEntityName = 'RiverWater';

  /** @attribute */
  cameraEntityName = 'MainCamera';

  _water = null;
  _cam = null;
  _vel = new Vec3();
  _moveDir = new Vec3();
  _yaw = 0;
  _stepTimer = 0;
  _locked = false;

  initialize() {
    const wEnt = this.app.root.findByName(this.waterSystemEntityName);
    this._water = wEnt?.script?.riverMorningWaterSystem || null;
    this._cam = this.app.root.findByName(this.cameraEntityName);
    this.app.on('riverMorning:lockMovement', (v) => { this._locked = !!v; });
  }

  _groundHeight(x, z) {
    // Dock platform region
    if (x >= 10.3 && x <= 12.7 && z >= 1.1 && z <= 7.6) {
      return { y: 0.42, surface: 'wood' };
    }
    if (this._water) {
      const s = this._water.sampleRiver(x, z);
      if (s.inWater && s.depth > 0.35) {
        return { y: s.waterY - Math.min(0.45, s.depth), surface: 'water' };
      }
      if (s.edgeDist < 2.2) {
        return { y: s.waterY + Math.max(0, s.edgeDist) * 0.14, surface: 'gravel' };
      }
    }
    return { y: 0.35 + Math.max(0, (z - 7.5) * 0.04), surface: 'grass' };
  }

  update(dt) {
    if (this._locked) return;
    const kb = this.app.keyboard;
    if (!kb) return;

    let fwd = 0;
    let strafe = 0;
    if (kb.isPressed(KEY_W)) fwd += 1;
    if (kb.isPressed(KEY_S)) fwd -= 1;
    if (kb.isPressed(KEY_D)) strafe += 1;
    if (kb.isPressed(KEY_A)) strafe -= 1;

    const moving = fwd !== 0 || strafe !== 0;
    const sprinting = kb.isPressed(KEY_SHIFT);
    const speed = sprinting ? this.runSpeed : this.walkSpeed;

    if (moving) {
      const camYaw = this._cam ? this._cam.getEulerAngles().y * (Math.PI / 180) : 0;
      const sinY = Math.sin(camYaw);
      const cosY = Math.cos(camYaw);
      this._moveDir.set(
        -sinY * fwd + cosY * strafe,
        0,
        -cosY * fwd - sinY * strafe
      ).normalize();

      const targetYaw = Math.atan2(this._moveDir.x, this._moveDir.z) * (180 / Math.PI);
      let diff = ((targetYaw - this._yaw + 540) % 360) - 180;
      this._yaw += diff * Math.min(1, this.turnSpeed * dt);
      this.entity.setEulerAngles(0, this._yaw, 0);

      this._vel.copy(this._moveDir).mulScalar(speed * dt);
      const pos = this.entity.getPosition();
      const nx = Math.max(-60, Math.min(60, pos.x + this._vel.x));
      const nz = Math.max(-24, Math.min(42, pos.z + this._vel.z));
      const g = this._groundHeight(nx, nz);

      // Prevent wading into deep pool
      if (g.surface === 'water' && g.y < -0.35) {
        return;
      }
      this.entity.setPosition(nx, g.y, nz);

      this._stepTimer -= dt * (sprinting ? 1.45 : 1.0);
      if (this._stepTimer <= 0) {
        this._stepTimer = 0.44;
        this.app.fire('riverMorning:footstep', g.surface, { x: nx, y: g.y, z: nz });
      }
    }
    this.app.fire('riverMorning:playerState', {
      moving,
      sprinting,
      position: this.entity.getPosition(),
    });
  }
}
