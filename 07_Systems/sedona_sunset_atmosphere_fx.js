import { Script, Entity, Vec3, Color, StandardMaterial, BLEND_ADDITIVE } from 'playcanvas';
import { aerialCoeffs } from './sedona_sunset_aerial_perspective.js';

export function buildAtmosphere(app, options = {}) {
  const parent = options.parent || app?.root;
  const coeffs = aerialCoeffs(options.sunDir, options.fogColor);
  const moteCount = options.moteCount ?? 180;
  const motes = [];

  if (parent) {
    const mat = new StandardMaterial();
    mat.emissive = new Color(1.0, 0.72, 0.45);
    mat.opacity = 0.28;
    mat.blendType = BLEND_ADDITIVE;
    mat.depthWrite = false;
    mat.update();

    for (let i = 0; i < moteCount; i++) {
      const e = new Entity(`DustMote_${i}`);
      e.addComponent('render', { type: 'plane', material: mat });
      const rx = ((i * 73) % 40) - 20;
      const ry = 0.3 + ((i * 37) % 60) * 0.08;
      const rz = -((i * 113) % 280);
      e.setLocalPosition(rx, ry, rz);
      e.setLocalScale(0.04, 0.04, 0.04);
      parent.addChild(e);
      motes.push({ entity: e, base: new Vec3(rx, ry, rz), phase: i * 0.71 });
    }
  }

  let time = 0;
  return {
    coeffs,
    motes,
    update(dt, windSpeed = 1.0) {
      time += dt;
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        const dx = Math.sin(time * 0.6 + m.phase) * 0.45 * windSpeed;
        const dy = Math.cos(time * 0.45 + m.phase * 1.3) * 0.18;
        m.entity.setLocalPosition(m.base.x + dx, m.base.y + dy, m.base.z);
      }
    },
  };
}

export class SedonaSunsetAtmosphereFxScript extends Script {
  static scriptName = 'sedonaSunsetAtmosphereFx';
  static attributes = {
    moteCount: { type: 'number', default: 180 },
    windSpeed: { type: 'number', default: 1.0 },
  };
  initialize() {
    this.fx = buildAtmosphere(this.app, { parent: this.entity, moteCount: this.moteCount });
  }
  update(dt) {
    if (this.fx) this.fx.update(dt, this.windSpeed);
  }
}
