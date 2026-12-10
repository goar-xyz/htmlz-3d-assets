import { Script, Entity } from 'playcanvas';
import { rng } from './sedona_sunset_noise.js';

export function planVegetation(path, seed = 4208) {
  const rand = rng(seed);
  const placements = [];
  const totalLen = path?.length ?? 300;

  for (let s = 8; s < totalLen - 12; s += 4.5) {
    const p = path ? path.posAt(s) : { x: 0, z: -s, yaw: 0 };
    const side = rand() > 0.5 ? 1 : -1;
    const u = side * (3.5 + rand() * 8.5);
    const roll = rand();
    const kind = roll < 0.18 ? 'prickly_pear'
      : roll < 0.34 ? 'agave'
      : roll < 0.92 ? 'desert_tuft'
      : 'juniper_tree';
    placements.push({
      kind,
      x: p.x + u,
      y: 0,
      z: p.z + (rand() - 0.5) * 3.0,
      yaw: rand() * 360,
      scale: 0.75 + rand() * 0.55,
    });
  }
  return placements;
}

export function buildVegetation(app, parentEntity, path, assetTemplates = {}) {
  const root = parentEntity || app?.root;
  const plan = planVegetation(path);
  const instances = [];

  if (root) {
    for (let i = 0; i < plan.length; i++) {
      const item = plan[i];
      const tpl = assetTemplates[item.kind];
      const e = tpl ? tpl.instantiate() : new Entity(`Veg_${item.kind}_${i}`);
      e.setLocalPosition(item.x, item.y, item.z);
      e.setLocalEulerAngles(0, item.yaw, 0);
      e.setLocalScale(item.scale, item.scale, item.scale);
      root.addChild(e);
      instances.push({ entity: e, ...item, phase: i * 0.37 });
    }
  }
  return { plan, instances };
}

export class SedonaSunsetVegetationSystemScript extends Script {
  static scriptName = 'sedonaSunsetVegetationSystem';
  static attributes = {
    windStrength: { type: 'number', default: 1.0 },
  };
  initialize() {
    this.time = 0;
    this.veg = buildVegetation(this.app, this.entity, null, {});
  }
  update(dt) {
    this.time += dt;
    const list = this.veg?.instances || [];
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (item.kind === 'desert_tuft') {
        const sway = Math.sin(this.time * 2.1 + item.phase) * 2.5 * this.windStrength;
        item.entity.setLocalEulerAngles(sway, item.yaw, sway * 0.5);
      }
    }
  }
}
