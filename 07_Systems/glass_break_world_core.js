import { Script, Vec3 } from 'playcanvas';

/**
 * Core world state: real/scaled time, slow-mo timeScale, sun direction, and bottle rail slot coordinates.
 */
export class GlassBreakWorldCore extends Script {
  static scriptName = 'glassBreakWorldCore';

  timeScale = 1.0;
  realTime = 0;
  gameTime = 0;
  sunDir = new Vec3(-0.62, 0.16, -0.77).normalize();
  bottleSlots = [
    new Vec3(-1.95, 1.165, 0.0),
    new Vec3(-1.39, 1.165, 0.0),
    new Vec3(-0.83, 1.165, 0.0),
    new Vec3(-0.28, 1.165, 0.0),
    new Vec3(0.28, 1.165, 0.0),
    new Vec3(0.83, 1.165, 0.0),
    new Vec3(1.39, 1.165, 0.0),
    new Vec3(1.95, 1.165, 0.0),
  ];

  _updateListeners = [];
  _realListeners = [];

  onUpdate(fn) {
    this._updateListeners.push(fn);
  }

  onRealUpdate(fn) {
    this._realListeners.push(fn);
  }

  update(dt) {
    const realDt = Math.min(dt, 0.05);
    const scaledDt = realDt * this.timeScale;
    this.realTime += realDt;
    this.gameTime += scaledDt;
    for (const fn of this._realListeners) fn(realDt, this.realTime);
    for (const fn of this._updateListeners) fn(scaledDt, this.gameTime);
  }
}
