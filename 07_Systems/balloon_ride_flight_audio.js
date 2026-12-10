import { Script } from 'playcanvas';
import { createPinkNoiseBuffer } from './balloon_ride_sound_dsp.js';

export class BalloonRideFlightAudio extends Script {
  static scriptName = 'balloonRideFlightAudio';

  initialize() {
    this.ctx = null;
    this.master = null;
    this.burnerGain = null;
    this.ventGain = null;
    this.muted = false;
    this.burnerActive = false;
    this.ventActive = false;

    this.app.on('balloon_ride:first_interaction', () => this._boot());
    this.app.on('balloon_ride:toggle_mute', () => {
      this.muted = !this.muted;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.7, this.ctx.currentTime, 0.08);
      }
    });
    this.app.on('balloon_ride:flight_state', (s) => {
      if (!s) return;
      this.burnerActive = Boolean(s.burner);
      this.ventActive = Boolean(s.vent);
    });
  }

  _boot() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.7;
    this.master.connect(this.ctx.destination);

    const pink = createPinkNoiseBuffer(this.ctx, 4, 13);

    const bSrc = this.ctx.createBufferSource();
    bSrc.buffer = pink;
    bSrc.loop = true;
    const bFilter = this.ctx.createBiquadFilter();
    bFilter.type = 'lowpass';
    bFilter.frequency.value = 620;
    this.burnerGain = this.ctx.createGain();
    this.burnerGain.gain.value = 0;
    bSrc.connect(bFilter).connect(this.burnerGain).connect(this.master);
    bSrc.start();

    const vSrc = this.ctx.createBufferSource();
    vSrc.buffer = pink;
    vSrc.loop = true;
    const vFilter = this.ctx.createBiquadFilter();
    vFilter.type = 'highpass';
    vFilter.frequency.value = 900;
    this.ventGain = this.ctx.createGain();
    this.ventGain.gain.value = 0;
    vSrc.connect(vFilter).connect(this.ventGain).connect(this.master);
    vSrc.start();
  }

  update() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.burnerGain) {
      this.burnerGain.gain.setTargetAtTime(this.burnerActive ? 0.35 : 0, now, 0.06);
    }
    if (this.ventGain) {
      this.ventGain.gain.setTargetAtTime(this.ventActive ? 0.18 : 0, now, 0.05);
    }
  }
}
