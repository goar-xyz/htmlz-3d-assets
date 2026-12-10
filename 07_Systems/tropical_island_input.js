import { Script, math } from 'playcanvas';

/**
 * Unified keyboard, mouse pointer, and touch input controller for Tropical Island.
 */
export class TropicalIslandInput extends Script {
  static scriptName = 'tropicalIslandInput';

  moveX = 0;
  moveY = 0;
  sprint = false;
  lookDeltaX = 0;
  lookDeltaY = 0;
  wheelDelta = 0;

  _keys = new Set();
  _jumpQueued = false;
  _interactQueued = false;
  _dragging = false;
  _lastX = 0;
  _lastY = 0;

  initialize() {
    if (typeof window === 'undefined') return;

    this._onKeyDown = (e) => {
      this._keys.add(e.code);
      if (e.code === 'Space') this._jumpQueued = true;
      if (e.code === 'KeyE' || e.code === 'KeyF') this._interactQueued = true;
    };
    this._onKeyUp = (e) => {
      this._keys.delete(e.code);
    };
    this._onPointerDown = (e) => {
      this._dragging = true;
      this._lastX = e.clientX;
      this._lastY = e.clientY;
    };
    this._onPointerMove = (e) => {
      if (!this._dragging && document.pointerLockElement == null) return;
      if (document.pointerLockElement != null) {
        this.lookDeltaX += e.movementX || 0;
        this.lookDeltaY += e.movementY || 0;
      } else {
        this.lookDeltaX += e.clientX - this._lastX;
        this.lookDeltaY += e.clientY - this._lastY;
        this._lastX = e.clientX;
        this._lastY = e.clientY;
      }
    };
    this._onPointerUp = () => {
      this._dragging = false;
    };
    this._onWheel = (e) => {
      this.wheelDelta += math.clamp(e.deltaY * 0.01, -2, 2);
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('wheel', this._onWheel, { passive: true });
  }

  consumeJump() {
    const j = this._jumpQueued;
    this._jumpQueued = false;
    return j;
  }

  consumeInteract() {
    const i = this._interactQueued;
    this._interactQueued = false;
    return i;
  }

  consumeLook() {
    const dx = this.lookDeltaX;
    const dy = this.lookDeltaY;
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    return { dx, dy };
  }

  consumeWheel() {
    const w = this.wheelDelta;
    this.wheelDelta = 0;
    return w;
  }

  update() {
    const right = (this._keys.has('KeyD') || this._keys.has('ArrowRight')) ? 1 : 0;
    const left = (this._keys.has('KeyA') || this._keys.has('ArrowLeft')) ? 1 : 0;
    const fwd = (this._keys.has('KeyW') || this._keys.has('ArrowUp')) ? 1 : 0;
    const back = (this._keys.has('KeyS') || this._keys.has('ArrowDown')) ? 1 : 0;
    this.moveX = right - left;
    this.moveY = fwd - back;
    this.sprint = this._keys.has('ShiftLeft') || this._keys.has('ShiftRight');
  }

  destroy() {
    if (typeof window === 'undefined') return;
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('wheel', this._onWheel);
  }
}
