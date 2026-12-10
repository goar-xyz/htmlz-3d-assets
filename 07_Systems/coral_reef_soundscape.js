import { Script } from 'playcanvas';

/**
 * Procedural Web Audio API soundscape synthesizer for Coral Reef.
 * Synthesizes underwater ambient rumble, surface wave lapping, parrotfish coral clicks,
 * and one-shot breach, splashdown, dive, and breath events.
 */
export class CoralReefSoundscape extends Script {
  static scriptName = 'coralReefSoundscape';

  _ctx = null;
  _master = null;
  _underGain = null;
  _airGain = null;
  _nextBite = 0;

  initAudio(ctx) {
    if (this._ctx) return;
    this._ctx = ctx;

    this._master = ctx.createGain();
    this._master.gain.value = 0.75;
    this._master.connect(ctx.destination);

    // Looping pink-ish noise buffer for underwater & surface beds
    const sr = ctx.sampleRate;
    const len = sr * 3;
    const buf = ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.18) * 0.4;
    }

    const underSrc = ctx.createBufferSource();
    underSrc.buffer = buf;
    underSrc.loop = true;
    const underFilter = ctx.createBiquadFilter();
    underFilter.type = 'lowpass';
    underFilter.frequency.value = 180;
    this._underGain = ctx.createGain();
    this._underGain.gain.value = 0.35;
    underSrc.connect(underFilter);
    underFilter.connect(this._underGain);
    this._underGain.connect(this._master);
    underSrc.start();

    const airSrc = ctx.createBufferSource();
    airSrc.buffer = buf;
    airSrc.loop = true;
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'bandpass';
    airFilter.frequency.value = 620;
    airFilter.Q.value = 0.7;
    this._airGain = ctx.createGain();
    this._airGain.gain.value = 0.0;
    airSrc.connect(airFilter);
    airFilter.connect(this._airGain);
    this._airGain.connect(this._master);
    airSrc.start();
  }

  setState(time, submergedBlend, swimSpeed) {
    if (!this._ctx) return;
    const under = Math.max(0, Math.min(1, submergedBlend));
    this._underGain.gain.setTargetAtTime(0.28 + swimSpeed * 0.06, time, 0.12);
    this._airGain.gain.setTargetAtTime((1 - under) * 0.25, time, 0.12);

    if (under > 0.5 && time > this._nextBite) {
      this._nextBite = time + 1.4 + Math.random() * 2.8;
      this.triggerBite(time);
    }
  }

  triggerBite(time) {
    if (!this._ctx) return;
    const osc = this._ctx.createOscillator();
    const gain = this._ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1400 + Math.random() * 800, time);
    osc.frequency.exponentialRampToValueAtTime(380, time + 0.035);
    gain.gain.setValueAtTime(0.05, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.04);
    osc.connect(gain);
    gain.connect(this._master);
    osc.start(time);
    osc.stop(time + 0.045);
  }

  triggerSplash(time, intensity = 0.8) {
    if (!this._ctx) return;
    const osc = this._ctx.createOscillator();
    const gain = this._ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, time);
    osc.frequency.exponentialRampToValueAtTime(65, time + 0.28);
    gain.gain.setValueAtTime(0.18 * intensity, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.3);
    osc.connect(gain);
    gain.connect(this._master);
    osc.start(time);
    osc.stop(time + 0.32);
  }

  triggerBreath(time) {
    if (!this._ctx) return;
    const osc = this._ctx.createOscillator();
    const gain = this._ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, time);
    osc.frequency.exponentialRampToValueAtTime(680, time + 0.16);
    gain.gain.setValueAtTime(0.06, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);
    osc.connect(gain);
    gain.connect(this._master);
    osc.start(time);
    osc.stop(time + 0.2);
  }

  setMuted(muted) {
    if (this._master && this._ctx) {
      this._master.gain.setTargetAtTime(muted ? 0 : 0.75, this._ctx.currentTime, 0.05);
    }
  }
}
