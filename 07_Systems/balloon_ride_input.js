import { Script } from 'playcanvas';

export const STICK_RIM = 48;

export class BalloonRideInput extends Script {
  static scriptName = 'balloonRideInput';

  initialize() {
    this.keys = new Set();
    this.pointerDown = false;
    this.pointerX = 0;
    this.pointerY = 0;
    this.deltaX = 0;
    this.deltaY = 0;

    this._onKeyDown = (e) => {
      this.keys.add(e.code);
      this.app.fire('balloon_ride:key_down', e.code);
    };
    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
      this.app.fire('balloon_ride:key_up', e.code);
    };
    this._onPointerDown = (e) => {
      this.pointerDown = true;
      this.pointerX = e.clientX;
      this.pointerY = e.clientY;
    };
    this._onPointerMove = (e) => {
      if (!this.pointerDown) return;
      this.deltaX += e.clientX - this.pointerX;
      this.deltaY += e.clientY - this.pointerY;
      this.pointerX = e.clientX;
      this.pointerY = e.clientY;
    };
    this._onPointerUp = () => {
      this.pointerDown = false;
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      window.addEventListener('pointerdown', this._onPointerDown);
      window.addEventListener('pointermove', this._onPointerMove);
      window.addEventListener('pointerup', this._onPointerUp);
    }
  }

  consumeDelta() {
    const dx = this.deltaX;
    const dy = this.deltaY;
    this.deltaX = 0;
    this.deltaY = 0;
    return { dx, dy };
  }

  destroy() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
      window.removeEventListener('pointerdown', this._onPointerDown);
      window.removeEventListener('pointermove', this._onPointerMove);
      window.removeEventListener('pointerup', this._onPointerUp);
    }
  }
}
