import { Script, Color, Vec3 } from 'playcanvas';

const lerp = (a, b, t) => a + (b - a) * t;
const deg = (d) => (d * Math.PI) / 180;
const c = (hex) => {
  const r = ((hex >> 16) & 255) / 255;
  const g = ((hex >> 8) & 255) / 255;
  const b = (hex & 255) / 255;
  return new Color(r, g, b, 1);
};

const AFTERNOON = {
  sunElevation: 43,
  sunAzimuth: -55,
  sunColor: c(0xfff0d6),
  sunIntensity: 4.25,
  zenith: c(0x4076b4),
  mid: c(0x70a6d6),
  horizon: c(0xc4dcee),
  haze: c(0xa6c3e1),
  glow: c(0xfff2d2),
  hazeDensity: 0.00054,
  hemiSky: c(0xb4d2f6),
  hemiGround: c(0xaa9a72),
  hemiIntensity: 0.55,
  envIntensity: 0.48,
  cloudLit: c(0xffffff),
  cloudShade: c(0x9db8da),
  exposure: 1.0,
  lamps: 0,
};

const GOLDEN = {
  sunElevation: 14,
  sunAzimuth: -76,
  sunColor: c(0xffac52),
  sunIntensity: 4.8,
  zenith: c(0x3a6aa8),
  mid: c(0x7ea8d6),
  horizon: c(0xffcb8c),
  haze: c(0xf2c291),
  glow: c(0xffa844),
  hazeDensity: 0.00054,
  hemiSky: c(0xb7c9f6),
  hemiGround: c(0xb8844e),
  hemiIntensity: 0.82,
  envIntensity: 0.6,
  cloudLit: c(0xffcd8c),
  cloudShade: c(0xa092b4),
  exposure: 1.22,
  lamps: 1,
};

export function timeOfDay(h, out = {}) {
  const t = Math.max(0, Math.min(1, h));
  for (const key of Object.keys(AFTERNOON)) {
    const a = AFTERNOON[key], b = GOLDEN[key];
    if (a instanceof Color) {
      out[key] = (out[key] ?? new Color()).lerp(a, b, t);
    } else {
      out[key] = lerp(a, b, t);
    }
  }
  const el = deg(out.sunElevation), az = deg(out.sunAzimuth);
  out.sunDir = (out.sunDir ?? new Vec3()).set(
    Math.sin(az) * Math.cos(el),
    Math.sin(el),
    Math.cos(az) * Math.cos(el),
  );
  out.h = t;
  return out;
}

export class CoasterTimeOfDay extends Script {
  static scriptName = 'coasterTimeOfDay';
  static attributes = {
    hourBlend: { type: 'number', default: 0.25 },
  };
  initialize() {
    this.state = timeOfDay(this.hourBlend ?? 0.25);
  }
  applyToScene(sunEntity) {
    const s = timeOfDay(this.hourBlend ?? 0.25, this.state);
    if (sunEntity?.light) {
      sunEntity.light.color = s.sunColor;
      sunEntity.light.intensity = s.sunIntensity * 0.45;
      sunEntity.lookAt(new Vec3(-s.sunDir.x, -s.sunDir.y, -s.sunDir.z));
    }
    if (this.app?.scene) {
      this.app.scene.ambientLight = s.hemiSky;
      this.app.scene.exposure = s.exposure;
      if (this.app.scene.fog) {
        this.app.scene.fog.color = s.haze;
        this.app.scene.fog.density = s.hazeDensity;
      }
    }
    return s;
  }
}
