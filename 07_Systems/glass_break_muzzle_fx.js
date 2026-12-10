import { Script, Vec3 } from 'playcanvas';

/**
 * Muzzle flash & multi-puff smoke billboard controller attached to weapon muzzle entity.
 */
export class GlassBreakMuzzleFx extends Script {
  static scriptName = 'glassBreakMuzzleFx';

  flashDuration = 0.045;
  smokeDuration = 0.55;
  _age = 1e9;
  _active = false;
  _muzzlePos = new Vec3();

  trigger(origin) {
    if (origin) this._muzzlePos.copy(origin);
    this._age = 0;
    this._active = true;
    this.entity.enabled = true;
  }

  update(dt) {
    if (!this._active) return;
    this._age += dt;
    if (this._age > this.smokeDuration) {
      this._active = false;
      this.entity.enabled = false;
      return;
    }
    const flashK = Math.max(0, 1 - this._age / this.flashDuration);
    const s = 0.08 + flashK * 0.14;
    this.entity.setLocalScale(s, s, s);
  }
}
