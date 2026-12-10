import { Script, Vec3, Quat, Color, StandardMaterial } from 'playcanvas';

/**
 * Keyboard and pointer-lock input mapper for PlayCanvas
 */
export class ParapetInputSystem extends Script {
  static scriptName = 'parapetInput';
  initialize() {
    this.keys = new Set();
    this._onDown = (e) => this.keys.add(e.code);
    this._onUp = (e) => this.keys.delete(e.code);
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this._onDown);
      window.addEventListener('keyup', this._onUp);
    }
  }
  isDown(code) { return this.keys.has(code); }
}
