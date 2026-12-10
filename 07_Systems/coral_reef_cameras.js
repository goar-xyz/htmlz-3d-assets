import { Script, Vec3 } from 'playcanvas';

/**
 * Fixed scenic camera presets for Coral Reef inspection and ?cam=name selection.
 */
export class CoralReefCameras extends Script {
  static scriptName = 'coralReefCameras';

  static PRESETS = {
    hero: { position: [0.4, -3.15, 9], target: [0.3, -3.75, -1] },
    wide: { position: [-25.6, -3.2, -34.6], target: [-33, -4.0, -29] },
    garden: { position: [1.4, -3.5, 3.4], target: [4.6, -4.6, -0.4] },
    away: { position: [-1, -3.1, -6], target: [-12, -4.4, 6] },
    motion: { position: [1.6, -3.3, -18.2], target: [3.6, -3.9, -24] },
    surface: { position: [0, -3.4, 4], target: [1.6, -0.9, 4.5] },
    above: { position: [-4, 1.35, 6], target: [34, 0.4, -44] },
  };

  _target = new Vec3();

  initialize() {
    const search = typeof location !== 'undefined' ? location.search : '';
    const camName = new URLSearchParams(search).get('cam');
    if (camName && CoralReefCameras.PRESETS[camName]) {
      this.applyPreset(camName);
    }
  }

  applyPreset(name) {
    const p = CoralReefCameras.PRESETS[name];
    if (!p) return false;
    this.entity.setPosition(p.position[0], p.position[1], p.position[2]);
    this._target.set(p.target[0], p.target[1], p.target[2]);
    this.entity.lookAt(this._target);
    return true;
  }
}
