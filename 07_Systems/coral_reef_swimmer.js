import { Script, Vec3, Quat, math } from 'playcanvas';

/**
 * First-person underwater & surface swimmer controller for Coral Reef.
 * Handles momentum/drag swimming, surface floating/breaching state machine, and seabed/coral collision.
 */
export class CoralReefSwimmer extends Script {
  static scriptName = 'coralReefSwimmer';

  /** @attribute */
  maxSpeed = 3.2;

  /** @attribute */
  boostMultiplier = 1.65;

  /** @attribute */
  floatEyeHeight = 0.34;

  /** @attribute */
  surfaceClearance = 0.15;

  input = { forward: 0, strafe: 0, rise: 0, turn: 0, boost: false };
  stick = { x: 0, y: 0 };
  buttons = { up: false, down: false };
  state = 'under';

  _keys = new Set();
  _listeners = [];
  _velocity = new Vec3();
  _wish = new Vec3();
  _forward = new Vec3();
  _right = new Vec3();
  _quat = new Quat();
  _yaw = 0;
  _pitch = 0;
  _wantYaw = 0;
  _wantPitch = 0;
  _roll = 0;
  _waves = null;
  _layout = null;
  _pointerLocked = false;
  _dragging = false;
  _lastPointer = { x: 0, y: 0 };

  initialize() {
    this._waves = this.app.root.findByName('WaveSystem')?.script?.coralReefWaves || null;
    this._layout = this.app.root.findByName('LayoutSystem')?.script?.coralReefLayout || null;

    const e = this.entity.getEulerAngles();
    this._yaw = this._wantYaw = e.y * math.DEG_TO_RAD;
    this._pitch = this._wantPitch = e.x * math.DEG_TO_RAD;

    if (typeof window !== 'undefined') {
      this._onKeyDown = (ev) => {
        this._keys.add(ev.code);
        this.emit('gesture');
      };
      this._onKeyUp = (ev) => this._keys.delete(ev.code);
      this._onPointerDown = (ev) => {
        this.emit('gesture');
        this._dragging = true;
        this._lastPointer.x = ev.clientX;
        this._lastPointer.y = ev.clientY;
      };
      this._onPointerMove = (ev) => {
        if (this._pointerLocked) {
          this._wantYaw -= ev.movementX * 0.0022;
          this._wantPitch = math.clamp(this._wantPitch - ev.movementY * 0.0022, -1.35, 1.35);
        } else if (this._dragging) {
          const dx = ev.clientX - this._lastPointer.x;
          const dy = ev.clientY - this._lastPointer.y;
          this._lastPointer.x = ev.clientX;
          this._lastPointer.y = ev.clientY;
          this._wantYaw -= dx * 0.0032;
          this._wantPitch = math.clamp(this._wantPitch - dy * 0.0032, -1.35, 1.35);
        }
      };
      this._onPointerUp = () => {
        this._dragging = false;
      };
      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      window.addEventListener('pointerdown', this._onPointerDown);
      window.addEventListener('pointermove', this._onPointerMove);
      window.addEventListener('pointerup', this._onPointerUp);
    }
  }

  on(fn) {
    this._listeners.push(fn);
  }

  emit(type, data = {}) {
    for (let i = 0; i < this._listeners.length; i++) {
      this._listeners[i](type, data);
    }
  }

  release() {
    this._dragging = false;
  }

  _damp(a, b, rate, dt) {
    return a + (b - a) * (1 - Math.exp(-rate * dt));
  }

  update(dt) {
    const clampedDt = Math.min(dt, 0.05);
    const k = this._keys;
    const fwd = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - this.stick.y;
    const str = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0) + this.stick.x;
    const rise = (k.has('Space') || this.buttons.up ? 1 : 0) - (k.has('KeyC') || k.has('ControlLeft') || this.buttons.down ? 1 : 0);
    const boost = k.has('ShiftLeft') || k.has('ShiftRight');

    this.input.forward = math.clamp(fwd, -1, 1);
    this.input.strafe = math.clamp(str, -1, 1);
    this.input.rise = math.clamp(rise, -1, 1);
    this.input.boost = boost;

    this._yaw = this._damp(this._yaw, this._wantYaw, 14, clampedDt);
    this._pitch = this._damp(this._pitch, this._wantPitch, 14, clampedDt);
    this._roll = this._damp(this._roll, -this.input.strafe * 0.035, 6, clampedDt);

    this._quat.setFromEulerAngles(this._pitch * math.RAD_TO_DEG, this._yaw * math.RAD_TO_DEG, this._roll * math.RAD_TO_DEG);
    this.entity.setRotation(this._quat);

    this._forward.copy(this.entity.forward);
    this._right.copy(this.entity.right);

    this._wish.set(0, 0, 0)
      .addScaledVector(this._forward, this.input.forward)
      .addScaledVector(this._right, this.input.strafe);
    this._wish.y += this.input.rise * 0.85;
    if (this._wish.lengthSq() > 1) this._wish.normalize();

    const speed = this.maxSpeed * (boost ? this.boostMultiplier : 1);
    const drag = this.state === 'under' ? 3.2 : 4.2;
    this._velocity.x = this._damp(this._velocity.x, this._wish.x * speed, drag, clampedDt);
    this._velocity.y = this._damp(this._velocity.y, this._wish.y * speed, drag, clampedDt);
    this._velocity.z = this._damp(this._velocity.z, this._wish.z * speed, drag, clampedDt);

    const pos = this.entity.getPosition().clone();
    pos.addScaledVector(this._velocity, clampedDt);

    const waveY = this._waves ? this._waves.waveHeight(pos.x, pos.z) : 0;
    const prevState = this.state;

    if (pos.y > waveY + this.surfaceClearance) {
      if (prevState === 'under') {
        const upSpeed = Math.max(0, this._velocity.y);
        this.emit(upSpeed > 1.4 ? 'breach' : 'surface', { speed: upSpeed });
      }
      this.state = 'float';
      pos.y = this._damp(pos.y, waveY + this.floatEyeHeight, 5.5, clampedDt);
      if (this.input.rise < -0.2) {
        this.state = 'under';
        this.emit('dive');
      }
    } else if (pos.y < waveY - 0.12) {
      if (prevState === 'float') {
        this.emit('splashdown', { speed: Math.abs(this._velocity.y) });
      }
      this.state = 'under';
    }

    if (this._layout) {
      const floorY = this._layout.seabed(pos.x, pos.z) + 0.55;
      if (pos.y < floorY) {
        pos.y = floorY;
        if (this._velocity.y < 0) this._velocity.y = 0;
      }
    }

    this.entity.setPosition(pos);
  }

  onDestroy() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
      window.removeEventListener('pointerdown', this._onPointerDown);
      window.removeEventListener('pointermove', this._onPointerMove);
      window.removeEventListener('pointerup', this._onPointerUp);
    }
  }
}
