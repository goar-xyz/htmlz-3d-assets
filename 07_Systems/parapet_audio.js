import { Script, Vec3, Quat, Color, StandardMaterial } from 'playcanvas';

/**
 * Procedural WebAudio parkour foley and wind synthesis
 */
export class ParapetAudioSystem extends Script {
  static scriptName = 'parapetAudio';
  initialize() {
    this.ctx = null;
  }
  playFootstep(surface = 'concrete') {
    if (!this.ctx && typeof AudioContext !== 'undefined') this.ctx = new AudioContext();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.frequency.value = surface === 'metal' ? 210 : 115;
    gain.gain.setValueAtTime(0.18, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.09);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(); osc.stop(this.ctx.currentTime + 0.1);
  }
}
