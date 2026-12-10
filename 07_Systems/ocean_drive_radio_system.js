import { Script, KEY_R } from 'playcanvas';

export const OCEAN_DRIVE_STATIONS = [
  { name: 'Sunrise Synth 98.3', bpm: 108, rootMidi: 45, scale: [0, 3, 5, 7, 10] },
  { name: 'Biscayne Chill 101.5', bpm: 88, rootMidi: 50, scale: [0, 2, 4, 7, 9] },
  { name: 'Calle Ocho Jazz 94.7', bpm: 122, rootMidi: 48, scale: [0, 3, 5, 6, 7, 10] },
  { name: 'Off', bpm: 0, rootMidi: 0, scale: [] },
];

export class OceanDriveRadioSystem extends Script {
  static scriptName = 'oceanDriveRadioSystem';

  /** @attribute */
  volume = 0.35;

  initialize() {
    this.stationIndex = 0;
    this.ctx = null;
    this.gain = null;
    this._stepAcc = 0;
    this._step = 0;
  }

  getCurrentStation() {
    return OCEAN_DRIVE_STATIONS[this.stationIndex];
  }

  nextStation() {
    this.stationIndex = (this.stationIndex + 1) % OCEAN_DRIVE_STATIONS.length;
    this._step = 0;
    return this.getCurrentStation();
  }

  _ensureCtx() {
    if (this.ctx) return true;
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return false;
    this.ctx = new AC();
    this.gain = this.ctx.createGain();
    this.gain.gain.value = this.volume;
    this.gain.connect(this.ctx.destination);
    return true;
  }

  _playNote(midi, dur) {
    if (!this._ensureCtx() || !this.ctx || !this.gain) return;
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g).connect(this.gain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  update(dt) {
    if (this.app.keyboard?.wasPressed(KEY_R)) {
      this.nextStation();
    }
    const st = this.getCurrentStation();
    if (!st.bpm || !this.ctx || this.ctx.state === 'suspended') return;
    const stepDur = 60 / st.bpm / 2;
    this._stepAcc += dt;
    if (this._stepAcc >= stepDur) {
      this._stepAcc -= stepDur;
      const deg = st.scale[this._step % st.scale.length];
      this._playNote(st.rootMidi + deg + (this._step % 4 === 0 ? 0 : 12), stepDur * 1.4);
      this._step++;
    }
  }
}
