import { Script, Vec3, Quat, Color, StandardMaterial } from 'playcanvas';

/**
 * WebAudio gunfire and footstep synthesis
 */
export class CinderOpsAudioEngine extends Script {
  static scriptName = 'cinderOpsAudio';
  initialize() { this.ctx = null; }
  playShot() {
    if (!this.ctx && typeof AudioContext !== 'undefined') this.ctx = new AudioContext();
    if (!this.ctx) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(140, this.ctx.currentTime);
    g.gain.setValueAtTime(0.25, this.ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.12);
    o.connect(g).connect(this.ctx.destination); o.start(); o.stop(this.ctx.currentTime + 0.13);
  }
}
