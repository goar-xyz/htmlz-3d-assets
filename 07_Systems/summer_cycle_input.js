import { Script } from 'playcanvas';

export class SummerCycleInput extends Script {
  static scriptName = 'summerCycleInput';

  initialize() {
    this.keys = new Set();
    this.bellPressed = false;
    this.lampToggle = false;
    this.dismountToggle = false;
    this.cameraCycle = false;
    this.pauseToggle = false;
    this.orbitDeltaX = 0;
    this.orbitDeltaY = 0;
    this.wheelDelta = 0;
    this._dragging = false;
    this._lastX = 0;
    this._lastY = 0;

    this._onKeyDown = (e) => {
      const code = e.code;
      if (!this.keys.has(code)) {
        if (code === 'KeyB') this.bellPressed = true;
        if (code === 'KeyL') this.lampToggle = true;
        if (code === 'KeyE' || code === 'KeyF') this.dismountToggle = true;
        if (code === 'KeyC' || code === 'KeyV') this.cameraCycle = true;
        if (code === 'Escape' || code === 'KeyP') this.pauseToggle = true;
      }
      this.keys.add(code);
    };
    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };
    this._onPointerDown = (e) => {
      if (e.button === 0) {
        this._dragging = true;
        this._lastX = e.clientX;
        this._lastY = e.clientY;
      }
    };
    this._onPointerMove = (e) => {
      if (!this._dragging) return;
      this.orbitDeltaX += e.clientX - this._lastX;
      this.orbitDeltaY += e.clientY - this._lastY;
      this._lastX = e.clientX;
      this._lastY = e.clientY;
    };
    this._onPointerUp = () => {
      this._dragging = false;
    };
    this._onWheel = (e) => {
      this.wheelDelta += e.deltaY;
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('wheel', this._onWheel, { passive: true });
    this.on('destroy', this._cleanup, this);
  }

  _cleanup() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('wheel', this._onWheel);
  }

  get throttle() {
    return (this.keys.has('KeyW') || this.keys.has('ArrowUp')) ? 1 : 0;
  }

  get brake() {
    return (this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.keys.has('Space')) ? 1 : 0;
  }

  get steer() {
    const l = (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ? 1 : 0;
    const r = (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ? 1 : 0;
    return l - r;
  }

  get sprint() {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }

  get lookBack() {
    return this.keys.has('KeyQ') || this.keys.has('KeyR');
  }

  consumeTriggers() {
    const out = {
      bell: this.bellPressed,
      lamp: this.lampToggle,
      dismount: this.dismountToggle,
      camera: this.cameraCycle,
      pause: this.pauseToggle,
      orbitX: this.orbitDeltaX,
      orbitY: this.orbitDeltaY,
      wheel: this.wheelDelta,
    };
    this.bellPressed = false;
    this.lampToggle = false;
    this.dismountToggle = false;
    this.cameraCycle = false;
    this.pauseToggle = false;
    this.orbitDeltaX = 0;
    this.orbitDeltaY = 0;
    this.wheelDelta = 0;
    return out;
  }
}
