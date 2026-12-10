import { Script } from 'playcanvas';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export class NightDriveAudioDsp extends Script {
  static scriptName = 'nightDriveAudioDsp';

  masterVolume = 0.85;
  autoInitOnGesture = true;

  initialize() {
    this.ctx = null;
    this.ready = false;
    this.master = null;
    this.comp = null;
    this.eng = null;
    this.ind = null;
    this.wind = null;
    this.tyre = null;
    this.scr = null;
    this.amb = null;

    this.telemetry = {
      speed: 0,
      rpm: 900,
      throttle: 0,
      boostAmt: 0,
      offroad: 0,
      screech: 0,
      nightFactor: 1.0,
    };

    this._onTelemetry = (data) => {
      if (!data) return;
      Object.assign(this.telemetry, data);
    };
    this._onBoost = () => this.boostWhoosh();
    this._onLand = (power) => this.thumpSound(power);
    this._onGesture = () => this.initAudio();

    this.app.on('car:telemetry', this._onTelemetry, this);
    this.app.on('car:boost', this._onBoost, this);
    this.app.on('car:land', this._onLand, this);

    if (this.autoInitOnGesture && typeof window !== 'undefined') {
      window.addEventListener('pointerdown', this._onGesture, { once: true });
      window.addEventListener('keydown', this._onGesture, { once: true });
    }
  }

  initAudio() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Ctx) return;

    const ctx = new Ctx();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = 0.0;
    master.connect(ctx.destination);

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 22;
    comp.ratio.value = 8;
    comp.attack.value = 0.004;
    comp.release.value = 0.22;
    comp.connect(master);

    this.master = master;
    this.comp = comp;

    // Engine harmonic stack through resonant lowpass + peaking growl
    const engGain = ctx.createGain();
    engGain.gain.value = 0;
    const engFilt = ctx.createBiquadFilter();
    engFilt.type = 'lowpass';
    engFilt.frequency.value = 760;
    engFilt.Q.value = 2.2;
    const growl = ctx.createBiquadFilter();
    growl.type = 'peaking';
    growl.frequency.value = 180;
    growl.Q.value = 1.6;
    growl.gain.value = 9;
    engGain.connect(growl);
    growl.connect(engFilt);
    engFilt.connect(comp);

    const oscs = [];
    const harmonics = [
      [0.5, 0.32, 'sawtooth'],
      [1.0, 0.50, 'sawtooth'],
      [2.0, 0.26, 'square'],
      [3.0, 0.14, 'sawtooth'],
      [4.5, 0.08, 'square'],
    ];
    for (const [mul, amp, type] of harmonics) {
      const o = ctx.createOscillator();
      o.type = type;
      const g = ctx.createGain();
      g.gain.value = amp;
      o.connect(g);
      g.connect(engGain);
      o.start();
      oscs.push({ o, mul });
    }
    this.eng = { gain: engGain, filt: engFilt, oscs, growl };

    // Shared white noise buffer
    const nb = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const noiseSrc = () => {
      const s = ctx.createBufferSource();
      s.buffer = nb;
      s.loop = true;
      s.start();
      return s;
    };

    // Induction / intake
    const indG = ctx.createGain();
    indG.gain.value = 0;
    const indF = ctx.createBiquadFilter();
    indF.type = 'bandpass';
    indF.frequency.value = 420;
    indF.Q.value = 1.1;
    noiseSrc().connect(indF);
    indF.connect(indG);
    indG.connect(comp);
    this.ind = { g: indG, f: indF };

    // Wind rush
    const wG = ctx.createGain();
    wG.gain.value = 0;
    const wF = ctx.createBiquadFilter();
    wF.type = 'lowpass';
    wF.frequency.value = 500;
    wF.Q.value = 0.6;
    const wH = ctx.createBiquadFilter();
    wH.type = 'highpass';
    wH.frequency.value = 180;
    noiseSrc().connect(wH);
    wH.connect(wF);
    wF.connect(wG);
    wG.connect(comp);
    this.wind = { g: wG, f: wF };

    // Tyre roar
    const tG = ctx.createGain();
    tG.gain.value = 0;
    const tF = ctx.createBiquadFilter();
    tF.type = 'bandpass';
    tF.frequency.value = 240;
    tF.Q.value = 0.9;
    noiseSrc().connect(tF);
    tF.connect(tG);
    tG.connect(comp);
    this.tyre = { g: tG, f: tF };

    // Tyre screech
    const sG = ctx.createGain();
    sG.gain.value = 0;
    const sF = ctx.createBiquadFilter();
    sF.type = 'bandpass';
    sF.frequency.value = 1750;
    sF.Q.value = 7.5;
    const sF2 = ctx.createBiquadFilter();
    sF2.type = 'bandpass';
    sF2.frequency.value = 3100;
    sF2.Q.value = 11;
    const sn = noiseSrc();
    sn.connect(sF);
    sn.connect(sF2);
    sF.connect(sG);
    sF2.connect(sG);
    sG.connect(comp);
    this.scr = { g: sG, f: sF, f2: sF2 };

    // Ambience: night crickets / day birds LFO
    const aG = ctx.createGain();
    aG.gain.value = 0;
    const aTrem = ctx.createGain();
    aTrem.gain.value = 0.5;
    const aF = ctx.createBiquadFilter();
    aF.type = 'bandpass';
    aF.frequency.value = 2400;
    aF.Q.value = 3.5;
    const aLfo = ctx.createOscillator();
    aLfo.type = 'sine';
    aLfo.frequency.value = 7.4;
    const aLg = ctx.createGain();
    aLg.gain.value = 0.5;
    aLfo.connect(aLg);
    aLg.connect(aTrem.gain);
    aLfo.start();
    noiseSrc().connect(aF);
    aF.connect(aTrem);
    aTrem.connect(aG);
    aG.connect(comp);
    this.amb = { g: aG, f: aF, lfo: aLfo };

    this.ready = true;
    master.gain.setTargetAtTime(this.masterVolume, ctx.currentTime, 1.2);
  }

  boostWhoosh() {
    if (!this.ready) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const nb = ctx.createBufferSource();
    const buf = ctx.createBuffer(1, (ctx.sampleRate * 1.1) | 0, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    nb.buffer = buf;

    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 1.4;
    f.frequency.setValueAtTime(240, t);
    f.frequency.exponentialRampToValueAtTime(4200, t + 0.55);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.42, t + 0.07);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
    nb.connect(f);
    f.connect(g);
    g.connect(this.comp);
    nb.start(t);
    nb.stop(t + 1.05);
  }

  thumpSound(power = 0.5) {
    if (!this.ready || power < 0.12) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(38, t + 0.22);

    const g = ctx.createGain();
    g.gain.setValueAtTime(Math.min(0.6, power * 0.7), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g);
    g.connect(this.comp);
    o.start(t);
    o.stop(t + 0.32);
  }

  update(_dt) {
    if (!this.ready) return;
    const ctx = this.ctx, T = ctx.currentTime, k = 0.06;
    const tel = this.telemetry;
    const spd = Math.abs(tel.speed);
    const spdN = clamp(spd / 72, 0, 1);
    const rpmN = clamp((tel.rpm - 850) / 7750, 0, 1);
    const base = 34 + rpmN * 118;

    for (const { o, mul } of this.eng.oscs) {
      o.frequency.setTargetAtTime(base * mul, T, k);
    }
    const load = clamp(tel.throttle * 0.8 + tel.boostAmt * 0.4 + rpmN * 0.35, 0, 1);
    this.eng.gain.gain.setTargetAtTime(0.10 + load * 0.20, T, k);
    this.eng.filt.frequency.setTargetAtTime(520 + rpmN * 3400 + load * 900, T, k);
    this.eng.growl.gain.setTargetAtTime(6 + load * 10, T, k);

    this.ind.g.gain.setTargetAtTime(load * 0.075 + tel.boostAmt * 0.10, T, k);
    this.ind.f.frequency.setTargetAtTime(380 + rpmN * 1500, T, k);

    this.wind.g.gain.setTargetAtTime(Math.pow(spdN, 1.7) * 0.30, T, 0.10);
    this.wind.f.frequency.setTargetAtTime(340 + spdN * 2400, T, 0.10);

    this.tyre.g.gain.setTargetAtTime(spdN * 0.11 * (1 + tel.offroad * 1.7), T, 0.10);
    this.tyre.f.frequency.setTargetAtTime(160 + spdN * 420 + tel.offroad * 300, T, 0.10);

    this.scr.g.gain.setTargetAtTime(tel.screech * 0.20, T, 0.05);
    this.scr.f.frequency.setTargetAtTime(1500 + tel.screech * 900 + Math.sin(T * 9) * 120, T, 0.05);

    const night = tel.nightFactor;
    this.amb.g.gain.setTargetAtTime((1 - spdN) * (1 - spdN) * 0.16, T, 0.4);
    this.amb.f.frequency.setTargetAtTime(night > 0.4 ? 4200 : 2100, T, 0.6);
    this.amb.lfo.frequency.setTargetAtTime(night > 0.4 ? 11 : 3.1, T, 0.6);
  }

  destroy() {
    this.app.off('car:telemetry', this._onTelemetry, this);
    this.app.off('car:boost', this._onBoost, this);
    this.app.off('car:land', this._onLand, this);
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.ready = false;
  }
}
