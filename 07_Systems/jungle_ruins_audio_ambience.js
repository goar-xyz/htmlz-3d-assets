import { Script } from 'playcanvas';
import { makeRng, clamp, smoothstep } from './jungle_ruins_noise.js';
import { biquad, makePink, normalize, loopify, makeGesture, dbToGain, TAU } from './jungle_ruins_audio_dsp.js';

export class JungleRuinsAudioAmbience extends Script {
  static scriptName = 'jungleRuinsAudioAmbience';

  initialize() {
    this.ctx = null;
    this.master = null;
    this.ready = false;
    this.layers = {};
    this.gesture = makeGesture(7311);
    this._t = 0;
    this._unlock = () => this.start();
    globalThis.addEventListener?.('pointerdown', this._unlock, { once: true });
    this.on('destroy', () => {
      globalThis.removeEventListener?.('pointerdown', this._unlock);
      this.dispose();
    });
  }

  start() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    const master = ctx.createGain();
    master.gain.value = 0.85;
    master.connect(ctx.destination);
    this.master = master;

    const sr = ctx.sampleRate;
    this._startLoop('windWash', this._bakeWind(sr, 6.0), dbToGain(-18));
    this._startLoop('waterBabble', this._bakeWater(sr, 6.0), dbToGain(-22));
    this._startLoop('insects', this._bakeInsects(sr, 6.0), dbToGain(-24));
    this.ready = true;
  }

  _bakeWind(sr, sec) {
    const n = (sr * sec) | 0;
    const buf = new Float32Array(n);
    const pink = makePink(makeRng(101));
    const bp = biquad('bp', sr, 340, 0.9);
    for (let i = 0; i < n; i++) buf[i] = bp(pink());
    return loopify(normalize(buf, 0.5), sr, 0.25);
  }

  _bakeWater(sr, sec) {
    const n = (sr * sec) | 0;
    const buf = new Float32Array(n);
    const pink = makePink(makeRng(202));
    const lp = biquad('lp', sr, 1800, 0.7);
    const hp = biquad('hp', sr, 240, 0.7);
    for (let i = 0; i < n; i++) buf[i] = lp(hp(pink()));
    return loopify(normalize(buf, 0.55), sr, 0.25);
  }

  _bakeInsects(sr, sec) {
    const n = (sr * sec) | 0;
    const buf = new Float32Array(n);
    const rng = makeRng(303);
    const bp = biquad('bp', sr, 4800, 3.2);
    for (let i = 0; i < n; i++) {
      const env = 0.5 + 0.5 * Math.sin((i / sr) * TAU * 14.0);
      buf[i] = bp((rng() * 2 - 1) * env);
    }
    return loopify(normalize(buf, 0.35), sr, 0.25);
  }

  _startLoop(name, samples, gainVal) {
    const ctx = this.ctx;
    const ab = ctx.createBuffer(1, samples.length, ctx.sampleRate);
    ab.getChannelData(0).set(samples);
    const src = ctx.createBufferSource();
    src.buffer = ab;
    src.loop = true;
    const g = ctx.createGain();
    g.gain.value = gainVal;
    src.connect(g);
    g.connect(this.master);
    src.start();
    this.layers[name] = { src, gain: g, base: gainVal };
  }

  playFootstep(wetness = 0) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const dur = 0.09 + wetness * 0.05;
    const n = (ctx.sampleRate * dur) | 0;
    const ab = ctx.createBuffer(1, n, ctx.sampleRate);
    const ch = ab.getChannelData(0);
    const rng = makeRng((t * 1000) | 0);
    const f0 = 650 + wetness * 900;
    const bp = biquad('bp', ctx.sampleRate, f0, 1.4);
    for (let i = 0; i < n; i++) {
      const env = Math.exp((-i / ctx.sampleRate) * 28);
      ch[i] = bp((rng() * 2 - 1) * env);
    }
    normalize(ch, 0.45);
    const src = ctx.createBufferSource();
    src.buffer = ab;
    const g = ctx.createGain();
    g.gain.value = 0.35;
    src.connect(g);
    g.connect(this.master);
    src.start(t);
  }

  update(dt) {
    if (!this.ready) return;
    this._t += dt;
    const g = this.gesture(this._t);
    if (this.layers.windWash) {
      this.layers.windWash.gain.gain.value = this.layers.windWash.base * (0.4 + 0.8 * smoothstep(0.2, 0.9, g));
    }
  }

  dispose() {
    for (const k of Object.keys(this.layers)) {
      try { this.layers[k].src.stop(); this.layers[k].src.disconnect(); } catch {}
    }
    this.layers = {};
    if (this.ctx) { try { this.ctx.close(); } catch {} this.ctx = null; }
    this.ready = false;
  }
}
