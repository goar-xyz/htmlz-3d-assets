import { Script } from 'playcanvas';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, v) => {
  const t = clamp((v - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

function noiseBuffer(ctx, seconds = 3) {
  const n = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      d[i] = clamp((b0 + b1 + b2 + w * 0.14) * 1.4, -1, 1);
    }
  }
  return buf;
}

function reverbIR(ctx) {
  const n = Math.floor(ctx.sampleRate * 1.6);
  const buf = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.42));
  }
  return buf;
}

export function createEngine(ctx, destination = ctx.destination) {
  const master = ctx.createGain();
  master.gain.value = 0.72;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -10;
  comp.knee.value = 14;
  comp.ratio.value = 4;
  master.connect(comp);
  comp.connect(destination);

  const noise = noiseBuffer(ctx, 3);
  const loopNoise = (type, freq, q) => {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = 0;
    src.connect(f);
    f.connect(g);
    src.start(0);
    return { f, g };
  };

  const dry = ctx.createGain();
  dry.connect(master);
  const tunnelBus = ctx.createGain();
  tunnelBus.gain.value = 0;
  const conv = ctx.createConvolver();
  conv.buffer = reverbIR(ctx);
  tunnelBus.connect(conv);
  conv.connect(master);

  const rumble = loopNoise('bandpass', 120, 1.3);
  rumble.g.connect(dry);
  rumble.g.connect(tunnelBus);

  const howl = loopNoise('bandpass', 420, 2.2);
  howl.g.connect(dry);
  howl.g.connect(tunnelBus);

  const wind = loopNoise('bandpass', 600, 0.6);
  wind.g.connect(dry);

  const chainBed = loopNoise('bandpass', 340, 2.4);
  chainBed.g.connect(dry);

  const brakeBed = loopNoise('bandpass', 2200, 3.8);
  brakeBed.g.connect(dry);

  const lakeBed = loopNoise('lowpass', 720, 0.6);
  lakeBed.g.connect(dry);

  function click(t, speed = 4.7) {
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(1400 + speed * 40, t);
    o.frequency.exponentialRampToValueAtTime(320, t + 0.035);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.24, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    o.connect(g);
    g.connect(dry);
    o.start(t);
    o.stop(t + 0.055);
  }

  function joint(t, speed = 18) {
    const k = clamp(speed / 30, 0.25, 1.2);
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(160 * k + 60, t);
    o.frequency.exponentialRampToValueAtTime(52, t + 0.07);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.22 * k, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    o.connect(g);
    g.connect(dry);
    o.connect(tunnelBus);
    o.start(t);
    o.stop(t + 0.1);
  }

  function brakeRelease(t) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 1800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.2, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    src.connect(f);
    f.connect(g);
    g.connect(dry);
    src.start(t);
    src.stop(t + 0.36);
  }

  function apply(snap, t, tc = 0.04) {
    const k = clamp(snap.v / 32, 0, 1.15);
    const roll = snap.roll ?? 1;
    rumble.f.frequency.setTargetAtTime(lerp(75, 220, k), t, tc);
    rumble.g.gain.setTargetAtTime(snap.v > 0.4 ? (0.04 + k * 0.24) * roll : 0, t, tc);

    howl.f.frequency.setTargetAtTime(lerp(240, 740, k), t, tc);
    howl.g.gain.setTargetAtTime(k * k * 0.15 * roll, t, tc);

    wind.f.frequency.setTargetAtTime(lerp(280, 1450, k), t, tc);
    wind.g.gain.setTargetAtTime(smoothstep(0.18, 0.95, k) * 0.2 * (snap.pov ?? 1), t, tc);

    chainBed.g.gain.setTargetAtTime(snap.lift ? 0.08 : 0, t, tc);
    brakeBed.g.gain.setTargetAtTime(snap.brake ? 0.12 : 0, t, tc);
    lakeBed.g.gain.setTargetAtTime((snap.lake ?? 0) * 0.07, t, 0.1);
    tunnelBus.gain.setTargetAtTime((snap.tunnel ?? 0) * 0.55, t, 0.06);
  }

  return { master, dry, apply, click, joint, brakeRelease };
}

export class CoasterAudioEngine extends Script {
  static scriptName = 'coasterAudioEngine';
  initialize() {
    this.ctx = null;
    this.engine = null;
  }
  initAudio() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.engine;
    }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return null;
    this.ctx = new AC();
    this.engine = createEngine(this.ctx);
    return this.engine;
  }
  updateState(snap) {
    if (this.engine && this.ctx) this.engine.apply(snap, this.ctx.currentTime);
  }
}
