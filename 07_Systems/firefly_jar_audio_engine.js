import { Script } from 'playcanvas';

const FILES = { crickets: 'crickets.mp3', nightbed: 'nightbed.mp3', breeze: 'breeze.mp3' };

const BEAT = 0.75;
const BARS = 16;
const MELODY = [
  [[0, 69, 1], [1, 72, 1], [2, 77, 1]],
  [[0, 76, 2], [2, 74, 1]],
  [[0, 74, 1], [1, 77, 1], [2, 81, 1]],
  [[0, 79, 2], [2, 77, 1]],
  [[0, 81, 1], [1, 79, 1], [2, 77, 1]],
  [[0, 74, 2], [2, 77, 1]],
  [[0, 76, 1], [1, 79, 1], [2, 76, 1]],
  [[0, 72, 3]],
  [[0, 69, 1], [1, 72, 1], [2, 77, 1]],
  [[0, 76, 2], [2, 72, 1]],
  [[0, 74, 1], [1, 77, 1], [2, 82, 1]],
  [[0, 81, 2], [2, 77, 1]],
  [[0, 79, 1], [1, 82, 1], [2, 79, 1]],
  [[0, 72, 1], [1, 76, 1], [2, 79, 1]],
  [[0, 77, 3]],
  [[0, 72, 1], [1, 69, 1], [2, 65, 1]],
];
const CHORDS = [
  [53, 60, 57], [52, 60, 55], [50, 57, 53], [46, 53, 58], [45, 53, 60], [46, 53, 58], [48, 55, 52], [48, 58, 52],
  [53, 60, 57], [45, 52, 57], [46, 53, 58], [45, 53, 60], [43, 50, 58], [48, 55, 52], [41, 53, 57], [41, 48, 53],
];
const SPARKLE = [[0.5, 89], [1.5, 84], [2.5, 93]];
const CHIME_SCALE = [77, 79, 81, 84, 86, 89, 91, 93, 96, 98];
const LEVEL_GAIN = [0.34, 0.5, 0.64, 0.74, 0.84, 1.0];

const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
export const levelForCount = (n) => (n >= 20 ? 5 : n >= 15 ? 4 : n >= 10 ? 3 : n >= 5 ? 2 : n >= 1 ? 1 : 0);

function makeImpulse(ctx, seconds = 2.8) {
  const n = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, n, ctx.sampleRate);
  let seed = 12345;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const k = 0.25 + 0.6 * t;
      lp += (rnd() - lp) * (1 - k);
      d[i] = lp * Math.pow(1 - t, 2.6) * (i < 400 ? i / 400 : 1);
    }
  }
  return buf;
}

function makeNoise(ctx) {
  const n = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let seed = 777;
  for (let i = 0; i < n; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    d[i] = seed / 2147483648 - 1;
  }
  return buf;
}

/**
 * Web Audio ambience, procedural music-box lullaby, and catch/release SFX engine for Firefly Jar.
 */
export class FireflyJarAudioEngine extends Script {
  static scriptName = 'fireflyJarAudioEngine';

  baseUrl = './assets/audio/';
  ctx = null;
  ready = false;
  muted = false;
  level = 0;
  buffers = {};
  loops = [];
  nextBeat = 0;
  beatIndex = 0;
  musicOn = false;

  async start(externalCtx = null) {
    if (this.ready) return;
    const AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AudioCtx && !externalCtx) return;
    this.ctx = externalCtx || new AudioCtx();
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume().catch(() => {});
    }

    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.85;
    this.master.connect(this.ctx.destination);

    this.reverb = this.ctx.createConvolver();
    this.reverb.buffer = makeImpulse(this.ctx);
    this.revGain = this.ctx.createGain();
    this.revGain.gain.value = 0.34;
    this.reverb.connect(this.revGain);
    this.revGain.connect(this.master);

    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = LEVEL_GAIN[this.level] * 0.45;
    this.musicBus.connect(this.master);
    this.musicBus.connect(this.reverb);

    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = 0.7;
    this.sfxBus.connect(this.master);
    this.sfxBus.connect(this.reverb);

    this.noiseBuf = makeNoise(this.ctx);

    try {
      const pairs = await Promise.all(
        Object.entries(FILES).map(async ([k, f]) => {
          const res = await fetch(this.baseUrl + f);
          const ab = await res.arrayBuffer();
          return [k, await this.ctx.decodeAudioData(ab)];
        })
      );
      for (const [k, buf] of pairs) {
        this.buffers[k] = buf;
      }
      this._startAmbience();
    } catch {
      // Ambience files optional in standalone preview
    }

    this.nextBeat = this.ctx.currentTime + 0.1;
    this.musicOn = true;
    this.ready = true;
  }

  _startAmbience() {
    for (const [k, gainVal] of [['crickets', 0.22], ['nightbed', 0.18], ['breeze', 0.14]]) {
      const buf = this.buffers[k];
      if (!buf) continue;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const g = this.ctx.createGain();
      g.gain.value = gainVal;
      src.connect(g);
      g.connect(this.master);
      src.start();
      this.loops.push({ src, g });
    }
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.06);
    }
  }

  setCount(n) {
    this.level = levelForCount(n);
    if (this.musicBus && this.ctx) {
      this.musicBus.gain.setTargetAtTime(LEVEL_GAIN[this.level] * 0.45, this.ctx.currentTime, 0.4);
    }
  }

  _playTone(freq, time, dur, gainVal, type = 'sine', bus = this.musicBus) {
    if (!this.ctx || !bus) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainVal), time + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(g);
    g.connect(bus);
    osc.start(time);
    osc.stop(time + dur + 0.05);
  }

  catchChime(index = 0, time = this.ctx?.currentTime) {
    if (!this.ready || !this.ctx) return;
    const note = CHIME_SCALE[index % CHIME_SCALE.length];
    this._playTone(hz(note), time, 1.4, 0.26, 'sine', this.sfxBus);
    this._playTone(hz(note + 12), time + 0.02, 0.9, 0.08, 'triangle', this.sfxBus);
  }

  lid(time = this.ctx?.currentTime) {
    if (!this.ready || !this.ctx || !this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800;
    bp.Q.value = 2.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxBus);
    src.start(time);
    src.stop(time + 0.1);
  }

  miss(time = this.ctx?.currentTime) {
    if (!this.ready || !this.ctx || !this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 650;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.1, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.sfxBus);
    src.start(time);
    src.stop(time + 0.14);
  }

  release(time = this.ctx?.currentTime) {
    if (!this.ready || !this.ctx) return;
    CHIME_SCALE.slice(0, 6).forEach((m, i) => {
      this._playTone(hz(m), time + i * 0.11, 2.2, 0.16, 'sine', this.sfxBus);
    });
  }

  update() {
    if (!this.ready || !this.musicOn || !this.ctx) return;
    const horizon = this.ctx.currentTime + 0.25;
    while (this.nextBeat < horizon) {
      const bar = Math.floor(this.beatIndex / 3) % BARS;
      const beatInBar = this.beatIndex % 3;
      const t = this.nextBeat;
      for (const [b, m, len] of MELODY[bar]) {
        if (b === beatInBar) this._playTone(hz(m), t, len * BEAT * 1.4, 0.18, 'sine');
      }
      if (this.level >= 2 && beatInBar === 0) {
        for (const m of CHORDS[bar]) this._playTone(hz(m), t, BEAT * 2.6, 0.07, 'triangle');
      }
      if (this.level >= 4) {
        for (const [sb, sm] of SPARKLE) {
          if (Math.floor(sb) === beatInBar) {
            this._playTone(hz(sm), t + (sb - Math.floor(sb)) * BEAT, 0.7, 0.05, 'sine');
          }
        }
      }
      this.nextBeat += BEAT;
      this.beatIndex++;
    }
  }
}

export async function renderOffline({ duration = 10, sampleRate = 48000 } = {}) {
  const OfflineCtx = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
  if (!OfflineCtx) return null;
  const ctx = new OfflineCtx(2, Math.floor(duration * sampleRate), sampleRate);
  return ctx.startRendering();
}
