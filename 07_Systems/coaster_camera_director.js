import { Script, Vec3, Mat4 } from 'playcanvas';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (current, target, rate, dt) => lerp(current, target, 1 - Math.exp(-rate * dt));
const smoothstep = (e0, e1, v) => {
  const t = clamp((v - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const deg = (d) => (d * Math.PI) / 180;

export function createDirector({ ride, leadCarEntity }) {
  const track = ride.track;
  const frame = { pos: new Vec3(), tan: new Vec3(), up: new Vec3(), right: new Vec3() };
  const eye = new Vec3(), aim = new Vec3(), want = new Vec3(), look = new Vec3(), tmp = new Vec3();
  const upVec = new Vec3(0, 1, 0);
  let shot = null, age = 0, fov = 55, forced = null;

  const trainAt = (offset, lift, out) => {
    track.frame(ride.state.s + offset, frame);
    out.copy(frame.pos).addScaled(frame.up, lift);
    return out;
  };

  const onCar = (x, y, z, out) => {
    const mat = leadCarEntity ? leadCarEntity.getWorldTransform() : new Mat4();
    tmp.set(x, y, z);
    mat.transformPoint(tmp, out);
    return out;
  };

  const tripod = (pos, { back = -3, lift = 1, zoom = null, rate = 9, bias = null, mix = 0, height = null } = {}) => ({
    update(dt, cut) {
      eye.set(pos[0], pos[1], pos[2]);
      trainAt(back, lift, want);
      if (bias) want.lerp(want, tmp.set(bias[0], bias[1], bias[2]), mix);
      if (cut) aim.copy(want);
      else aim.set(damp(aim.x, want.x, rate, dt), damp(aim.y, want.y, rate, dt), damp(aim.z, want.z, rate, dt));
      let f = 55;
      if (zoom) {
        const [near, far, wide, tight] = zoom;
        f = lerp(wide, tight, smoothstep(near, far, eye.distance(want)));
      }
      fov = cut ? f : damp(fov, f, 3, dt);
      if (height) fov = height;
      look.copy(aim);
    },
  });

  const fromCrowd = (pos, { fov: wide = 74, keep = 4, rate = 6 } = {}) => ({
    update(dt, cut) {
      eye.set(pos[0], pos[1], pos[2]);
      trainAt(-3, 0.8, want);
      if (cut) aim.copy(want);
      else aim.set(damp(aim.x, want.x, rate, dt), damp(aim.y, want.y, rate, dt), damp(aim.z, want.z, rate, dt));
      const flat = Math.hypot(aim.x - eye.x, aim.z - eye.z);
      const pitch = Math.min(Math.atan2(aim.y - eye.y, flat), deg(wide / 2 - keep));
      look.set(aim.x, eye.y + Math.tan(pitch) * flat, aim.z);
      fov = wide;
    },
  });

  const SHOTS = {
    station: {
      update(dt, cut) {
        const k = clamp(age / 14, 0, 1);
        eye.set(lerp(39, 6, k), lerp(8.6, 6.4, k), lerp(154, 149, k));
        trainAt(-4, 1.2, want).lerp(want, tmp.set(18, 5.5, 135), 0.45);
        if (cut) aim.copy(want);
        else aim.lerp(aim, want, 1 - Math.exp(-4 * dt));
        look.copy(aim);
        fov = 54;
      },
    },
    depart: tripod([-24.5, 5.8, 99], { back: -3, lift: 1.0, zoom: [10, 42, 62, 24], rate: 8 }),
    liftclimb: fromCrowd([-37.5, 1.4, 58.5], { fov: 70, keep: 3, rate: 3 }),
    riders: {
      update() {
        onCar(0.15, 2.15, -3.05, eye);
        onCar(0, 1.12, 0.9, look);
        fov = 56;
      },
    },
    crest: {
      update(dt, cut) {
        const k = clamp(age / 8, 0, 1);
        eye.set(lerp(-37, -33, k), lerp(70.5, 67, k), lerp(-33, -37, k));
        trainAt(-3, 0.8, want);
        want.y = Math.max(want.y, 38);
        if (cut) aim.copy(want);
        else aim.lerp(aim, want, 1 - Math.exp(-5 * dt));
        look.copy(aim);
        fov = 40;
      },
    },
    dropcrowd: fromCrowd([-26.5, 1.45, -63], { fov: 72, keep: 3, rate: 10 }),
    loop: tripod([11, 2.6, -75], { back: -5, lift: 0.6, bias: [-12, 17, -74.5], mix: 0.2, height: 50, rate: 7 }),
    lake: tripod([66, 8.5, -37], { back: -3, lift: 0.8, zoom: [12, 55, 62, 32], rate: 6 }),
  };

  function pickShot() {
    if (forced && SHOTS[forced]) return forced;
    const sec = ride.state.section;
    if (sec === 'station' || sec === 'platform') return 'station';
    if (sec === 'feed') return 'depart';
    if (sec === 'lift') return 'liftclimb';
    if (sec === 'top') return 'crest';
    if (sec === 'drop') return 'dropcrowd';
    if (sec === 'loop') return 'loop';
    if (sec === 'lake') return 'lake';
    return 'riders';
  }

  return {
    setShot(name) { forced = name || null; },
    getShots() { return Object.keys(SHOTS); },
    update(cameraEntity, dt) {
      const next = pickShot();
      const cut = next !== shot;
      if (cut) { shot = next; age = 0; }
      age += dt;
      SHOTS[shot].update(dt, cut);
      if (cameraEntity) {
        cameraEntity.setPosition(eye);
        cameraEntity.lookAt(look, upVec);
        if (cameraEntity.camera) cameraEntity.camera.fov = fov;
      }
      return { shot, fov, eye: eye.clone(), look: look.clone() };
    },
  };
}

export class CoasterCameraDirector extends Script {
  static scriptName = 'coasterCameraDirector';
  initialize() {
    this.director = null;
  }
  bind({ ride, leadCarEntity }) {
    this.director = createDirector({ ride, leadCarEntity });
    return this.director;
  }
  update(dt) {
    if (this.director) this.director.update(this.entity, dt);
  }
}
