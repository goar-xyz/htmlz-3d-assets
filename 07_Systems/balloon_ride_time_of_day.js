import { Script, Color } from 'playcanvas';

export const PRESETS = ['sunrise', 'golden', 'sunset', 'blue'];

const LOOKS = {
  sunrise: {
    az: 78, el: 8,
    sun: [1.0, 0.78, 0.56],
    sky: [0.58, 0.74, 0.88],
    fog: [0.85, 0.78, 0.70],
    fogD: 0.00018,
    ambient: [0.38, 0.36, 0.42],
  },
  golden: {
    az: 245, el: 12,
    sun: [1.0, 0.85, 0.62],
    sky: [0.42, 0.64, 0.85],
    fog: [0.88, 0.79, 0.66],
    fogD: 0.00016,
    ambient: [0.42, 0.38, 0.36],
  },
  sunset: {
    az: 262, el: 4,
    sun: [1.0, 0.55, 0.32],
    sky: [0.34, 0.38, 0.58],
    fog: [0.84, 0.54, 0.44],
    fogD: 0.00022,
    ambient: [0.32, 0.28, 0.36],
  },
  blue: {
    az: 275, el: -3,
    sun: [0.35, 0.42, 0.65],
    sky: [0.10, 0.16, 0.30],
    fog: [0.16, 0.22, 0.36],
    fogD: 0.00026,
    ambient: [0.22, 0.26, 0.38],
  },
};

const lerp = (a, b, t) => a + (b - a) * t;

export class BalloonRideTimeOfDay extends Script {
  static scriptName = 'balloonRideTimeOfDay';

  sunEntity = null;
  cameraEntity = null;
  preset = 'golden';

  initialize() {
    this.index = Math.max(0, PRESETS.indexOf(this.preset));
    this.targetIndex = this.index;
    this.blend = 1;
    this._sunColor = new Color();
    this._fogColor = new Color();
    this._ambientColor = new Color();

    this.applyPreset(PRESETS[this.index]);
    this.app.on('balloon_ride:next_time_of_day', () => {
      this.targetIndex = (this.targetIndex + 1) % PRESETS.length;
      this.blend = 0;
    });
  }

  applyPreset(name) {
    const L = LOOKS[name] || LOOKS.golden;
    if (this.sunEntity?.light) {
      this._sunColor.set(L.sun[0], L.sun[1], L.sun[2]);
      this.sunEntity.light.color = this._sunColor;
      this.sunEntity.setEulerAngles(90 - L.el, L.az, 0);
    }
    if (this.app.scene) {
      this._ambientColor.set(L.ambient[0], L.ambient[1], L.ambient[2]);
      this.app.scene.ambientLight = this._ambientColor;
      if (this.app.scene.fog) {
        this._fogColor.set(L.fog[0], L.fog[1], L.fog[2]);
        this.app.scene.fog.color = this._fogColor;
        this.app.scene.fog.density = L.fogD;
      }
    }
    if (this.cameraEntity?.camera) {
      this.cameraEntity.camera.clearColor = new Color(L.sky[0], L.sky[1], L.sky[2], 1);
    }
    this.app.fire('balloon_ride:time_of_day_changed', name, L);
  }

  update(dt) {
    if (this.blend >= 1) return;
    this.blend = Math.min(1, this.blend + dt * 0.8);
    if (this.blend >= 1) {
      this.index = this.targetIndex;
      this.applyPreset(PRESETS[this.index]);
      return;
    }
    const A = LOOKS[PRESETS[this.index]];
    const B = LOOKS[PRESETS[this.targetIndex]];
    const t = this.blend;
    if (this.sunEntity?.light) {
      this._sunColor.set(lerp(A.sun[0], B.sun[0], t), lerp(A.sun[1], B.sun[1], t), lerp(A.sun[2], B.sun[2], t));
      this.sunEntity.light.color = this._sunColor;
      this.sunEntity.setEulerAngles(90 - lerp(A.el, B.el, t), lerp(A.az, B.az, t), 0);
    }
  }
}
