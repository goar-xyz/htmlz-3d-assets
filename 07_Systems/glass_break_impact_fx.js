import { Script, Vec3 } from 'playcanvas';

/**
 * Ballistic impact particle bursts (wood splinters on fence hits, dust puffs on ground hits).
 */
export class GlassBreakImpactFx extends Script {
  static scriptName = 'glassBreakImpactFx';

  _bursts = [];

  splinter(point, normal, dir) {
    this._bursts.push({
      kind: 'splinter',
      origin: point.clone(),
      normal: normal.clone(),
      dir: dir.clone(),
      age: 0,
      life: 0.45,
    });
  }

  dust(point, normal) {
    this._bursts.push({
      kind: 'dust',
      origin: point.clone(),
      normal: normal ? normal.clone() : new Vec3(0, 1, 0),
      age: 0,
      life: 0.65,
    });
  }

  clear() {
    this._bursts.length = 0;
  }

  update(dt) {
    for (let i = this._bursts.length - 1; i >= 0; i--) {
      this._bursts[i].age += dt;
      if (this._bursts[i].age >= this._bursts[i].life) {
        this._bursts.splice(i, 1);
      }
    }
  }
}
