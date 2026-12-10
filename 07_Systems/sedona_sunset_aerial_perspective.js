import { Script, Color, FOG_EXP2 } from 'playcanvas';

export function aerialCoeffs(sunDir, fogColor) {
  return {
    sunDir: sunDir ? [sunDir.x, sunDir.y, sunDir.z] : [0.15, 0.26, -0.95],
    fogRgb: fogColor ? [fogColor.r, fogColor.g, fogColor.b] : [0.76, 0.48, 0.36],
    betaRayleigh: 0.00055,
    betaMie: 0.00085,
    scaleHeight: 1200,
  };
}

export function aerialModel(dist, elev, coeffs) {
  const c = coeffs || aerialCoeffs();
  const ext = Math.exp(-dist * (c.betaRayleigh + c.betaMie) * Math.exp(-Math.max(0, elev) / c.scaleHeight));
  return { transmittance: ext, inscatter: 1 - ext };
}

export function installAerial(app, options = {}) {
  if (!app || !app.scene) return null;
  const fogColor = options.fogColor || new Color(0.76, 0.48, 0.36);
  const density = options.density ?? 0.0014;
  app.scene.fog.type = FOG_EXP2;
  app.scene.fog.color.copy(fogColor);
  app.scene.fog.density = density;
  return aerialCoeffs(options.sunDir, fogColor);
}

export class SedonaSunsetAerialPerspectiveScript extends Script {
  static scriptName = 'sedonaSunsetAerialPerspective';
  static attributes = {
    fogDensity: { type: 'number', default: 0.0014 },
  };
  initialize() {
    this.coeffs = installAerial(this.app, { density: this.fogDensity });
  }
}
