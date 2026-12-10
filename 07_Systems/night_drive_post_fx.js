import { Script, Color, Vec3 } from 'playcanvas';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

export const SKY_KEYFRAMES = [
  { t: 0.00, name: 'Golden Hour', elev: 9.5, sun: [1.0, 0.76, 0.48], sunI: 3.8, fog: [0.94, 0.71, 0.47], fogD: 0.00032, exp: 0.90, night: 0.0, star: 0.0, bloom: 0.30, ray: 0.34 },
  { t: 0.14, name: 'Dusk', elev: 1.5, sun: [1.0, 0.48, 0.28], sunI: 2.2, fog: [0.55, 0.32, 0.36], fogD: 0.00058, exp: 1.02, night: 0.35, star: 0.25, bloom: 0.65, ray: 0.85 },
  { t: 0.30, name: 'Night', elev: -6.0, sun: [0.55, 0.66, 0.92], sunI: 0.85, fog: [0.06, 0.09, 0.16], fogD: 0.00145, exp: 1.28, night: 1.0, star: 1.0, bloom: 0.92, ray: 0.15 },
  { t: 0.58, name: 'Deep Night', elev: -12.0, sun: [0.48, 0.58, 0.88], sunI: 0.65, fog: [0.04, 0.06, 0.12], fogD: 0.00160, exp: 1.32, night: 1.0, star: 1.0, bloom: 0.96, ray: 0.10 },
  { t: 0.74, name: 'Pre-Dawn', elev: -3.5, sun: [0.72, 0.60, 0.86], sunI: 1.15, fog: [0.34, 0.29, 0.47], fogD: 0.00122, exp: 1.26, night: 0.46, star: 0.46, bloom: 0.86, ray: 0.30 },
  { t: 0.82, name: 'Dawn', elev: -1.6, sun: [1.0, 0.63, 0.74], sunI: 1.85, fog: [0.73, 0.50, 0.62], fogD: 0.00068, exp: 1.12, night: 0.12, star: 0.12, bloom: 0.92, ray: 0.95 },
  { t: 0.89, name: 'Sunrise', elev: 2.2, sun: [1.0, 0.65, 0.38], sunI: 4.0, fog: [0.91, 0.60, 0.43], fogD: 0.00048, exp: 1.04, night: 0.0, star: 0.0, bloom: 0.86, ray: 1.45 },
  { t: 1.00, name: 'Golden Hour', elev: 9.5, sun: [1.0, 0.76, 0.48], sunI: 3.8, fog: [0.94, 0.71, 0.47], fogD: 0.00032, exp: 0.90, night: 0.0, star: 0.0, bloom: 0.30, ray: 0.34 },
];

export const COMPOSITE_FRAG_GLSL = `
uniform sampler2D uColorBuffer;
uniform float uTime;
uniform float uBlur;
uniform float uCA;
uniform float uGrain;
uniform float uVign;
uniform float uSat;
uniform float uContrast;
uniform float uLines;
varying vec2 vUv0;

float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main() {
  vec2 dir = vUv0 - 0.5;
  float d = length(dir);
  float ca = uCA * d * d * 3.4;

  vec3 col;
  col.r = texture2D(uColorBuffer, vUv0 - dir * ca).r;
  col.g = texture2D(uColorBuffer, vUv0).g;
  col.b = texture2D(uColorBuffer, vUv0 + dir * ca).b;

  if (uBlur > 0.0012) {
    float amt = uBlur * smoothstep(0.04, 0.78, d);
    vec3 acc = col;
    float sum = 1.0;
    for (int i = 1; i < 8; i++) {
      float t = float(i) / 7.0;
      float w = 1.0 - t * 0.62;
      acc += texture2D(uColorBuffer, vUv0 - dir * (t * amt)).rgb * w;
      sum += w;
    }
    col = acc / sum;
  }

  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(l), col, uSat);
  col = (col - 0.5) * uContrast + 0.5;
  col = max(col - 0.014, 0.0) / (1.0 - 0.014);
  col = clamp(col, 0.0, 4.0);
  col = mix(col, col * col * (3.0 - 2.0 * col), 0.34);

  if (uLines > 0.002) {
    float a = atan(dir.y, dir.x);
    float seed = floor(a * 34.0);
    float rnd = h21(vec2(seed, 3.0));
    float m = fract(rnd * 7.31 + uTime * 1.9 - d * 1.25);
    float streak = smoothstep(0.52, 1.0, d) * step(0.63, rnd);
    streak *= smoothstep(0.0, 0.22, m) * smoothstep(1.0, 0.55, m);
    col += vec3(1.0, 0.93, 0.84) * streak * uLines * 0.42;
  }

  col *= mix(1.0, smoothstep(0.95, 0.26, d), uVign);
  float g = h21(vUv0 * 1024.0 + uTime * 131.0);
  col += (g - 0.5) * uGrain * (1.0 - 0.55 * l);

  gl_FragColor = vec4(col, 1.0);
}
`;

export function evalSkyState(t) {
  const w = ((t % 1) + 1) % 1;
  let i = 0;
  while (i < SKY_KEYFRAMES.length - 2 && SKY_KEYFRAMES[i + 1].t <= w) i++;
  const a = SKY_KEYFRAMES[i], b = SKY_KEYFRAMES[i + 1];
  const u = smooth(a.t, b.t, w);
  return {
    name: u < 0.5 ? a.name : b.name,
    elev: lerp(a.elev, b.elev, u),
    sunI: lerp(a.sunI, b.sunI, u),
    fogD: lerp(a.fogD, b.fogD, u),
    exp: lerp(a.exp, b.exp, u),
    night: lerp(a.night, b.night, u),
    star: lerp(a.star, b.star, u),
    bloom: lerp(a.bloom, b.bloom, u),
    ray: lerp(a.ray, b.ray, u),
    sun: [lerp(a.sun[0], b.sun[0], u), lerp(a.sun[1], b.sun[1], u), lerp(a.sun[2], b.sun[2], u)],
    fog: [lerp(a.fog[0], b.fog[0], u), lerp(a.fog[1], b.fog[1], u), lerp(a.fog[2], b.fog[2], u)],
  };
}

export class NightDrivePostFx extends Script {
  static scriptName = 'nightDrivePostFx';

  cycleSeconds = 180;
  dayT = 0.30; // Default to Night
  sunLightName = 'DirectionalLight';

  initialize() {
    this._clock = 0;
    this._speed = 0;
    this._boostAmt = 0;
    this._sunLight = this.app.root.findByName(this.sunLightName);
    this._sunDir = new Vec3();

    this._onTelemetry = (tel) => {
      if (!tel) return;
      this._speed = Math.abs(tel.speed || 0);
      this._boostAmt = tel.boostAmt || 0;
    };
    this.app.on('car:telemetry', this._onTelemetry, this);
  }

  update(dt) {
    const stepDt = Math.min(dt, 0.05);
    this._clock += stepDt;
    if (this.cycleSeconds > 0) {
      this.dayT = (this.dayT + stepDt / this.cycleSeconds) % 1;
    }

    const sk = evalSkyState(this.dayT);
    const scene = this.app.scene;
    if (scene) {
      scene.fogColor = new Color(sk.fog[0], sk.fog[1], sk.fog[2]);
      scene.fogDensity = sk.fogD;
      scene.exposure = sk.exp;
    }

    if (this._sunLight && this._sunLight.light) {
      const az = 1.15 + this.dayT * 0.9;
      const el = (sk.elev * Math.PI) / 180;
      this._sunDir.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)).normalize();
      this._sunLight.light.color = new Color(sk.sun[0], sk.sun[1], sk.sun[2]);
      this._sunLight.light.intensity = sk.sunI;
    }

    const spdN = clamp(this._speed / 75, 0, 1);
    this.app.fire('postfx:uniforms', {
      uTime: this._clock,
      uBlur: spdN * 0.04 + this._boostAmt * 0.04,
      uLines: clamp((spdN - 0.65) * 2.5 + this._boostAmt, 0, 1),
      uCA: 0.0016 + this._boostAmt * 0.0024,
      nightFactor: sk.night,
      skyState: sk,
    });
  }

  destroy() {
    this.app.off('car:telemetry', this._onTelemetry, this);
  }
}
