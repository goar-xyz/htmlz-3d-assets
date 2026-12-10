import { Script, Color, Vec3, math } from 'playcanvas';

const C = (hex) => {
  const r = ((hex >> 16) & 255) / 255;
  const g = ((hex >> 8) & 255) / 255;
  const b = (hex & 255) / 255;
  return new Color(r, g, b);
};

const KEYS = [
  { t: 0.00, sunElev: 6.5, sunCol: C(0xffa552), sunInt: 3.7, zenith: C(0x6a8cb6), horizon: C(0xffb565), mid: C(0xd9ccac), glow: C(0xff9a42), glowAmt: 1.00,
    hemiSky: C(0xa9bfe6), hemiGnd: C(0x7a6238), hemiInt: 0.90, fog: C(0xf0bb85), fogDen: 0.0030, stars: 0.0, moon: 0.0, exposure: 0.98, cloudLit: C(0xffcf8f), cloudDark: C(0xb08a78), trans: 1.0 },
  { t: 0.18, sunElev: 3.3, sunCol: C(0xff8c3d), sunInt: 3.3, zenith: C(0x5c7dac), horizon: C(0xff9c52), mid: C(0xd8b792), glow: C(0xff8338), glowAmt: 1.15,
    hemiSky: C(0xa0b0dc), hemiGnd: C(0x775636), hemiInt: 0.88, fog: C(0xeea673), fogDen: 0.0034, stars: 0.0, moon: 0.0, exposure: 1.02, cloudLit: C(0xffb777), cloudDark: C(0xa07676), trans: 1.0 },
  { t: 0.34, sunElev: 0.3, sunCol: C(0xff6a30), sunInt: 1.7, zenith: C(0x435f9a), horizon: C(0xf48a50), mid: C(0xb89a9a), glow: C(0xff6431), glowAmt: 1.20,
    hemiSky: C(0x8d98c8), hemiGnd: C(0x66493a), hemiInt: 0.86, fog: C(0xd38a6c), fogDen: 0.0040, stars: 0.02, moon: 0.0, exposure: 1.12, cloudLit: C(0xf58a62), cloudDark: C(0x6f5c78), trans: 0.8 },
  { t: 0.48, sunElev: -4.0, sunCol: C(0xff5a30), sunInt: 0.0, zenith: C(0x2a3f7e), horizon: C(0x8a7596), mid: C(0x4a5b9a), glow: C(0xe0683e), glowAmt: 0.80,
    hemiSky: C(0x7e92c8), hemiGnd: C(0x47506a), hemiInt: 0.80, fog: C(0x5a628e), fogDen: 0.0046, stars: 0.14, moon: 0.0, exposure: 1.26, cloudLit: C(0xa8708a), cloudDark: C(0x35365c), trans: 0.25 },
  { t: 0.64, sunElev: -9.0, sunCol: C(0xff5a30), sunInt: 0.0, zenith: C(0x1b2a60), horizon: C(0x46508c), mid: C(0x2e3f7e), glow: C(0x9a5650), glowAmt: 0.32,
    hemiSky: C(0x6276c2), hemiGnd: C(0x2c3654), hemiInt: 0.52, fog: C(0x333f70), fogDen: 0.0048, stars: 0.5, moon: 0.4, exposure: 1.3, cloudLit: C(0x4a4a72), cloudDark: C(0x171c38), trans: 0.0 },
  { t: 0.82, sunElev: -14.0, sunCol: C(0xff5a30), sunInt: 0.0, zenith: C(0x111827), horizon: C(0x2b3044), mid: C(0x1a2134), glow: C(0x3a3a60), glowAmt: 0.2,
    hemiSky: C(0x7088c4), hemiGnd: C(0x1c2440), hemiInt: 0.30, fog: C(0x1c2646), fogDen: 0.0046, stars: 0.9, moon: 0.8, exposure: 1.2, cloudLit: C(0x263258), cloudDark: C(0x0e1430), trans: 0.0 },
  { t: 1.00, sunElev: -18.0, sunCol: C(0xff5a30), sunInt: 0.0, zenith: C(0x0e131f), horizon: C(0x282c3c), mid: C(0x171c2c), glow: C(0x2a2e52), glowAmt: 0.15,
    hemiSky: C(0x748cc4), hemiGnd: C(0x1c2440), hemiInt: 0.27, fog: C(0x1a2340), fogDen: 0.0044, stars: 1.0, moon: 1.0, exposure: 1.18, cloudLit: C(0x222c54), cloudDark: C(0x0c1230), trans: 0.0 },
];

export const SUN_AZ = Math.atan2(0.30, -1.0);
export const MOON_DIR = new Vec3(0.62, 0.50, 0.60).normalize();
export const MOON_COL = C(0x9fb6ff);

/**
 * Dusk-to-night atmosphere, sun/moon key light, and fog interpolation controller for Firefly Jar.
 */
export class FireflyJarTimeOfDay extends Script {
  static scriptName = 'fireflyJarTimeOfDay';

  value = 0;
  sunDir = new Vec3(-1, 0.15, 0.3).normalize();
  lightDir = new Vec3(-1, 0.15, 0.3).normalize();
  lightCol = new Color(1, 0.65, 0.32);

  state = {
    sunElev: 8,
    sunInt: 1,
    hemiInt: 1,
    exposure: 1,
    moon: 0,
    stars: 0,
    fogDen: 0.004,
    trans: 1,
    glowAmt: 1,
    sunCol: new Color(),
    hemiSky: new Color(),
    hemiGnd: new Color(),
    fog: new Color(),
    zenith: new Color(),
    horizon: new Color(),
    mid: new Color(),
    glow: new Color(),
    cloudLit: new Color(),
    cloudDark: new Color(),
  };

  initialize() {
    this.set(0);
  }

  set(t) {
    t = math.clamp(t, 0, 1);
    this.value = t;
    let i = 0;
    while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
    const a = KEYS[i];
    const b = KEYS[i + 1];
    let k = (t - a.t) / (b.t - a.t);
    k = k * k * (3 - 2 * k);

    const s = this.state;
    const lerpCol = (key, target) => target.lerp(a[key], b[key], k);
    const lerpNum = (key) => math.lerp(a[key], b[key], k);

    s.sunElev = lerpNum('sunElev');
    s.sunInt = lerpNum('sunInt');
    s.hemiInt = lerpNum('hemiInt');
    s.exposure = lerpNum('exposure');
    s.moon = lerpNum('moon');
    s.stars = lerpNum('stars');
    s.fogDen = lerpNum('fogDen');
    s.trans = lerpNum('trans');
    s.glowAmt = lerpNum('glowAmt');

    lerpCol('sunCol', s.sunCol);
    lerpCol('hemiSky', s.hemiSky);
    lerpCol('hemiGnd', s.hemiGnd);
    lerpCol('fog', s.fog);
    lerpCol('zenith', s.zenith);
    lerpCol('horizon', s.horizon);
    lerpCol('mid', s.mid);
    lerpCol('glow', s.glow);
    lerpCol('cloudLit', s.cloudLit);
    lerpCol('cloudDark', s.cloudDark);

    const el = s.sunElev * math.DEG_TO_RAD;
    this.sunDir.set(Math.cos(SUN_AZ) * Math.cos(el), Math.sin(el), Math.sin(SUN_AZ) * Math.cos(el)).normalize();

    if (s.sunInt > 0.001) {
      this.lightDir.copy(this.sunDir);
      this.lightCol.set(s.sunCol.r * s.sunInt, s.sunCol.g * s.sunInt, s.sunCol.b * s.sunInt);
    } else {
      const moonInt = 0.62 * s.moon;
      this.lightDir.copy(MOON_DIR);
      this.lightCol.set(MOON_COL.r * moonInt, MOON_COL.g * moonInt, MOON_COL.b * moonInt);
    }

    const scene = this.app?.scene;
    if (scene) {
      scene.ambientLight.set(s.hemiSky.r * s.hemiInt, s.hemiSky.g * s.hemiInt, s.hemiSky.b * s.hemiInt);
      if (scene.fog) {
        scene.fog.color.copy(s.fog);
        scene.fog.density = s.fogDen;
      }
      scene.exposure = s.exposure;
    }

    const keyLight = this.app?.root?.findByName?.('SunLight') || this.entity;
    if (keyLight?.light) {
      keyLight.light.color.copy(s.sunInt > 0.001 ? s.sunCol : MOON_COL);
      keyLight.light.intensity = s.sunInt > 0.001 ? s.sunInt : 0.62 * s.moon;
      keyLight.lookAt(
        keyLight.getPosition().x - this.lightDir.x,
        keyLight.getPosition().y - this.lightDir.y,
        keyLight.getPosition().z - this.lightDir.z
      );
    }

    return s;
  }
}
