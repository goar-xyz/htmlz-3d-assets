import { Script, Vec3 } from 'playcanvas';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sst = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const catmullRom = (a, b, c, d, t) =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

function evalSpline(keys, t) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const k0 = keys[Math.max(0, i - 1)];
  const k1 = keys[i];
  const k2 = keys[i + 1];
  const k3 = keys[Math.min(keys.length - 1, i + 2)];
  const u = clamp((t - k1[0]) / Math.max(1e-5, k2[0] - k1[0]), 0, 1);
  const out = [];
  for (let j = 1; j < k1.length; j++) {
    out.push(catmullRom(k0[j], k1[j], k2[j], k3[j], u));
  }
  return out;
}

const easeSpline = (u) => {
  const c = clamp(u, 0, 1);
  return c + (c * c * (3 - 2 * c) - c) * 0.7;
};

export const SKY_ISLANDS_SHOTS = [
  { duration: 9, keys: [[0, 124, -58, 330, 40, -20, 0, 38], [1, 112, 18, 300, 0, 36, 0, 36]], dofFocus: 1, dofStrength: 0 },
  { duration: 8, keys: [[0, 112, 6, 120, 88, 2, -20, 40], [0.5, 88, -1, -10, 62, 2, -130, 40], [1, 62, 3, -112, 20, 12, -330, 40]], dofFocus: 8, dofStrength: 0.3 },
  { duration: 10, keys: [[0, 30, 58, 200, -20, 40, -80, 38], [0.5, 48, 86, 370, -20, 40, -80, 36], [1, 70, 120, 560, -20, 40, -80, 34]], dofFocus: 42, dofStrength: 0.4 },
];

export class SkyIslandsCameraRig extends Script {
  static scriptName = 'skyIslandsCameraRig';

  cinematicMode = true;
  demoReel = false;
  switchToFlightOnClick = true;

  initialize() {
    this.time = 0;
    this.fade = 1;
    this._target = new Vec3();
    this._pos = new Vec3();
    this._onPointerDown = () => {
      if (this.cinematicMode && this.switchToFlightOnClick) {
        this.cinematicMode = false;
        this.app.fire('sky_islands:set_flight_active', true);
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('pointerdown', this._onPointerDown);
    }
    this.app.fire('sky_islands:set_flight_active', !this.cinematicMode);
    this.on('destroy', () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('pointerdown', this._onPointerDown);
      }
    });
  }

  update(dt) {
    if (!this.cinematicMode) return;
    this.time += Math.min(dt, 0.05);

    let k;
    let dofFocus = 1;
    let dofStrength = 0;
    if (this.demoReel) {
      let i = 0;
      let a = this.time;
      while (i < SKY_ISLANDS_SHOTS.length - 1 && a >= SKY_ISLANDS_SHOTS[i].duration) {
        a -= SKY_ISLANDS_SHOTS[i].duration;
        i++;
      }
      const shot = SKY_ISLANDS_SHOTS[i];
      const d = shot.duration;
      this.fade = sst(0, 0.7, a) * (i < SKY_ISLANDS_SHOTS.length - 1 ? sst(d, d - 0.7, a) : sst(d, d - 1.6, a));
      k = evalSpline(shot.keys, easeSpline(a / d));
      dofFocus = shot.dofFocus;
      dofStrength = shot.dofStrength;
    } else {
      const shot = SKY_ISLANDS_SHOTS[0];
      k = evalSpline(shot.keys, easeSpline(0.5 + this.time / 26));
      const e = Math.max(0, this.time - 13);
      k[0] += Math.sin(e * 0.05) * 12;
      k[1] += Math.sin(e * 0.07) * 4;
      this.fade = sst(0, 1.2, this.time);
    }

    this._pos.set(k[0], k[1], k[2]);
    this._target.set(k[3], k[4], k[5]);
    this.entity.setPosition(this._pos);
    this.entity.lookAt(this._target, Vec3.UP);
    if (this.entity.camera && typeof k[6] === 'number') {
      this.entity.camera.fov = k[6];
    }

    this.app.fire('sky_islands:post_fx_params', {
      fade: this.fade,
      dofFocus,
      dofStrength,
    });
  }
}
