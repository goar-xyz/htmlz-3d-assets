import { Script, Vec2, Vec3, math } from 'playcanvas';
import { FENCE, GATE, HOUSE, HOUSE_YAW, heightAt } from './firefly_jar_world_layout.js';

const PORCH = { half: 3.95, step: 0.78, back: 4.35, front: 5.5, foot: 7.3, height: 0.56 };
const hc = Math.cos(HOUSE_YAW);
const hs = Math.sin(HOUSE_YAW);
const toHouse = (x, z) => [(x - HOUSE.x) * hc - (z - HOUSE.z) * hs, (x - HOUSE.x) * hs + (z - HOUSE.z) * hc];

export function groundAt(x, z) {
  const base = heightAt(x, z);
  const [lx, lz] = toHouse(x, z);
  if (Math.abs(lx) > PORCH.half + 0.4 || lz > PORCH.foot || lz < 3.4) return base;
  const top = heightAt(HOUSE.x, HOUSE.z) + PORCH.height;
  return base + (top - base) * math.clamp((PORCH.foot - 0.25 - lz) / 1.2, 0, 1);
}

const WALK = 2.15;
const RUN = 3.4;

/**
 * First-person desktop (WASD + pointer lock / drag look) and touch thumbstick controller for Firefly Jar.
 */
export class FireflyJarControls extends Script {
  static scriptName = 'fireflyJarControls';

  yaw = 1.22;
  pitch = 0;
  pos = new Vec3(4, 0, 6);
  vel = new Vec3();
  speed = 0;
  bob = 0;
  enabled = false;
  locked = false;
  touch = false;
  moveVec = new Vec2();
  autopilot = null;

  _keys = new Set();
  _onCatch = null;
  _onLockChange = null;

  initialize() {
    this.pos.y = groundAt(this.pos.x, this.pos.z);
    const isTouch =
      (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) ||
      (typeof window !== 'undefined' && 'ontouchstart' in window);
    this.touch = !!isTouch;

    if (typeof window !== 'undefined') {
      this._onKeyDown = (e) => {
        this._keys.add(e.code);
        if ((e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') && this.enabled && !e.repeat) {
          this._onCatch?.(0, 0, false);
        }
      };
      this._onKeyUp = (e) => this._keys.delete(e.code);
      this._onBlur = () => this._keys.clear();
      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      window.addEventListener('blur', this._onBlur);
    }

    if (typeof document !== 'undefined') {
      this._onLock = () => {
        this.locked = document.pointerLockElement === this.app?.graphicsDevice?.canvas;
        this._onLockChange?.(this.locked);
      };
      document.addEventListener('pointerlockchange', this._onLock);
    }
  }

  onDestroy() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
      window.removeEventListener('blur', this._onBlur);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('pointerlockchange', this._onLock);
    }
  }

  look(dx, dy, sens = 0.0021) {
    this.yaw -= dx * sens;
    this.pitch = math.clamp(this.pitch - dy * sens, -0.92, 1.48);
  }

  enable(on) {
    this.enabled = !!on;
    if (!on) this._keys.clear();
  }

  update(dt) {
    if (!this.enabled) return;
    let strafe = 0;
    let forward = 0;
    if (this._keys.has('KeyA') || this._keys.has('ArrowLeft')) strafe -= 1;
    if (this._keys.has('KeyD') || this._keys.has('ArrowRight')) strafe += 1;
    if (this._keys.has('KeyW') || this._keys.has('ArrowUp')) forward += 1;
    if (this._keys.has('KeyS') || this._keys.has('ArrowDown')) forward -= 1;

    if (this.autopilot) {
      strafe = this.autopilot.x || 0;
      forward = this.autopilot.y || 0;
    }

    this.moveVec.set(strafe, forward);
    const len = this.moveVec.length();
    if (len > 1) this.moveVec.scale(1 / len);

    const run = this._keys.has('ShiftLeft') || this._keys.has('ShiftRight');
    const maxSpeed = run ? RUN : WALK;
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);

    const targetVx = (this.moveVec.x * cosY - this.moveVec.y * sinY) * maxSpeed;
    const targetVz = (-this.moveVec.x * sinY - this.moveVec.y * cosY) * maxSpeed;
    const blend = Math.min(1, dt * 10);
    this.vel.x = math.lerp(this.vel.x, targetVx, blend);
    this.vel.z = math.lerp(this.vel.z, targetVz, blend);

    this.pos.x = math.clamp(this.pos.x + this.vel.x * dt, FENCE.minX + 0.8, FENCE.maxX - 0.8);
    this.pos.z = math.clamp(this.pos.z + this.vel.z * dt, FENCE.minZ + 0.8, FENCE.maxZ - 0.8);
    if (Math.abs(this.pos.x - GATE.x) < GATE.width * 0.45 && this.pos.z < FENCE.minZ + 0.8) {
      this.pos.z = Math.max(this.pos.z, HOUSE.z + 6.5);
    }
    this.pos.y = groundAt(this.pos.x, this.pos.z);

    this.speed = Math.hypot(this.vel.x, this.vel.z);
    this.bob += this.speed * dt * 3.1;
  }
}
