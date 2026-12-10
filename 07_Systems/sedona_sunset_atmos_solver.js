import { Script, Vec3 } from 'playcanvas';

export const SUN_EL_DEG = 15.0;
export const SUN_AZ_DEG = 9.0;
export const SUN_EL = SUN_EL_DEG * Math.PI / 180;
export const SUN_AZ = SUN_AZ_DEG * Math.PI / 180;
export const SUN_DIR = new Vec3(
  Math.cos(SUN_EL) * Math.sin(SUN_AZ),
  Math.sin(SUN_EL),
  -Math.cos(SUN_EL) * Math.cos(SUN_AZ)
).normalize();

export const MIE_G = 0.76;
export const MIE_G_NARROW = 0.96;
export const MIE_W_NARROW = 0.14;
export const GROUND_ALBEDO = [0.34, 0.14, 0.08];
export const SKY_V_WARP = 'v = 0.5 + 0.5 * sign(y) * sqrt(abs(y))';

const WAVELENGTHS = [650, 550, 450];
const BETA_R_BASE = [0.0058, 0.0135, 0.0331];
const BETA_M_BASE = 0.0042;
const BETA_O3_BASE = [0.0021, 0.0036, 0.0002];

function airMass(sinEl) {
  const s = Math.max(0.015, sinEl);
  return 1 / (s + 0.15 * Math.pow(Math.max(0.1, Math.asin(s) * 180 / Math.PI + 3.885), -1.253));
}

function hgPhase(cosTheta, g) {
  const g2 = g * g;
  return (1 - g2) / (4 * Math.PI * Math.pow(Math.max(1e-4, 1 + g2 - 2 * g * cosTheta), 1.5));
}

export function specToRGB(spec) {
  return [spec[0], spec[1], spec[2]];
}

export function specLum(rgb) {
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

export function computeAtmosphere(opts = {}) {
  const SKY_W = 128;
  const SKY_H = 64;
  const lut = new Float32Array(SKY_W * SKY_H * 4);
  const amSun = airMass(SUN_DIR.y);

  const sunTrans = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    const tau = (BETA_R_BASE[c] * 1.0 + BETA_M_BASE * 1.15 + BETA_O3_BASE[c]) * amSun * 18.0;
    sunTrans[c] = Math.exp(-tau);
  }

  for (let iy = 0; iy < SKY_H; iy++) {
    const v = iy / (SKY_H - 1);
    const s = 2 * v - 1;
    const dirY = Math.sign(s) * s * s;
    const horiz = Math.sqrt(Math.max(0, 1 - dirY * dirY));
    const amView = dirY > 0 ? airMass(dirY) : airMass(0.02);

    for (let ix = 0; ix < SKY_W; ix++) {
      const az = (ix / SKY_W) * Math.PI * 2;
      const dx = Math.sin(az) * horiz;
      const dz = -Math.cos(az) * horiz;
      const cosTheta = dx * SUN_DIR.x + dirY * SUN_DIR.y + dz * SUN_DIR.z;

      const phaseR = (3 / (16 * Math.PI)) * (1 + cosTheta * cosTheta);
      const phaseM = (1 - MIE_W_NARROW) * hgPhase(cosTheta, MIE_G) + MIE_W_NARROW * hgPhase(cosTheta, MIE_G_NARROW);

      const idx = (iy * SKY_W + ix) * 4;
      for (let c = 0; c < 3; c++) {
        const rayleigh = BETA_R_BASE[c] * phaseR * Math.min(24, amView * 10);
        const mie = BETA_M_BASE * phaseM * Math.min(18, amView * 6);
        let rad = (rayleigh + mie) * (0.45 + 0.55 * sunTrans[c]) * 3.2;
        if (dirY < 0) {
          rad = rad * 0.35 + GROUND_ALBEDO[c] * sunTrans[c] * 0.25;
        }
        lut[idx + c] = rad;
      }
      lut[idx + 3] = 1.0;
    }
  }

  return {
    SKY_W,
    SKY_H,
    lut,
    sunTrans,
    sunDir: SUN_DIR.clone(),
    groundAlbedo: GROUND_ALBEDO.slice(),
    wavelengths: WAVELENGTHS.slice(),
    options: opts,
  };
}

export class SedonaSunsetAtmosSolverScript extends Script {
  static scriptName = 'sedonaSunsetAtmosSolver';
  initialize() {
    this.atmosphere = computeAtmosphere({ decompose: true, groundBand: true });
  }
}
