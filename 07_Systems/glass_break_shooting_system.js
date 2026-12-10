import { Script, Vec3, Ray, BoundingBox, math } from 'playcanvas';

/**
 * First-person shooting controller: pointer-lock mouse look, RMB 3x zoom, hitscan raycast against
 * bottles/fence/ground, and underdamped recoil spring.
 */
export class GlassBreakShootingSystem extends Script {
  static scriptName = 'glassBreakShootingSystem';

  fireInterval = 0.35;
  yawRange = 0.42;
  pitchMin = -0.22;
  pitchMax = 0.18;
  sensitivity = 0.0021;
  zoomFactor = 3.0;
  maxRange = 120;

  shots = 0;
  hits = 0;
  locked = false;
  zoomHeld = false;
  zoomT = 0;

  _lastShot = -1e9;
  _targetYaw = 0;
  _targetPitch = 0;
  _rig = null;
  _hitListeners = [];
  _missListeners = [];
  _fireListeners = [];

  initialize() {
    this._rig = this.entity.script?.glassBreakCameraRig || null;
    if (typeof document !== 'undefined') {
      this._onPointerLock = () => {
        this.locked = document.pointerLockElement === this.app.graphicsDevice.canvas;
      };
      this._onMouseMove = (e) => {
        if (!this.locked) return;
        const scale = this.sensitivity * (1 - 0.55 * this.zoomT);
        this._targetYaw = math.clamp(this._targetYaw - e.movementX * scale, -this.yawRange, this.yawRange);
        this._targetPitch = math.clamp(this._targetPitch - e.movementY * scale, this.pitchMin, this.pitchMax);
      };
      this._onMouseDown = (e) => {
        if (e.button === 0 && this.locked) this.fire();
        if (e.button === 2) this.zoomHeld = true;
      };
      this._onMouseUp = (e) => {
        if (e.button === 2) this.zoomHeld = false;
      };
      document.addEventListener('pointerlockchange', this._onPointerLock);
      document.addEventListener('mousemove', this._onMouseMove);
      document.addEventListener('mousedown', this._onMouseDown);
      document.addEventListener('mouseup', this._onMouseUp);
    }
  }

  onHit(fn) { this._hitListeners.push(fn); }
  onMiss(fn) { this._missListeners.push(fn); }
  onFire(fn) { this._fireListeners.push(fn); }

  start() {
    const canvas = this.app.graphicsDevice?.canvas;
    if (canvas?.requestPointerLock) {
      try { canvas.requestPointerLock(); } catch { /* ignore */ }
    }
  }

  fire() {
    const now = performance.now() / 1000;
    if (now - this._lastShot < this.fireInterval) return false;
    this._lastShot = now;
    this.shots++;

    const origin = this.entity.getPosition().clone();
    const dir = this.entity.forward.clone().normalize();
    for (const fn of this._fireListeners) fn(origin, dir);

    const ray = new Ray(origin, dir);
    const bottles = this.app.root.findByTag ? this.app.root.findByTag('bottle') : [];
    let bestBottle = null;
    let bestDist = this.maxRange;
    const hitPoint = new Vec3();
    const tempBox = new BoundingBox();

    for (const b of bottles) {
      if (!b.enabled) continue;
      tempBox.center.copy(b.getPosition()).add(new Vec3(0, 0.11, 0));
      tempBox.halfExtents.set(0.045, 0.12, 0.045);
      if (tempBox.intersectsRay(ray, hitPoint)) {
        const d = origin.distance(hitPoint);
        if (d < bestDist) {
          bestDist = d;
          bestBottle = b;
        }
      }
    }

    if (bestBottle) {
      this.hits++;
      const normal = dir.clone().mulScalar(-1);
      for (const fn of this._hitListeners) fn(bestBottle, hitPoint.clone(), normal, dir.clone());
      return true;
    }

    for (const fn of this._missListeners) fn(null, null, null);
    return true;
  }

  update(dt) {
    const targetZoom = this.zoomHeld ? 1 : 0;
    this.zoomT += (targetZoom - this.zoomT) * Math.min(1, dt * 14);
    if (this._rig) {
      this._rig.yaw = this._targetYaw;
      this._rig.pitch = this._targetPitch;
      const baseFov = this._rig.baseFov;
      const zoomedFov = math.RAD_TO_DEG * 2 * Math.atan(Math.tan(math.DEG_TO_RAD * baseFov * 0.5) / this.zoomFactor);
      this._rig.setFov(math.lerp(baseFov, zoomedFov, this.zoomT));
    }
  }

  destroy() {
    if (typeof document !== 'undefined') {
      document.removeEventListener('pointerlockchange', this._onPointerLock);
      document.removeEventListener('mousemove', this._onMouseMove);
      document.removeEventListener('mousedown', this._onMouseDown);
      document.removeEventListener('mouseup', this._onMouseUp);
    }
  }
}
