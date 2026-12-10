import { Script } from 'playcanvas';

/**
 * Sand footprint ring-buffer tracker triggered by player stride phase.
 */
export class TropicalIslandFootprints extends Script {
  static scriptName = 'tropicalIslandFootprints';

  maxPrints = 64;
  _prints = [];
  _lastPhase = 0;

  initialize() {
    this.playerEntity = null;
    this.audioEntity = null;
  }

  update() {
    const ctrl = this.playerEntity?.script?.tropicalIslandPlayerController;
    if (!ctrl || !ctrl.grounded || ctrl.swimming) return;

    const crossed = (this._lastPhase < 0.5 && ctrl.stridePhase >= 0.5) || (ctrl.stridePhase < this._lastPhase);
    this._lastPhase = ctrl.stridePhase;

    if (crossed) {
      const pos = this.playerEntity.getPosition();
      this._prints.push({ x: pos.x, y: pos.y + 0.02, z: pos.z, yaw: ctrl.heading, age: 0 });
      if (this._prints.length > this.maxPrints) this._prints.shift();

      const audio = this.audioEntity?.script?.tropicalIslandAudio;
      if (audio) {
        audio.playFootstep(ctrl.wading ? 'water' : 'sand');
      }
    }
  }
}
