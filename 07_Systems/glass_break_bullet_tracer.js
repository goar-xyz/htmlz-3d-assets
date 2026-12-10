import { Script, Vec3 } from 'playcanvas';

/**
 * Warm bullet tracer streak racing from muzzle to target hit point, scaled by game slow-mo time.
 */
export class GlassBreakBulletTracer extends Script {
  static scriptName = 'glassBreakBulletTracer';

  travelTime = 0.04;
  fadeTime = 0.22;
  maxLife = 1.4;

  _from = new Vec3();
  _to = new Vec3();
  _age = 1e9;
  _fade = 1e9;
  _live = false;

  fire(origin, endPoint, dir) {
    this._from.copy(origin);
    if (endPoint) this._to.copy(endPoint);
    else this._to.copy(origin).add(dir.clone().mulScalar(120));
    this._age = 0;
    this._fade = 0;
    this._live = true;
    this.entity.enabled = true;
  }

  update(dt) {
    if (!this._live) return;
    this._age += dt;
    if (this._age > this.travelTime) this._fade += dt;
    const k = this._fade / this.fadeTime;
    if (k >= 1 || this._age > this.maxLife) {
      this._live = false;
      this.entity.enabled = false;
      return;
    }
    const h = Math.min(1, this._age / this.travelTime);
    const tail = Math.min(h, 0.07 * h * h + 0.6 * k * k);
    const a = new Vec3().lerp(this._from, this._to, tail);
    const b = new Vec3().lerp(this._from, this._to, h);
    this.entity.setPosition(a);
    this.entity.lookAt(b);
    const len = Math.max(0.01, a.distance(b));
    this.entity.setLocalScale(0.004, 0.004, len);
  }
}
