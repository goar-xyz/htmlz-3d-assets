import { Script, math } from 'playcanvas';

/**
 * Procedural Web Audio API DSP for radial piston seaplane, propeller, wind rush,
 * and water hull-skim acoustics. Zero external dependencies.
 */
export class FjordFlightAudioDsp extends Script {
  static scriptName = 'fjordFlightAudioDsp';

  masterGain = 0.75;
  autoStartOnGesture = true;

  initialize() {
    this._ctx = null;
    this._master = null;
    this._comp = null;
    this._engineGain = null;
    this._propGain = null;
    this._windGain = null;
    this._waterGain = null;
    this._cabinFilter = null;
    this._oscs = [];
    this._noiseBuf = null;
    this._ready = false;

    this._state = {
      speed: 45,
      throttle: 0.55,
      altitude: 25,
      waterContact: 0,
      cameraInside: false,
    };

    if (this.autoStartOnGesture && typeof window !== 'undefined') {
      this._onGesture = () => {
        this.startAudio();
        window.removeEventListener('pointerdown', this._onGesture);
        window.removeEventListener('keydown', this._onGesture);
      };
      window.addEventListener('pointerdown', this._onGesture, { passive: true });
      window.addEventListener('keydown', this._onGesture, { passive: true });
    }
  }

  startAudio() {
    if (this._ctx) {
      if (this._ctx.state === 'suspended') this._ctx.resume();
      return;
    }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;

    const ctx = new AC();
    this._ctx = ctx;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 6;
    comp.attack.value = 0.004;
    comp.release.value = 0.22;

    const master = ctx.createGain();
    master.gain.value = this.masterGain;

    const cabinFilter = ctx.createBiquadFilter();
    cabinFilter.type = 'lowpass';
    cabinFilter.frequency.value = 14000;
    cabinFilter.Q.value = 0.7;

    cabinFilter.connect(master);
    master.connect(comp);
    comp.connect(ctx.destination);

    this._comp = comp;
    this._master = master;
    this._cabinFilter = cabinFilter;

    // Shared 2-second white noise buffer
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this._noiseBuf = buf;

    // Radial engine harmonics (fundamental + 2nd + 3rd)
    this._engineGain = ctx.createGain();
    this._engineGain.gain.value = 0.16;
    const engLP = ctx.createBiquadFilter();
    engLP.type = 'lowpass';
    engLP.frequency.value = 340;
    this._engineGain.connect(engLP);
    engLP.connect(cabinFilter);

    for (const [ratio, amp, type] of [[1, 0.55, 'sawtooth'], [2, 0.3, 'triangle'], [3, 0.15, 'sawtooth']]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.value = 55 * ratio;
      g.gain.value = amp;
      osc.connect(g);
      g.connect(this._engineGain);
      osc.start();
      this._oscs.push({ osc, ratio });
    }

    // Propeller blade-slap noise
    this._propGain = ctx.createGain();
    this._propGain.gain.value = 0.08;
    const propBP = ctx.createBiquadFilter();
    propBP.type = 'bandpass';
    propBP.frequency.value = 180;
    propBP.Q.value = 1.4;
    const propSrc = ctx.createBufferSource();
    propSrc.buffer = buf;
    propSrc.loop = true;
    propSrc.connect(propBP);
    propBP.connect(this._propGain);
    this._propGain.connect(cabinFilter);
    propSrc.start();
    this._propBP = propBP;

    // Airframe wind rush
    this._windGain = ctx.createGain();
    this._windGain.gain.value = 0.05;
    const windBP = ctx.createBiquadFilter();
    windBP.type = 'bandpass';
    windBP.frequency.value = 650;
    windBP.Q.value = 0.65;
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = buf;
    windSrc.loop = true;
    windSrc.connect(windBP);
    windBP.connect(this._windGain);
    this._windGain.connect(cabinFilter);
    windSrc.start();
    this._windBP = windBP;

    // Water hull skim / spray
    this._waterGain = ctx.createGain();
    this._waterGain.gain.value = 0.0;
    const waterBP = ctx.createBiquadFilter();
    waterBP.type = 'bandpass';
    waterBP.frequency.value = 1100;
    waterBP.Q.value = 0.9;
    const waterSrc = ctx.createBufferSource();
    waterSrc.buffer = buf;
    waterSrc.loop = true;
    waterSrc.connect(waterBP);
    waterBP.connect(this._waterGain);
    this._waterGain.connect(cabinFilter);
    waterSrc.start();

    this._ready = true;
  }

  setFlightState(state) {
    Object.assign(this._state, state);
  }

  triggerSplash(intensity = 0.7) {
    if (!this._ready) return;
    const ctx = this._ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this._noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(900, now);
    bp.frequency.exponentialRampToValueAtTime(320, now + 0.55);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(math.clamp(intensity, 0.05, 1.0) * 0.35, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
    src.connect(bp);
    bp.connect(g);
    g.connect(this._master);
    src.start(now);
    src.stop(now + 0.7);
  }

  update(dt) {
    if (!this._ready) return;
    const now = this._ctx.currentTime;
    const { speed, throttle, waterContact, cameraInside } = this._state;
    const speedNorm = math.clamp(speed / 85, 0, 1);

    const baseFreq = 38 + throttle * 46 + speedNorm * 14;
    for (const item of this._oscs) {
      item.osc.frequency.setTargetAtTime(baseFreq * item.ratio, now, 0.08);
    }
    this._engineGain.gain.setTargetAtTime(0.09 + throttle * 0.16, now, 0.08);
    this._propGain.gain.setTargetAtTime(0.04 + throttle * 0.12, now, 0.08);
    this._propBP.frequency.setTargetAtTime(140 + throttle * 160, now, 0.08);

    this._windGain.gain.setTargetAtTime(0.02 + speedNorm * speedNorm * 0.22, now, 0.1);
    this._windBP.frequency.setTargetAtTime(380 + speedNorm * 900, now, 0.1);

    this._waterGain.gain.setTargetAtTime(math.clamp(waterContact, 0, 1) * speedNorm * 0.28, now, 0.06);
    this._cabinFilter.frequency.setTargetAtTime(cameraInside ? 2400 : 14000, now, 0.12);
    this._master.gain.setTargetAtTime(this.masterGain, now, 0.08);
  }

  stopAudio() {
    if (this._ctx) {
      this._ctx.close();
      this._ctx = null;
      this._ready = false;
    }
  }

  onDestroy() {
    if (this._onGesture && typeof window !== 'undefined') {
      window.removeEventListener('pointerdown', this._onGesture);
      window.removeEventListener('keydown', this._onGesture);
    }
    this.stopAudio();
  }
}
