import { Script, Color } from 'playcanvas';

export const PRESETS = ['afternoon', 'golden', 'sunset', 'dusk'];

const LOOKS = {
  afternoon: {
    az: -150, el: 34,
    sun: [1.0, 0.96, 0.88], sunIntensity: 1.5,
    ambient: [0.46, 0.56, 0.72],
    fog: [0.78, 0.88, 0.96], fogDensity: 0.0007,
  },
  golden: {
    az: -72, el: 12,
    sun: [1.0, 0.79, 0.54], sunIntensity: 1.35,
    ambient: [0.52, 0.51, 0.68],
    fog: [0.89, 0.83, 0.70], fogDensity: 0.0011,
  },
  sunset: {
    az: -160, el: 4.5,
    sun: [0.97, 0.68, 0.51], sunIntensity: 1.1,
    ambient: [0.44, 0.37, 0.59],
    fog: [0.56, 0.48, 0.66], fogDensity: 0.0009,
  },
  dusk: {
    az: -165, el: -1.5,
    sun: [0.58, 0.46, 0.72], sunIntensity: 0.45,
    ambient: [0.22, 0.25, 0.45],
    fog: [0.24, 0.22, 0.40], fogDensity: 0.0013,
  },
};

export class SummerCycleTimeOfDay extends Script {
  static scriptName = 'summerCycleTimeOfDay';

  /** @attribute */
  preset = 'afternoon';
  /** @attribute */
  sunLightEntity = null;

  initialize() {
    this._t = 0;
    this._idx = Math.max(0, PRESETS.indexOf(this.preset));
    this.applyPreset(PRESETS[this._idx]);
  }

  cyclePreset() {
    this._idx = (this._idx + 1) % PRESETS.length;
    this.preset = PRESETS[this._idx];
    this.applyPreset(this.preset);
    return this.preset;
  }

  applyPreset(name) {
    const look = LOOKS[name] || LOOKS.afternoon;
    const scene = this.app.scene;
    if (scene) {
      scene.ambientLight = new Color(look.ambient[0], look.ambient[1], look.ambient[2]);
      scene.fogColor = new Color(look.fog[0], look.fog[1], look.fog[2]);
      scene.fogDensity = look.fogDensity;
    }
    const sun = this.sunLightEntity || this.entity;
    if (sun && sun.light) {
      sun.light.color = new Color(look.sun[0], look.sun[1], look.sun[2]);
      sun.light.intensity = look.sunIntensity;
      sun.setEulerAngles(90 - look.el, look.az, 0);
    }
  }
}
