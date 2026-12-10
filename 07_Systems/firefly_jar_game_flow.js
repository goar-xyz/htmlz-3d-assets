import { Script, math } from 'playcanvas';
import { MOON_DIR } from './firefly_jar_time_of_day.js';
import { START, START_YAW, OAK, HOUSE } from './firefly_jar_world_layout.js';

const ease = (t) => {
  t = math.clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
};
const wrap = (a) => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};
const todFor = (seconds, count) => Math.min(1, seconds / 430 + count * 0.0125 + Math.max(0, count - 10) * 0.02);

/**
 * Game progression state machine (title, catching, dusk-to-night progression, and release finale) for Firefly Jar.
 */
export class FireflyJarGameFlow extends Script {
  static scriptName = 'fireflyJarGameFlow';

  phase = 'title';
  count = 0;
  playTime = 0;
  sinceCatch = 0;
  endT = 0;
  paused = false;

  _tod = null;
  _controls = null;
  _audio = null;
  _ui = null;

  initialize() {
    this._tod = this.entity.script?.fireflyJarTimeOfDay || null;
    this._controls = this.entity.script?.fireflyJarControls || null;
    this._audio = this.entity.script?.fireflyJarAudioEngine || null;
    this._ui = this.entity.script?.fireflyJarUi || null;
  }

  begin() {
    if (this.phase !== 'title') return;
    this.phase = 'play';
    this._ui?.showTitle(false);
    this._ui?.playing(true);
    this._controls?.enable(true);
    this._audio?.start?.();
  }

  resume() {
    this.paused = false;
    this._ui?.pause(false);
    this._controls?.enable(true);
  }

  restart() {
    this.phase = 'play';
    this.count = 0;
    this.playTime = 0;
    this.sinceCatch = 0;
    this.endT = 0;
    this.paused = false;
    if (this._controls) {
      this._controls.pos.copy(START);
      this._controls.yaw = START_YAW;
      this._controls.pitch = 0;
      this._controls.enable(true);
    }
    this._tod?.set(0);
    this._ui?.setCount(0, false);
    this._ui?.end(false);
  }

  clearSkyYaw(from) {
    const p = this._controls?.pos || START;
    const blocked = [];
    const add = (x, z, half) => blocked.push({ yaw: Math.atan2(-(x - p.x), -(z - p.z)), half });
    const dOak = Math.hypot(OAK.x - p.x, OAK.z - p.z);
    if (dOak < 60) add(OAK.x, OAK.z, Math.atan2(9.5, Math.max(1, dOak)) + 0.62);
    const dHouse = Math.hypot(HOUSE.x - p.x, HOUSE.z - p.z);
    if (dHouse < 34) add(HOUSE.x, HOUSE.z, Math.atan2(7, Math.max(1, dHouse)) + 0.45);
    blocked.push({ yaw: Math.atan2(-MOON_DIR.x, -MOON_DIR.z), half: 1.2 });

    let best = from;
    let bestCost = Infinity;
    for (let i = 0; i < 48; i++) {
      const yaw = from + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 24);
      let clear = true;
      for (const b of blocked) {
        if (Math.abs(wrap(yaw - b.yaw)) < b.half) {
          clear = false;
          break;
        }
      }
      const cost = Math.abs(wrap(yaw - from)) + (clear ? 0 : 10);
      if (cost < bestCost) {
        bestCost = cost;
        best = yaw;
      }
    }
    return best;
  }

  update(dt) {
    if (this.phase === 'play' && !this.paused) {
      this.playTime += dt;
      this.sinceCatch += dt;
      this._tod?.set(todFor(this.playTime, this.count));
      if (this.count >= 20) {
        this.phase = 'ending';
        this.endT = 0;
        this._controls?.enable(false);
        this._audio?.release?.();
      }
    } else if (this.phase === 'ending') {
      this.endT += dt;
      if (this.endT > 12) {
        this._ui?.end(true);
      }
      const skyLook = ease(math.clamp((this.endT - 2.0) / 3.0, 0, 1));
      if (this._controls) {
        this._controls.pitch = math.lerp(this._controls.pitch, 0.72 * skyLook, Math.min(1, dt * 3));
      }
    }
  }
}
