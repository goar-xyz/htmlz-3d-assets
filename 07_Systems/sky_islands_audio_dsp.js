import { Script } from 'playcanvas';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;

export class SkyIslandsAudioDsp extends Script {
  static scriptName = 'skyIslandsAudioDsp';

  masterVolume = 1.0;
  autoInitOnGesture = true;
  windBaseSpeed = 14.0;
  waterfallPos = [0, 30, 0];
  waterfallBasePos = [0, -112, 0];

  initialize() {
    this.ctx = null;
    this.ready = false;
    this.master = null;
    this.comp = null;
    this.gLo = null;
    this.gMid = null;
    this.gHi = null;
    this.bp = null;
    this.gFall = null;
    this.fl = null;
    this.panFall = null;
    this.conv = null;
    this.nextBirdTime = 1.2;
    this._rs = 9;
    this.flightSpeed = this.windBaseSpeed;
    this.waterfallProx = 0;
    this.waterfallPan = 0;

    this._onFlightTelemetry = (data) => {
      if (!data) return;
      if (typeof data.speed === 'number') this.flightSpeed = data.speed;
      if (typeof data.waterfallProx === 'number') this.waterfallProx = data.waterfallProx;
      if (typeof data.waterfallPan === 'number') this.waterfallPan = data.waterfallPan;
    };
    this._onGesture = () => this.initAudio();

    this.app.on('sky_islands:flight_telemetry', this._onFlightTelemetry);
    if (this.autoInitOnGesture && typeof window !== 'undefined') {
      window.addEventListener('pointerdown', this._onGesture, { once: true });
      window.addEventListener('keydown', this._onGesture, { once: true });
    }
    this.on('destroy', () => this.cleanup());
  }

  _rng() {
    this._rs = (this._rs * 1664525 + 1013904223) >>> 0;
    return this._rs / 4294967296;
  }

  initAudio() {
    if (this.ready || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ac = new AudioCtx();
    this.ctx = ac;
    const sr = ac.sampleRate;

    this.master = ac.createGain();
    this.comp = ac.createDynamicsCompressor();
    this.master.gain.value = 0;
    this.master.connect(this.comp);
    this.comp.connect(ac.destination);

    const makeNoise = (sec, colored) => {
      const n = (sr * sec) | 0;
      const b = ac.createBuffer(2, n, sr);
      const x = (sr * 0.3) | 0;
      for (let c = 0; c < 2; c++) {
        const d = b.getChannelData(c);
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;
        for (let i = 0; i < n; i++) {
          const w = this._rng() * 2 - 1;
          b0 = 0.99765 * b0 + w * 0.099046;
          b1 = 0.963 * b1 + w * 0.2965164;
          b2 = 0.57 * b2 + w * 1.0526913;
          d[i] = colored ? (b0 + b1 + b2 + w * 0.1848) * 0.22 : w * 0.5;
        }
        for (let i = 0; i < x; i++) {
          const t = i / x;
          d[i] = d[i] * t + d[n - x + i] * (1 - t);
        }
      }
      const s = ac.createBufferSource();
      s.buffer = b;
      s.loop = true;
      s.loopEnd = (n - x) / sr;
      s.start(0);
      return s;
    };

    const gain = (v) => {
      const g = ac.createGain();
      g.gain.value = v;
      return g;
    };
    const filter = (type, freq, q = 0.7) => {
      const f = ac.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      return f;
    };
    const lfo = (freq, amt, param) => {
      const o = ac.createOscillator();
      const g = gain(amt);
      o.frequency.value = freq;
      o.connect(g);
      g.connect(param);
      o.start(0);
    };

    const wn = makeNoise(7, true);
    const lo = filter('bandpass', 110, 0.5);
    this.gLo = gain(0.05);
    this.bp = filter('bandpass', 520, 0.6);
    this.gMid = gain(0.07);
    const hp = filter('highpass', 2600);
    this.gHi = gain(0.004);

    wn.connect(lo);
    lo.connect(this.gLo);
    this.gLo.connect(this.master);

    wn.connect(this.bp);
    this.bp.connect(this.gMid);
    this.gMid.connect(this.master);

    wn.connect(hp);
    hp.connect(this.gHi);
    this.gHi.connect(this.master);

    lfo(0.085, 150, this.bp.frequency);
    lfo(0.137, 90, this.bp.frequency);
    lfo(0.11, 0.04, this.gMid.gain);
    lfo(0.07, 0.02, this.gLo.gain);

    const fn = makeNoise(5, false);
    const fh = filter('highpass', 130);
    this.fl = filter('lowpass', 1100, 0.5);
    this.gFall = gain(0.03);
    this.panFall = ac.createStereoPanner();
    fn.connect(fh);
    fh.connect(this.fl);
    this.fl.connect(this.panFall);
    this.panFall.connect(this.gFall);
    this.gFall.connect(this.master);

    this.conv = ac.createConvolver();
    const il = (sr * 2.4) | 0;
    const ib = ac.createBuffer(2, il, sr);
    for (let c = 0; c < 2; c++) {
      const d = ib.getChannelData(c);
      for (let i = 0; i < il; i++) {
        d[i] = (this._rng() * 2 - 1) * Math.exp((-i / sr) * 2.6);
      }
    }
    this.conv.buffer = ib;
    const gRev = gain(0.55);
    this.conv.connect(gRev);
    gRev.connect(this.master);

    const now = ac.currentTime;
    this.master.gain.setValueAtTime(0, now);
    this.master.gain.linearRampToValueAtTime(1.3 * this.masterVolume, now + 2.5);
    this.nextBirdTime = now + 1.2;
    this.ready = true;
  }

  _scheduleBird(t, species, pan, vol) {
    const ac = this.ctx;
    const o = ac.createOscillator();
    const g = ac.createGain();
    g.gain.value = 0;
    const p = ac.createStereoPanner();
    o.type = species === 2 ? 'triangle' : 'sine';
    p.pan.value = pan;
    o.connect(g);
    g.connect(p);
    p.connect(this.master);
    p.connect(this.conv);

    let tt = t;
    const n = species === 0 ? 2 + ((this._rng() * 3) | 0) : species === 1 ? 5 + ((this._rng() * 6) | 0) : 1 + ((this._rng() * 2) | 0);
    const f0 = species === 0 ? 3000 + this._rng() * 1700 : species === 1 ? 4100 + this._rng() * 600 : 1350 + this._rng() * 350;

    for (let i = 0; i < n; i++) {
      const f = species === 1 ? f0 + (i & 1) * 450 : f0 * (0.9 + this._rng() * 0.2);
      const d = species === 0 ? 0.09 + this._rng() * 0.05 : species === 1 ? 0.05 : 0.38;
      o.frequency.setValueAtTime(f * (species === 2 ? 1.13 : 0.8), tt);
      o.frequency.exponentialRampToValueAtTime(f * (species === 2 ? 0.84 : 1.22), tt + d * 0.85);
      g.gain.setValueAtTime(0, tt);
      g.gain.linearRampToValueAtTime(vol, tt + d * 0.25);
      g.gain.linearRampToValueAtTime(0, tt + d);
      tt += d + (species === 0 ? 0.05 + this._rng() * 0.09 : species === 1 ? 0.014 : 0.16);
    }
    o.start(t);
    o.stop(tt + 0.05);
  }

  update() {
    if (!this.ready || !this.ctx) return;
    const ac = this.ctx;
    const t = ac.currentTime;

    while (this.nextBirdTime < t + 1.0) {
      const k = this._rng() < 0.45 ? 0 : this._rng() < 0.6 ? 1 : 2;
      if (this.nextBirdTime >= t + 0.05) {
        this._scheduleBird(this.nextBirdTime, k, this._rng() * 1.6 - 0.8, (k === 2 ? 0.09 : 0.06) * (0.4 + this._rng()));
      }
      this.nextBirdTime += 1.2 + this._rng() * 4.8;
    }

    const camPos = this.entity.getPosition();
    const right = this.entity.right;
    const y = clamp(camPos.y, this.waterfallBasePos[1], this.waterfallPos[1]);
    const frac = (this.waterfallPos[1] - y) / Math.max(1, this.waterfallPos[1] - this.waterfallBasePos[1]);
    const dx = lerp(this.waterfallPos[0], this.waterfallBasePos[0], frac) - camPos.x;
    const dz = lerp(this.waterfallPos[2], this.waterfallBasePos[2], frac) - camPos.z;
    const dist = Math.hypot(dx, y - camPos.y, dz);
    const prox = Math.max(this.waterfallProx, 1 / (1 + (dist / 26) ** 2));
    const pan = clamp(((dx * right.x + dz * right.z) / (dist + 1)) * 1.2, -1, 1);

    const s = clamp((this.flightSpeed - 12) / 34, 0, 1);
    this.gLo.gain.setTargetAtTime(0.05 + 0.12 * s, t, 0.35);
    this.gMid.gain.setTargetAtTime(0.11 + 0.3 * s, t, 0.35);
    this.bp.frequency.setTargetAtTime(430 + 760 * s, t, 0.35);
    this.gHi.gain.setTargetAtTime(0.012 + 0.07 * s, t, 0.35);
    this.gFall.gain.setTargetAtTime(0.04 + 0.75 * prox, t, 0.25);
    this.fl.frequency.setTargetAtTime(800 + 2900 * prox, t, 0.25);
    this.panFall.pan.setTargetAtTime(pan, t, 0.2);
  }

  cleanup() {
    this.app.off('sky_islands:flight_telemetry', this._onFlightTelemetry);
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointerdown', this._onGesture);
      window.removeEventListener('keydown', this._onGesture);
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.ready = false;
  }
}
