import { Script, Vec3 } from 'playcanvas';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smoothstep = (e0, e1, v) => {
  const t = clamp((v - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

const CAROUSEL = { x: -72, z: 36 };
const LAKE = { x: 66, z: -37, rx: 37, rz: 49 };

export function createSnapshot({ ride, cameraEntity, tunnelRange = [0, 0] }) {
  const trainFrame = { pos: new Vec3(), tan: new Vec3(), up: new Vec3(), right: new Vec3() };
  const [t0, t1] = tunnelRange;

  return function sampleSnapshot(povActive = true) {
    const st = ride.state;
    ride.track.frame(st.s, trainFrame);
    const camPos = cameraEntity ? cameraEntity.getPosition() : trainFrame.pos;
    const distToTrain = camPos.distance(trainFrame.pos);
    const roll = povActive ? 1 : clamp(1 / (1 + distToTrain * 0.04), 0.12, 1);

    const dLake = Math.hypot((camPos.x - LAKE.x) / LAKE.rx, (camPos.z - LAKE.z) / LAKE.rz);
    const lake = clamp(1.3 - dLake, 0, 1);
    const dCar = Math.hypot(camPos.x - CAROUSEL.x, camPos.z - CAROUSEL.z);
    const carousel = clamp(1 - dCar / 65, 0, 1);

    let tunnel = 0;
    if (t1 > t0) {
      const inBore = st.s >= t0 && st.s <= t1;
      tunnel = inBore ? Math.min(smoothstep(t0, t0 + 6, st.s), smoothstep(t1, t1 - 6, st.s)) : 0;
    }

    return {
      v: st.v,
      roll,
      pov: povActive ? 1 : 0.35,
      lift: st.section === 'lift' || st.section === 'top' ? 1 : 0,
      brake: st.section === 'brake' && st.v > 4 ? 1 : 0,
      lake,
      carousel,
      tunnel: povActive ? tunnel : 0,
    };
  };
}

export class CoasterAudioLive extends Script {
  static scriptName = 'coasterAudioLive';
  initialize() {
    this.muted = false;
    this.snapshotFn = null;
    this.audioEngine = null;
  }
  bind({ ride, cameraEntity, tunnelRange, audioEngine }) {
    this.audioEngine = audioEngine;
    this.snapshotFn = createSnapshot({ ride, cameraEntity, tunnelRange });
    ride.on((type, data) => {
      if (this.muted || !this.audioEngine?.ctx || !this.audioEngine?.engine) return;
      const t = this.audioEngine.ctx.currentTime;
      if (type === 'click') this.audioEngine.engine.click(t, data.v);
      else if (type === 'joint') this.audioEngine.engine.joint(t, data.v);
      else if (type === 'dispatch') this.audioEngine.engine.brakeRelease(t);
    });
  }
  setMuted(m) {
    this.muted = Boolean(m);
    if (this.audioEngine?.engine && this.audioEngine?.ctx) {
      this.audioEngine.engine.master.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.audioEngine.ctx.currentTime, 0.05);
    }
  }
  update() {
    if (!this.muted && this.snapshotFn && this.audioEngine) {
      this.audioEngine.updateState(this.snapshotFn(true));
    }
  }
}
