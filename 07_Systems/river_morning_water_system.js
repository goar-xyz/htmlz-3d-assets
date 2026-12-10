import { Script, Vec2 } from 'playcanvas';

/**
 * River flow field, channel geometry queries, surface height, and animated UV scrolling.
 * Models the riffle -> pool -> tail-out river profile along +X.
 */
export class RiverMorningWaterSystem extends Script {
  static scriptName = 'riverMorningWaterSystem';

  /** @attribute */
  flowSpeedMultiplier = 1.0;

  /** @attribute */
  poolLevelY = 0.0;

  _time = 0;
  _waterMeshes = [];

  static CONTROL_POINTS = [
    [-128, -4.5, 1.35, 6.2],
    [-70, -2.0, 0.82, 6.5],
    [-26, 0.8, 0.25, 7.2],
    [-8, 0.2, 0.0, 9.5],
    [12, 0.0, 0.0, 10.5],
    [30, -0.4, 0.0, 8.2],
    [68, -2.6, -0.35, 6.8],
    [128, -5.0, -0.95, 6.4],
  ];

  initialize() {
    this._collectMaterials();
    this.app.fire('riverMorning:waterReady', this);
  }

  _collectMaterials() {
    this._waterMeshes = [];
    this.entity.find((node) => {
      if (node.render) {
        for (const mi of node.render.meshInstances) {
          if (mi.material) this._waterMeshes.push(mi.material);
        }
      }
      return false;
    });
  }

  sampleRiver(x, z) {
    const pts = RiverMorningWaterSystem.CONTROL_POINTS;
    let i = 0;
    while (i < pts.length - 2 && x > pts[i + 1][0]) i++;
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const t = Math.max(0, Math.min(1, (x - p0[0]) / (p1[0] - p0[0] || 1)));
    const s = t * t * (3 - 2 * t);

    const cz = p0[1] + (p1[1] - p0[1]) * s;
    const waterY = (p0[2] + (p1[2] - p0[2]) * s) + this.poolLevelY;
    const halfWidth = p0[3] + (p1[3] - p0[3]) * s;

    const dzdx = (p1[1] - p0[1]) / (p1[0] - p0[0] || 1);
    const len = Math.hypot(1, dzdx) || 1;
    const tx = 1 / len;
    const tz = dzdx / len;

    const distFromCenter = Math.abs(z - cz);
    const edgeDist = halfWidth - distFromCenter;
    const inPool = x >= -8 && x <= 30;
    const baseSpeed = inPool ? 0.32 : 1.35;
    const depth = edgeDist > 0 ? Math.min(2.4, (edgeDist / halfWidth) * (inPool ? 2.4 : 0.85)) : 0;

    return {
      centerZ: cz,
      waterY,
      halfWidth,
      edgeDist,
      depth,
      inWater: edgeDist > 0,
      flowDir: new Vec2(tx, tz),
      speed: baseSpeed * this.flowSpeedMultiplier,
    };
  }

  getWaterHeight(x, z) {
    return this.sampleRiver(x, z).waterY;
  }

  update(dt) {
    this._time += dt;
    const uOff = (this._time * 0.08 * this.flowSpeedMultiplier) % 1;
    const vOff = (this._time * 0.025 * this.flowSpeedMultiplier) % 1;
    for (const mat of this._waterMeshes) {
      if (mat.diffuseMapOffset) {
        mat.diffuseMapOffset.set(uOff, vOff);
      }
      if (mat.normalMapOffset) {
        mat.normalMapOffset.set(uOff * 1.4, -vOff * 1.2);
      }
      mat.update();
    }
  }
}
