import { Script } from 'playcanvas';

/**
 * Water ripple and splash ring emitter for wading and swimming in Tropical Island.
 */
export class TropicalIslandWadeFx extends Script {
  static scriptName = 'tropicalIslandWadeFx';

  _ripples = [];
  _cooldown = 0;

  initialize() {
    this.playerEntity = null;
  }

  update(dt) {
    this._cooldown = Math.max(0, this._cooldown - dt);
    const ctrl = this.playerEntity?.script?.tropicalIslandPlayerController;
    if (ctrl && (ctrl.wading || ctrl.swimming) && this._cooldown <= 0) {
      const pos = this.playerEntity.getPosition();
      this._ripples.push({ x: pos.x, y: ctrl.waterLevel + 0.02, z: pos.z, radius: 0.25, life: 1.2 });
      if (this._ripples.length > 32) this._ripples.shift();
      this._cooldown = ctrl.swimming ? 0.28 : 0.38;
    }

    for (let i = this._ripples.length - 1; i >= 0; i--) {
      const r = this._ripples[i];
      r.life -= dt;
      r.radius += dt * 1.4;
      if (r.life <= 0) this._ripples.splice(i, 1);
    }
  }
}
