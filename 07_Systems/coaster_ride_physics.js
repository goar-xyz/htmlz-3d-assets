import { Script, Vec3 } from 'playcanvas';

const G = 9.81;
const DWELL = 6.0;
const TOP_PAUSE = 2.1;
const CLICK = 0.92;
const JOINT = 6.2;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (current, target, rate, dt) => lerp(current, target, 1 - Math.exp(-rate * dt));

const DEFAULT_RIDE = {
  liftSpeed: 4.7,
  feedSpeed: 5.4,
  stationSpeed: 2.8,
  brakeSpeed: 5.6,
  minSpeed: 6.5,
  cars: 4,
  carSpacing: 2.75,
};

export function createRide(track, rideCfg = DEFAULT_RIDE) {
  const listeners = [];
  const emit = (type, data = {}) => { for (const fn of listeners) fn(type, data); };
  const sec = track.sections;
  const pauseAt = (sec.drop?.[0] ?? 0) + 1.4;
  const frame = { pos: new Vec3(), tan: new Vec3(), up: new Vec3(), right: new Vec3() };
  const ahead = { pos: new Vec3(), tan: new Vec3(), up: new Vec3(), right: new Vec3() };

  const state = {
    s: 0,
    v: 0,
    time: 0,
    dwell: 1.4,
    pause: 0,
    paused: false,
    phase: 'dwell',
    section: 'station',
    gNormal: 1,
    gLateral: 0,
    gLong: 0,
    laps: 0,
    airtime: 0,
  };
  let lastClick = 0, lastJoint = 0;

  function sectionAt(s) { return track.tagAt(s); }

  function trainSlope(s) {
    let slope = 0;
    for (let c = 0; c < rideCfg.cars; c++) {
      track.frame(s - c * rideCfg.carSpacing, frame);
      slope += frame.tan.y;
    }
    return slope / rideCfg.cars;
  }

  function step(dt) {
    const name = sectionAt(state.s);
    if (name !== state.section) {
      emit('section', { from: state.section, to: name });
      state.section = name;
    }
    const v0 = state.v;
    if (state.phase === 'dwell') {
      state.v = 0;
      state.dwell -= dt;
      if (state.dwell <= 0) {
        state.phase = 'run';
        emit('dispatch');
      }
      return;
    }
    if (state.phase === 'pause') {
      state.pause -= dt;
      state.v = damp(state.v, 0.12, 3, dt);
      state.s += state.v * dt;
      if (state.pause <= 0) {
        state.phase = 'run';
        emit('release');
      }
      return;
    }

    if (name === 'station') {
      state.v = Math.min(rideCfg.stationSpeed, state.v + 1.1 * dt);
    } else if (name === 'feed') {
      state.v = damp(state.v, rideCfg.feedSpeed, 2, dt);
    } else if (name === 'lift' || name === 'top') {
      const target = name === 'top' ? 2.2 : rideCfg.liftSpeed;
      state.v = damp(state.v, target, 3, dt);
    } else if (name === 'drop' && !state.paused) {
      state.v = damp(state.v, 1.4, 3, dt);
      if (state.s >= pauseAt) {
        state.phase = 'pause';
        state.pause = TOP_PAUSE;
        state.paused = true;
        emit('pause');
      }
    } else if (name === 'brake' && state.s < (sec.platform?.[0] ?? track.length)) {
      state.v = state.v > rideCfg.brakeSpeed ? Math.max(rideCfg.brakeSpeed, state.v - 9.5 * dt) : damp(state.v, rideCfg.brakeSpeed, 2, dt);
    } else if (name === 'platform' || (name === 'brake' && state.s >= (sec.platform?.[0] ?? track.length))) {
      const left = track.length - state.s;
      const cap = Math.sqrt(Math.max(0, 2 * 0.9 * left)) + 0.15;
      state.v = Math.min(damp(state.v, rideCfg.stationSpeed, 1.5, dt), cap);
    } else {
      const slope = trainSlope(state.s);
      const a = -G * slope - 0.011 * G - 0.00042 * state.v * state.v;
      state.v += a * dt;
      const floor = name === 'drop' ? 2.6 : rideCfg.minSpeed;
      state.v = Math.max(floor, state.v);
    }

    const s0 = state.s;
    state.s += state.v * dt;
    if (state.s >= track.length) {
      state.s -= track.length;
      state.laps += 1;
      state.phase = 'dwell';
      state.dwell = DWELL;
      state.paused = false;
      emit('lap', { laps: state.laps });
    }

    if ((name === 'lift' || name === 'top') && Math.floor(state.s / CLICK) !== Math.floor(s0 / CLICK) && Math.abs(state.s - lastClick) > 0.4) {
      lastClick = state.s;
      emit('click', { v: state.v });
    }
    if (Math.floor(state.s / JOINT) !== Math.floor(s0 / JOINT) && Math.abs(state.s - lastJoint) > 2) {
      lastJoint = state.s;
      emit('joint', { v: state.v });
    }

    const ds = Math.max(0.1, state.v * dt);
    track.frame(state.s, frame);
    track.frame(state.s + ds, ahead);
    const dTan = new Vec3().sub2(ahead.tan, frame.tan).mulScalar(state.v / ds);
    const accel = new Vec3(dTan.x, dTan.y + G, dTan.z);
    state.gNormal = clamp(accel.dot(frame.up) / G, -2.5, 5.5);
    state.gLateral = clamp(accel.dot(frame.right) / G, -2.5, 2.5);
    state.gLong = clamp((state.v - v0) / Math.max(1e-4, dt * G), -3, 3);
    state.airtime = damp(state.airtime, state.gNormal < 0.35 && state.v > 10 ? 1 : 0, 6, dt);
  }

  return {
    track,
    state,
    on(fn) { listeners.push(fn); },
    update(dt) {
      const clamped = Math.min(dt, 0.05);
      state.time += clamped;
      step(clamped);
    },
  };
}

export class CoasterRidePhysics extends Script {
  static scriptName = 'coasterRidePhysics';
  initialize() {
    this.ride = null;
  }
  bindTrack(track) {
    this.ride = createRide(track);
    return this.ride;
  }
  update(dt) {
    if (this.ride) this.ride.update(dt);
  }
}
