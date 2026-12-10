import { Script, Vec3 } from 'playcanvas';
import { clamp, lerp } from './jungle_ruins_noise.js';

export const WALK_SPEED = 1.45;
export const JOG_SPEED = 3.10;
export const JUMP_SPEED = 3.05;
export const EYE_HEIGHT = 1.66;

export class JungleRuinsPlayerController extends Script {
  static scriptName = 'jungleRuinsPlayerController';

  initialize() {
    this.yaw = 0;
    this.pitch = 0;
    this.velY = 0;
    this.grounded = true;
    this.gaitPhase = 0;
    this.speed = 0;
    this.keys = Object.create(null);
    this.touchMove = { x: 0, y: 0 };
    this.touchLook = { dx: 0, dy: 0 };
    this._pos = new Vec3(0, EYE_HEIGHT, 0);

    this._onKeyDown = (e) => { this.keys[e.code] = true; };
    this._onKeyUp = (e) => { this.keys[e.code] = false; };
    this._onMouseMove = (e) => {
      if (document.pointerLockElement) {
        this.yaw -= e.movementX * 0.0022;
        this.pitch = clamp(this.pitch - e.movementY * 0.0022, -1.4, 1.4);
      }
    };
    globalThis.addEventListener?.('keydown', this._onKeyDown);
    globalThis.addEventListener?.('keyup', this._onKeyUp);
    globalThis.addEventListener?.('mousemove', this._onMouseMove);

    this.on('destroy', () => {
      globalThis.removeEventListener?.('keydown', this._onKeyDown);
      globalThis.removeEventListener?.('keyup', this._onKeyUp);
      globalThis.removeEventListener?.('mousemove', this._onMouseMove);
    });
  }

  update(dt) {
    const step = Math.min(dt, 0.05);
    this.yaw -= this.touchLook.dx * 0.004;
    this.pitch = clamp(this.pitch - this.touchLook.dy * 0.004, -1.4, 1.4);
    this.touchLook.dx = 0;
    this.touchLook.dy = 0;

    let fwd = (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0) - (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0) - this.touchMove.y;
    let strafe = (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0) - (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0) + this.touchMove.x;
    const len = Math.hypot(fwd, strafe);
    if (len > 1) { fwd /= len; strafe /= len; }

    const sprinting = !!(this.keys.ShiftLeft || this.keys.ShiftRight);
    const targetSpeed = len > 0.05 ? (sprinting ? JOG_SPEED : WALK_SPEED) : 0;
    this.speed = lerp(this.speed, targetSpeed, Math.min(1, step * 10));

    const sinY = Math.sin(this.yaw), cosY = Math.cos(this.yaw);
    const dx = (-sinY * fwd + cosY * strafe) * this.speed * step;
    const dz = (-cosY * fwd - sinY * strafe) * this.speed * step;

    const p = this.entity.getPosition();
    this._pos.set(p.x + dx, p.y, p.z + dz);

    const col = this.entity.script?.jungleRuinsPlayerCollision;
    const footY = this._pos.y - EYE_HEIGHT;
    if (col) col.resolveHorizontal(this._pos, 0.35, footY);

    const groundY = col ? col.supportHeight(this._pos.x, this._pos.z, footY) : 0;
    if (this.grounded && this.keys.Space) {
      this.velY = JUMP_SPEED;
      this.grounded = false;
    }
    this.velY -= 9.81 * step;
    let nextFoot = footY + this.velY * step;
    if (nextFoot <= groundY) {
      nextFoot = groundY;
      this.velY = 0;
      this.grounded = true;
    } else {
      this.grounded = false;
    }

    this.gaitPhase += this.speed * step * 2.1;
    const bob = this.grounded ? Math.sin(this.gaitPhase * 2) * 0.028 * clamp(this.speed / WALK_SPEED, 0, 1) : 0;
    this.entity.setPosition(this._pos.x, nextFoot + EYE_HEIGHT + bob, this._pos.z);
    this.entity.setEulerAngles((this.pitch * 180) / Math.PI, (this.yaw * 180) / Math.PI, 0);
  }
}
