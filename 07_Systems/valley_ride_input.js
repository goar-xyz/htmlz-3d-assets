import { Script } from 'playcanvas';

/**
 * Keyboard, pointer-lock mouse, wheel, and gamepad input aggregator for Valley Ride.
 * Produces a unified per-frame intent object for riding, camera look, and photo mode.
 */
export class ValleyRideInput extends Script {
  static scriptName = 'valleyRideInput';

  /** @attribute */
  sensitivity = 0.0022;

  /** @attribute */
  enablePointerLock = true;

  locked = false;
  scripted = null;

  _keys = new Set();
  _pressed = new Set();
  _frameHits = new Set();
  _mdx = 0;
  _mdy = 0;
  _wheel = 0;
  _handlers = {};

  initialize() {
    const canvas = this.app.graphicsDevice.canvas;
    const onKeyDown = (e) => {
      if (e.repeat) return;
      this._keys.add(e.code);
      this._pressed.add(e.code);
      if (['Space', 'Tab'].includes(e.code)) e.preventDefault();
    };
    const onKeyUp = (e) => this._keys.delete(e.code);
    const onBlur = () => this._keys.clear();
    const onClick = () => {
      if (this.enablePointerLock && document.pointerLockElement !== canvas) {
        canvas.requestPointerLock?.();
      }
    };
    const onPointerLock = () => {
      this.locked = document.pointerLockElement === canvas;
    };
    const onMouseMove = (e) => {
      if (!this.locked) return;
      this._mdx += e.movementX;
      this._mdy += e.movementY;
    };
    const onWheel = (e) => {
      this._wheel += Math.sign(e.deltaY);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    canvas.addEventListener('click', onClick);
    document.addEventListener('pointerlockchange', onPointerLock);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('wheel', onWheel, { passive: true });

    this._handlers = { onKeyDown, onKeyUp, onBlur, onClick, onPointerLock, onMouseMove, onWheel, canvas };
    this.on('destroy', this._cleanup, this);
  }

  _cleanup() {
    const h = this._handlers;
    if (!h.canvas) return;
    window.removeEventListener('keydown', h.onKeyDown);
    window.removeEventListener('keyup', h.onKeyUp);
    window.removeEventListener('blur', h.onBlur);
    h.canvas.removeEventListener('click', h.onClick);
    document.removeEventListener('pointerlockchange', h.onPointerLock);
    window.removeEventListener('mousemove', h.onMouseMove);
    window.removeEventListener('wheel', h.onWheel);
  }

  hit(code) {
    return this._frameHits.has(code);
  }

  read(dt) {
    const k = (c) => this._keys.has(c);
    let moveX = (k('KeyD') || k('ArrowRight') ? 1 : 0) - (k('KeyA') || k('ArrowLeft') ? 1 : 0);
    let moveY = (k('KeyW') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0);
    let lookX = this._mdx * this.sensitivity;
    let lookY = this._mdy * this.sensitivity;
    let sprint = k('ShiftLeft') || k('ShiftRight');
    let jump = k('Space');
    let walk = k('ControlLeft') || k('KeyC');
    const zoom = this._wheel;
    const up = (k('KeyE') ? 1 : 0) - (k('KeyQ') ? 1 : 0);

    const pads = navigator.getGamepads?.() ?? [];
    for (const gp of pads) {
      if (!gp) continue;
      const dz = (v) => (Math.abs(v) < 0.14 ? 0 : v);
      const ax = dz(gp.axes[0] || 0);
      const ay = dz(-(gp.axes[1] || 0));
      if (Math.hypot(ax, ay) > 0) {
        moveX = ax;
        moveY = ay;
      }
      lookX += dz(gp.axes[2] || 0) * dt * 2.2;
      lookY += dz(gp.axes[3] || 0) * dt * 1.6;
      if (gp.buttons[0]?.pressed) jump = true;
      if (gp.buttons[10]?.pressed || gp.buttons[7]?.value > 0.5) sprint = true;
      if (gp.buttons[1]?.pressed) walk = true;
    }

    this._mdx = 0;
    this._mdy = 0;
    this._wheel = 0;
    this._frameHits = new Set(this._pressed);
    this._pressed.clear();

    const out = { moveX, moveY, lookX, lookY, sprint, jump, walk, zoom, up };
    if (this.scripted && this.scripted.t > 0) {
      this.scripted.t -= dt;
      Object.assign(out, this.scripted.intent);
    }
    return out;
  }
}
