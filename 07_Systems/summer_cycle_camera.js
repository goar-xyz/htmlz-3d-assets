import { Script, Vec3 } from 'playcanvas';
import { clamp, lerp } from './summer_cycle_rng.js';

export const CAM_MODES = ['chase', 'fpp', 'flank', 'overhead'];

export class SummerCycleCamera extends Script {
  static scriptName = 'summerCycleCamera';

  /** @attribute */
  targetEntity = null;
  /** @attribute */
  baseFov = 54;
  /** @attribute */
  chaseDist = 3.4;
  /** @attribute */
  chaseHeight = 1.45;

  initialize() {
    this.modeIndex = 0;
    this.orbitYaw = 0;
    this.orbitPitch = 0.15;
    this.lookBack = false;
    this._pos = new Vec3();
    this._look = new Vec3();
    this._curFov = this.baseFov;
  }

  cycleMode() {
    this.modeIndex = (this.modeIndex + 1) % CAM_MODES.length;
    return CAM_MODES[this.modeIndex];
  }

  get mode() {
    return CAM_MODES[this.modeIndex];
  }

  applyOrbit(dx, dy, wheel) {
    this.orbitYaw -= dx * 0.0045;
    this.orbitPitch = clamp(this.orbitPitch + dy * 0.0035, -0.25, 0.85);
    this.chaseDist = clamp(this.chaseDist + wheel * 0.002, 2.0, 6.5);
  }

  updateCamera(dt, targetPos, targetYaw, speed = 0, lookBack = false) {
    const mode = this.mode;
    const yaw = targetYaw + (lookBack ? Math.PI : 0) + this.orbitYaw;
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);

    if (mode === 'fpp') {
      this._pos.set(targetPos.x - fx * 0.1, targetPos.y + 1.42, targetPos.z - fz * 0.1);
      this._look.set(targetPos.x + fx * 12, targetPos.y + 1.32 - this.orbitPitch * 4, targetPos.z + fz * 12);
    } else if (mode === 'flank') {
      const sx = Math.cos(yaw);
      const sz = -Math.sin(yaw);
      this._pos.set(targetPos.x + sx * 3.8, targetPos.y + 1.2, targetPos.z + sz * 3.8);
      this._look.set(targetPos.x, targetPos.y + 0.95, targetPos.z);
    } else if (mode === 'overhead') {
      this._pos.set(targetPos.x - fx * 5.0, targetPos.y + 7.5, targetPos.z - fz * 5.0);
      this._look.set(targetPos.x + fx * 3.0, targetPos.y + 0.6, targetPos.z + fz * 3.0);
    } else {
      const h = this.chaseHeight + Math.sin(this.orbitPitch) * 1.4;
      const d = this.chaseDist * Math.cos(this.orbitPitch * 0.5);
      this._pos.set(targetPos.x - fx * d, targetPos.y + h, targetPos.z - fz * d);
      this._look.set(targetPos.x + fx * 2.2, targetPos.y + 1.05, targetPos.z + fz * 2.2);
    }

    const cur = this.entity.getPosition();
    const k = Math.min(1, dt * 10);
    this.entity.setPosition(lerp(cur.x, this._pos.x, k), lerp(cur.y, this._pos.y, k), lerp(cur.z, this._pos.z, k));
    this.entity.lookAt(this._look);

    if (this.entity.camera) {
      const targetFov = this.baseFov + clamp(speed * 0.7, 0, 10);
      this._curFov = lerp(this._curFov, targetFov, Math.min(1, dt * 4));
      this.entity.camera.fov = this._curFov;
    }
  }
}
