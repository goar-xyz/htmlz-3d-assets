import { Script, Entity, Color, Vec3, SHADOW_PCF3 } from 'playcanvas';
import { computeAtmosphere, SUN_DIR as ATMOS_SUN_DIR } from './sedona_sunset_atmos_solver.js';

export const SUN_DIR = ATMOS_SUN_DIR;
export const EXPOSURE = 0.95;
const SCALE = 19.0;

const A = computeAtmosphere({ decompose: true, groundBand: true });
export const FOG = new Color(
  Math.min(1, A.sunTrans[0] * 0.95 + 0.14),
  Math.min(1, A.sunTrans[1] * 0.65 + 0.11),
  Math.min(1, A.sunTrans[2] * 0.55 + 0.12)
);

export function buildLights(app, parentEntity) {
  const root = parentEntity || app.root;

  const sun = new Entity('SedonaSunKeyLight');
  sun.addComponent('light', {
    type: 'directional',
    color: new Color(
      Math.min(1, A.sunTrans[0] * 1.15),
      Math.min(1, A.sunTrans[1] * 0.98),
      Math.min(1, A.sunTrans[2] * 0.85)
    ),
    intensity: 2.8,
    castShadows: true,
    shadowResolution: 2048,
    shadowDistance: 220,
    shadowBias: 0.08,
    normalOffsetBias: 0.04,
    shadowType: SHADOW_PCF3,
    numCascades: 3,
    cascadeDistribution: 0.55,
  });
  sun.setPosition(SUN_DIR.x * 120, SUN_DIR.y * 120, SUN_DIR.z * 120);
  sun.lookAt(Vec3.ZERO);
  root.addChild(sun);

  const skyBounce = new Entity('SedonaCanyonBounceLight');
  skyBounce.addComponent('light', {
    type: 'directional',
    color: new Color(0.58, 0.42, 0.52),
    intensity: 0.45,
    castShadows: false,
  });
  skyBounce.setPosition(-SUN_DIR.x * 80, 60, -SUN_DIR.z * 80);
  skyBounce.lookAt(Vec3.ZERO);
  root.addChild(skyBounce);

  if (app && app.scene) {
    app.scene.exposure = EXPOSURE;
    app.scene.ambientLight = new Color(0.28, 0.21, 0.26);
  }

  return { sun, skyBounce, exposure: EXPOSURE, scale: SCALE };
}

export function makeShadowRig(sunEntity, playerPos) {
  if (!sunEntity || !playerPos) return;
  const qx = Math.round(playerPos.x * 2) * 0.5;
  const qz = Math.round(playerPos.z * 2) * 0.5;
  sunEntity.setPosition(qx + SUN_DIR.x * 120, SUN_DIR.y * 120, qz + SUN_DIR.z * 120);
  sunEntity.lookAt(qx, 0, qz);
}

export class SedonaSunsetLightingShadowsScript extends Script {
  static scriptName = 'sedonaSunsetLightingShadows';
  initialize() {
    this.rig = buildLights(this.app, this.entity);
  }
  syncToTarget(pos) {
    makeShadowRig(this.rig?.sun, pos);
  }
}
