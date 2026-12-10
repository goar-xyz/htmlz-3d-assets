import { Script, Vec3 } from 'playcanvas';

/**
 * Multi-shot cinematic camera director (drone sweep, muzzle close-up, bullet cam, impact orbit).
 */
export class GlassBreakCinematicDirector extends Script {
  static scriptName = 'glassBreakCinematicDirector';

  active = false;
  shotIndex = 0;
  _t = 0;

  startSequence() {
    this.active = true;
    this.shotIndex = 0;
    this._t = 0;
  }

  update(dt) {
    if (!this.active) return;
    this._t += dt;
    if (this._t > 2.5) {
      this._t = 0;
      this.shotIndex = (this.shotIndex + 1) % 4;
    }
  }
}
