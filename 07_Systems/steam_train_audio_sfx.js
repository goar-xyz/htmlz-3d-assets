import { Script } from 'playcanvas';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createSteamTrainAudio() {
  let ctx = null, master = null, noiseBuf = null, ready = false;
  let chuffPhase = 0, railTimer = 0;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.75;
    master.connect(ctx.destination);

    const len = ctx.sampleRate * 2;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    ready = true;
  }

  function chuff(intensity = 0.7) {
    if (!ready) return;
    const t = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(340, t); f.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.28 * clamp(intensity, 0.1, 1), t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t); s.stop(t + 0.21);
  }

  function railClack() {
    if (!ready) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(145, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.06);
    g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + 0.08);
  }

  function whistle(duration = 1.2) {
    init();
    if (!ready) return;
    const t = ctx.currentTime;
    const freqs = [392.0, 493.88, 587.33];
    for (const f0 of freqs) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f0 * 0.98, t);
      o.frequency.linearRampToValueAtTime(f0, t + 0.12);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1600;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.1);
      g.gain.setValueAtTime(0.09, t + duration - 0.2);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      o.connect(lp); lp.connect(g); g.connect(master);
      o.start(t); o.stop(t + duration + 0.05);
    }
  }

  function update(dt, speedMps = 12) {
    if (!ready || speedMps <= 0.2) return;
    const chuffRate = clamp(speedMps * 0.45, 0.8, 8);
    chuffPhase += dt * chuffRate;
    if (chuffPhase >= 1) { chuffPhase -= 1; chuff(clamp(speedMps / 18, 0.25, 1)); }
    railTimer += dt * (speedMps / 18);
    if (railTimer >= 1) { railTimer -= 1; railClack(); }
  }

  function dispose() {
    if (ctx) { try { ctx.close(); } catch {} ctx = null; }
    ready = false;
  }

  return { init, chuff, railClack, whistle, update, dispose };
}

export class SteamTrainAudioSfx extends Script {
  static scriptName = 'steamTrainAudioSfx';
  speedMps = 12;

  initialize() {
    this.audio = createSteamTrainAudio();
    this._unlock = () => this.audio.init();
    globalThis.addEventListener?.('pointerdown', this._unlock, { once: true });
    this.on('destroy', () => {
      globalThis.removeEventListener?.('pointerdown', this._unlock);
      this.audio?.dispose();
    });
  }

  update(dt) {
    this.audio?.update(dt, this.speedMps);
  }
}
