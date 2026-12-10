import { Script, Vec3 } from 'playcanvas';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, l, dt) => lerp(a, b, 1 - Math.exp(-l * dt));

export const CAMERA_MODES = [
  { name: 'Chase', dist: 6.4, height: 1.95, lookUp: 0.72, fov: 62, lead: 8, tilt: 1.0 },
  { name: 'Far Chase', dist: 9.2, height: 2.75, lookUp: 0.85, fov: 58, lead: 11, tilt: 0.7 },
  { name: 'Hood', dist: -0.65, height: 1.08, lookUp: 0.98, fov: 72, lead: 18, tilt: 0.45 },
  { name: 'Cockpit', dist: 0.16, height: 1.04, lookUp: 0.96, fov: 76, lead: 18, tilt: 0.35 },
  { name: 'Orbit', dist: 7.2, height: 2.2, lookUp: 0.70, fov: 55, lead: 0, tilt: 0 },
];

export class NightDriveChaseCamera extends Script {
  static scriptName = 'nightDriveChaseCamera';

  targetEntityName = 'SportsCarRoot';
  modeIndex = 0;

  initialize() {
    this._target = this.app.root.findByName(this.targetEntityName);
    this._camPos = new Vec3();
    this._lookAt = new Vec3();
    this._smoothPos = new Vec3();
    this._smoothLook = new Vec3();
    this._forward = new Vec3();
    this._right = new Vec3();
    this._initialized = false;

    this._orbitYaw = 0.45;
    this._orbitPitch = 0.22;
    this._dragging = false;
    this._lastX = 0;
    this._lastY = 0;

    this._speed = 0;
    this._boostAmt = 0;
    this._latG = 0;

    this._onTelemetry = (tel) => {
      if (!tel) return;
      this._speed = Math.abs(tel.speed || 0);
      this._boostAmt = tel.boostAmt || 0;
      this._latG = (tel.slip || 0) * 0.5;
    };
    this.app.on('car:telemetry', this._onTelemetry, this);

    this._onKeyDown = (e) => {
      if (e.code === 'KeyC') {
        this.modeIndex = (this.modeIndex + 1) % CAMERA_MODES.length;
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this._onKeyDown);
    }
  }

  setTarget(entity) {
    this._target = entity;
    this._initialized = false;
  }

  update(dt) {
    if (!this._target) {
      this._target = this.app.root.findByName(this.targetEntityName);
      if (!this._target) return;
    }
    const stepDt = Math.min(dt, 0.05);
    const M = CAMERA_MODES[this.modeIndex] || CAMERA_MODES[0];
    const tPos = this._target.getPosition();
    this._forward.copy(this._target.forward).scale(-1);
    this._right.copy(this._target.right);

    const spdN = clamp(this._speed / 75, 0, 1);
    const b = this._boostAmt;

    if (M.name === 'Orbit') {
      const ca = Math.cos(this._orbitYaw), sa = Math.sin(this._orbitYaw);
      const cp = Math.cos(this._orbitPitch), sp = Math.sin(this._orbitPitch);
      this._camPos.set(
        tPos.x + M.dist * cp * sa,
        tPos.y + M.height + M.dist * sp,
        tPos.z + M.dist * cp * ca
      );
      this._lookAt.set(tPos.x, tPos.y + M.lookUp, tPos.z);
    } else if (M.name === 'Cockpit' || M.name === 'Hood') {
      const xOff = M.name === 'Cockpit' ? -0.32 : 0;
      this._camPos.copy(tPos)
        .addScaled(this._forward, -M.dist)
        .addScaled(this._right, xOff);
      this._camPos.y += M.height;
      this._lookAt.copy(tPos).addScaled(this._forward, M.lead);
      this._lookAt.y += M.lookUp;
    } else {
      const dynDist = M.dist + spdN * 1.15 + b * 0.65;
      const dynH = M.height + spdN * 0.25;
      this._camPos.copy(tPos).addScaled(this._forward, -dynDist);
      this._camPos.y += dynH;
      this._lookAt.copy(tPos).addScaled(this._forward, M.lead + spdN * 14);
      this._lookAt.y += M.lookUp;
    }

    if (!this._initialized) {
      this._smoothPos.copy(this._camPos);
      this._smoothLook.copy(this._lookAt);
      this._initialized = true;
    } else {
      const posRate = M.name === 'Cockpit' || M.name === 'Hood' ? 40 : 11;
      const lookRate = M.name === 'Cockpit' || M.name === 'Hood' ? 40 : 14;
      this._smoothPos.x = damp(this._smoothPos.x, this._camPos.x, posRate, stepDt);
      this._smoothPos.y = damp(this._smoothPos.y, this._camPos.y, posRate, stepDt);
      this._smoothPos.z = damp(this._smoothPos.z, this._camPos.z, posRate, stepDt);
      this._smoothLook.x = damp(this._smoothLook.x, this._lookAt.x, lookRate, stepDt);
      this._smoothLook.y = damp(this._smoothLook.y, this._lookAt.y, lookRate, stepDt);
      this._smoothLook.z = damp(this._smoothLook.z, this._lookAt.z, lookRate, stepDt);
    }

    this.entity.setPosition(this._smoothPos);
    this.entity.lookAt(this._smoothLook);

    if (this.entity.camera) {
      const targetFov = M.fov + spdN * 14 + b * 9;
      this.entity.camera.fov = damp(this.entity.camera.fov, targetFov, 8, stepDt);
    }
  }

  destroy() {
    this.app.off('car:telemetry', this._onTelemetry, this);
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._onKeyDown);
    }
  }
}
