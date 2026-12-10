import { Script, Color, FOG_EXP2, math } from 'playcanvas';

/**
 * Time-of-day lighting, skybox, fog, and sun orientation controller.
 * Supports four presets: dawn, morning, golden, night.
 */
export class RiverMorningTimeOfDay extends Script {
  static scriptName = 'riverMorningTimeOfDay';

  /** @attribute */
  preset = 'morning';

  /** @attribute */
  sunEntityName = 'SunLight';

  /** @attribute */
  autoCycle = false;

  /** @attribute */
  cycleSpeed = 0.015;

  static PRESETS = {
    dawn: {
      azDeg: 72,
      elDeg: 7.5,
      sunColor: [1.0, 0.68, 0.42],
      sunIntensity: 1.65,
      ambient: [0.34, 0.36, 0.48],
      fogColor: [0.68, 0.62, 0.64],
      fogDensity: 0.0048,
      exposure: 0.95,
    },
    morning: {
      azDeg: 50,
      elDeg: 20.2,
      sunColor: [1.0, 0.88, 0.72],
      sunIntensity: 2.35,
      ambient: [0.42, 0.48, 0.56],
      fogColor: [0.76, 0.82, 0.84],
      fogDensity: 0.0032,
      exposure: 1.05,
    },
    golden: {
      azDeg: -145,
      elDeg: 6.2,
      sunColor: [1.0, 0.58, 0.28],
      sunIntensity: 1.95,
      ambient: [0.38, 0.31, 0.36],
      fogColor: [0.85, 0.63, 0.48],
      fogDensity: 0.0042,
      exposure: 0.98,
    },
    night: {
      azDeg: -40,
      elDeg: 32.0,
      sunColor: [0.38, 0.48, 0.72],
      sunIntensity: 0.32,
      ambient: [0.06, 0.09, 0.16],
      fogColor: [0.05, 0.07, 0.13],
      fogDensity: 0.0055,
      exposure: 0.78,
    },
  };

  _sun = null;
  _cyclePhase = 0.25;

  initialize() {
    this._sun = this.app.root.findByName(this.sunEntityName);
    this.applyPreset(this.preset);
    this.app.on('riverMorning:setTimeOfDay', this.applyPreset, this);
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this._onKey);
    }
  }

  _onKey = (e) => {
    if (e.key === '1') this.applyPreset('dawn');
    else if (e.key === '2') this.applyPreset('morning');
    else if (e.key === '3') this.applyPreset('golden');
    else if (e.key === '4') this.applyPreset('night');
  };

  applyPreset(name) {
    const cfg = RiverMorningTimeOfDay.PRESETS[name] || RiverMorningTimeOfDay.PRESETS.morning;
    this.preset = name;

    if (this._sun) {
      const az = cfg.azDeg * math.DEG_TO_RAD;
      const el = cfg.elDeg * math.DEG_TO_RAD;
      this._sun.setEulerAngles(-cfg.elDeg, cfg.azDeg, 0);
      if (this._sun.light) {
        this._sun.light.color = new Color(cfg.sunColor[0], cfg.sunColor[1], cfg.sunColor[2]);
        this._sun.light.intensity = cfg.sunIntensity;
      }
      this._sunDir = {
        x: Math.cos(el) * Math.sin(az),
        y: Math.sin(el),
        z: Math.cos(el) * Math.cos(az),
      };
    }

    if (this.app.scene) {
      this.app.scene.ambientLight = new Color(cfg.ambient[0], cfg.ambient[1], cfg.ambient[2]);
      this.app.scene.fog = FOG_EXP2;
      this.app.scene.fogColor = new Color(cfg.fogColor[0], cfg.fogColor[1], cfg.fogColor[2]);
      this.app.scene.fogDensity = cfg.fogDensity;
      this.app.scene.exposure = cfg.exposure;
    }
    this.app.fire('riverMorning:timeOfDayChanged', name, cfg);
  }

  update(dt) {
    if (!this.autoCycle) return;
    this._cyclePhase = (this._cyclePhase + dt * this.cycleSpeed) % 1;
    const order = ['dawn', 'morning', 'golden', 'night'];
    const idx = Math.floor(this._cyclePhase * order.length) % order.length;
    if (order[idx] !== this.preset) {
      this.applyPreset(order[idx]);
    }
  }

  destroy() {
    this.app.off('riverMorning:setTimeOfDay', this.applyPreset, this);
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._onKey);
    }
  }
}
