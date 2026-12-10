import { Script } from 'playcanvas';

/**
 * Bullet-time dilation controller triggered on bottle hits with smooth ease-out recovery.
 */
export class GlassBreakSlowmoSystem extends Script {
  static scriptName = 'glassBreakSlowmoSystem';

  minScale = 0.14;
  holdDuration = 0.45;
  recoverDuration = 0.65;

  _timer = 0;
  _active = false;
  _world = null;

  initialize() {
    this._world = this.app.root.findByName('World')?.script?.glassBreakWorldCore || null;
  }

  trigger() {
    this._active = true;
    this._timer = 0;
    if (this._world) this._world.timeScale = this.minScale;
  }

  update(dt) {
    if (!this._active || !this._world) return;
    this._timer += dt;
    if (this._timer < this.holdDuration) {
      this._world.timeScale = this.minScale;
    } else {
      const t = Math.min(1, (this._timer - this.holdDuration) / this.recoverDuration);
      const ease = t * t * (3 - 2 * t);
      this._world.timeScale = this.minScale + (1.0 - this.minScale) * ease;
      if (t >= 1) {
        this._world.timeScale = 1.0;
        this._active = false;
      }
    }
  }
}
