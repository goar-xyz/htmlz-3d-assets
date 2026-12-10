import { Script, Vec3, Quat, KEY_W, KEY_A, KEY_S, KEY_D, KEY_SPACE, KEY_SHIFT, KEY_F } from 'playcanvas';

/**
 * Spherical-gravity first-person walking, jumping, swimming, and flying controller
 * for Tiny Planet. Maintains local surface tangent frames anywhere on the globe.
 */
export class TinyPlanetPlayerController extends Script {
  static scriptName = 'tinyPlanetPlayerController';

  /** @attribute */
  planetRadius = 60.0;

  /** @attribute */
  walkSpeed = 6.5;

  /** @attribute */
  runSpeed = 11.5;

  /** @attribute */
  flySpeed = 22.0;

  /** @attribute */
  jumpVelocity = 7.2;

  /** @attribute */
  gravity = 16.0;

  /** @attribute */
  eyeHeight = 1.7;

  flying = false;
  grounded = false;
  swimming = false;
  _yaw = 0;
  _pitch = 0;
  _radialVel = 0;
  _pos = new Vec3(0, 62, 0);
  _keys = new Set();

  initialize() {
    this._pos.copy(this.entity.getPosition());
    if (this._pos.lengthSq() < 1) this._pos.set(0, this.planetRadius + 2.5, 0);

    if (typeof window !== 'undefined') {
      this._onKeyDown = (e) => {
        this._keys.add(e.code);
        if (e.code === 'KeyF') this.flying = !this.flying;
      };
      this._onKeyUp = (e) => this._keys.delete(e.code);
      this._onMouseMove = (e) => {
        if (document.pointerLockElement || e.buttons === 1) {
          this._yaw -= e.movementX * 0.0024;
          this._pitch = Math.max(-1.45, Math.min(1.45, this._pitch - e.movementY * 0.0024));
        }
      };
      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      window.addEventListener('mousemove', this._onMouseMove);
    }
  }

  onDestroy() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
      window.removeEventListener('mousemove', this._onMouseMove);
    }
  }

  _tangentBasis(up) {
    const ref = Math.abs(up.y) > 0.92 ? new Vec3(0, 0, 1) : new Vec3(0, 1, 0);
    const east = new Vec3().cross(ref, up).normalize();
    const north = new Vec3().cross(up, east).normalize();
    return { east, north };
  }

  update(dt) {
    const stepDt = Math.min(dt, 0.05);
    const up = this._pos.clone().normalize();
    const { east, north } = this._tangentBasis(up);

    const fwd = north.clone().mulScalar(Math.cos(this._yaw)).add(east.clone().mulScalar(Math.sin(this._yaw))).normalize();
    const right = new Vec3().cross(fwd, up).normalize();

    let mx = 0;
    let mz = 0;
    if (this._keys.has('KeyW') || this._keys.has('ArrowUp')) mz += 1;
    if (this._keys.has('KeyS') || this._keys.has('ArrowDown')) mz -= 1;
    if (this._keys.has('KeyD') || this._keys.has('ArrowRight')) mx += 1;
    if (this._keys.has('KeyA') || this._keys.has('ArrowLeft')) mx -= 1;

    const moveDir = new Vec3().add(fwd.clone().mulScalar(mz)).add(right.clone().mulScalar(mx));
    if (moveDir.lengthSq() > 0) moveDir.normalize();

    const sprint = this._keys.has('ShiftLeft') || this._keys.has('ShiftRight');
    const speed = this.flying ? this.flySpeed * (sprint ? 1.8 : 1) : sprint ? this.runSpeed : this.walkSpeed;

    this._pos.add(moveDir.mulScalar(speed * stepDt));

    const terrain = this.app.root.findByName('Terrain')?.script?.tinyPlanetTerrainGenerator;
    const groundH = terrain ? terrain.getHeightAt(up) : 0;
    const surfaceR = this.planetRadius + Math.max(groundH, -0.3);
    this.swimming = groundH < -0.25 && !this.flying;

    if (this.flying) {
      let vy = 0;
      if (this._keys.has('Space')) vy += 1;
      if (this._keys.has('ControlLeft')) vy -= 1;
      this._pos.add(up.clone().mulScalar(vy * speed * stepDt));
      this._radialVel = 0;
      this.grounded = false;
    } else {
      if (this.grounded && this._keys.has('Space')) {
        this._radialVel = this.jumpVelocity;
        this.grounded = false;
      }
      this._radialVel -= this.gravity * stepDt;
      this._pos.add(up.clone().mulScalar(this._radialVel * stepDt));
      const r = this._pos.length();
      if (r <= surfaceR) {
        this._pos.normalize().mulScalar(surfaceR);
        this._radialVel = 0;
        this.grounded = true;
      } else {
        this.grounded = false;
      }
    }

    const eyePos = this._pos.clone().add(up.clone().mulScalar(this.eyeHeight));
    this.entity.setPosition(eyePos);

    const lookDir = fwd.clone().mulScalar(Math.cos(this._pitch)).add(up.clone().mulScalar(Math.sin(this._pitch)));
    this.entity.lookAt(eyePos.clone().add(lookDir), up);
  }
}
