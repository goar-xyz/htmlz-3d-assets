import { Script, math } from 'playcanvas';

/**
 * Pure Web Audio API procedural soundscape for Bay Ride.
 * Synthesizes coastal surf, wind, outboard motor RPM, and gull calls with zero external audio files.
 */
export class BayRideAudioEngine extends Script {
  static scriptName = 'bayRideAudioEngine';

  /** @attribute */
  masterVolume = 0.45;

  /** @attribute */
  boatEntityName = 'Skiff';

  _ctx = null;
  _master = null;
  _surfGain = null;
  _windGain = null;
  _motorOsc = null;
  _motorGain = null;
  _boatPhysics = null;
  _started = false;
  _nextGullTime = 6.0;

  initialize() {
    const boat = this.app.root.findByName(this.boatEntityName);
    if (boat?.script?.bayRideBoatPhysics) {
      this._boatPhysics = boat.script.bayRideBoatPhysics;
    }
    this._unlockHandler = () => this.startAudio();
    if (typeof window !== 'undefined') {
      window.addEventListener('pointerdown', this._unlockHandler, { once: true });
      window.addEventListener('keydown', this._unlockHandler, { once: true });
    }
  }

  startAudio() {
    if (this._started || typeof AudioContext === 'undefined') return;
    this._started = true;
    this._ctx = new AudioContext();
    this._master = this._ctx.createGain();
    this._master.gain.value = this.masterVolume;
    this._master.connect(this._ctx.destination);

    // Filtered pink-ish noise buffer for surf & wind
    const len = this._ctx.sampleRate * 2;
    const buf = this._ctx.createBuffer(1, len, this._ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2) * 0.35;
    }

    const surfSrc = this._ctx.createBufferSource();
    surfSrc.buffer = buf;
    surfSrc.loop = true;
    const surfFilter = this._ctx.createBiquadFilter();
    surfFilter.type = 'lowpass';
    surfFilter.frequency.value = 420;
    this._surfGain = this._ctx.createGain();
    this._surfGain.gain.value = 0.28;
    surfSrc.connect(surfFilter).connect(this._surfGain).connect(this._master);
    surfSrc.start();

    const windSrc = this._ctx.createBufferSource();
    windSrc.buffer = buf;
    windSrc.loop = true;
    const windFilter = this._ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 680;
    windFilter.Q.value = 1.4;
    this._windGain = this._ctx.createGain();
    this._windGain.gain.value = 0.1;
    windSrc.connect(windFilter).connect(this._windGain).connect(this._master);
    windSrc.start();

    // Outboard motor rumble
    this._motorOsc = this._ctx.createOscillator();
    this._motorOsc.type = 'sawtooth';
    this._motorOsc.frequency.value = 34;
    const motorFilter = this._ctx.createBiquadFilter();
    motorFilter.type = 'lowpass';
    motorFilter.frequency.value = 180;
    this._motorGain = this._ctx.createGain();
    this._motorGain.gain.value = 0.0;
    this._motorOsc.connect(motorFilter).connect(this._motorGain).connect(this._master);
    this._motorOsc.start();
  }

  playGullCall() {
    if (!this._ctx || !this._master) return;
    const now = this._ctx.currentTime;
    const osc = this._ctx.createOscillator();
    const gain = this._ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1450, now);
    osc.frequency.exponentialRampToValueAtTime(1920, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.28);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain).connect(this._master);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  update(dt) {
    if (!this._ctx || !this._started) return;
    const now = this._ctx.currentTime;

    if (this._surfGain) {
      const swell = 0.22 + 0.08 * Math.sin(now * 0.45);
      this._surfGain.gain.setTargetAtTime(swell, now, 0.1);
    }

    if (this._motorOsc && this._motorGain && this._boatPhysics) {
      const active = this._boatPhysics.isOccupied;
      const spdRatio = math.clamp(Math.abs(this._boatPhysics.speed) / 11.5, 0, 1);
      this._motorOsc.frequency.setTargetAtTime(32 + spdRatio * 68, now, 0.08);
      this._motorGain.gain.setTargetAtTime(active ? 0.05 + spdRatio * 0.11 : 0.0, now, 0.1);
    }

    this._nextGullTime -= dt;
    if (this._nextGullTime <= 0) {
      this._nextGullTime = 7 + Math.random() * 11;
      this.playGullCall();
    }
  }

  destroy() {
    if (typeof window !== 'undefined' && this._unlockHandler) {
      window.removeEventListener('pointerdown', this._unlockHandler);
      window.removeEventListener('keydown', this._unlockHandler);
    }
    this._ctx?.close?.();
  }
}
