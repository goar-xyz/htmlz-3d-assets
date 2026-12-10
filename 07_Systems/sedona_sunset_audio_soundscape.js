import { Script } from 'playcanvas';

export class Soundscape {
  constructor(opts = {}) {
    this.ctx = null;
    this.master = null;
    this.windGain = null;
    this.windFilter = null;
    this.running = false;
    this.windSpeed = 0.35;
    this.opts = opts;
  }

  start() {
    if (this.running || typeof window === 'undefined') return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;

    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.25;
    this.master.connect(this.ctx.destination);

    const bufSize = this.ctx.sampleRate * 2;
    const noiseBuf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufSize; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 340;
    this.windFilter.Q.value = 1.8;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.3;

    src.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.master);
    src.start();
    this.running = true;
  }

  update(dt, time = 0) {
    this.windSpeed = 0.35 + 0.25 * Math.sin(time * 0.23) + 0.12 * Math.sin(time * 0.67);
    if (!this.running || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.windFilter.frequency.setTargetAtTime(240 + this.windSpeed * 420, now, 0.15);
    this.windGain.gain.setTargetAtTime(0.15 + this.windSpeed * 0.45, now, 0.15);
  }

  dispose() {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.running = false;
    }
  }
}

export function createAudio(opts = {}) {
  const scape = new Soundscape(opts);
  const resume = () => {
    scape.start();
    if (scape.ctx && scape.ctx.state === 'suspended') {
      scape.ctx.resume().catch(() => {});
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('pointerdown', resume, { once: true });
    window.addEventListener('keydown', resume, { once: true });
  }
  return {
    api: scape,
    update: (dt, t) => scape.update(dt, t),
    dispose: () => scape.dispose(),
  };
}

export class SedonaSunsetAudioSoundscapeScript extends Script {
  static scriptName = 'sedonaSunsetAudioSoundscape';
  initialize() {
    this.time = 0;
    this.audio = createAudio({ entity: this.entity });
    this.on('destroy', () => this.audio.dispose());
  }
  update(dt) {
    this.time += dt;
    this.audio.update(dt, this.time);
  }
}
