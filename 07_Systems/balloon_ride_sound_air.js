import { Script } from 'playcanvas';

export class BalloonRideSoundAir extends Script {
  static scriptName = 'balloonRideSoundAir';

  initialize() {
    this.gainNode = null;
    this.filterNode = null;
    this.windSpeed = 2.5;
    this.app.on('balloon_ride:wind_updated', (w) => {
      if (w) this.windSpeed = Math.hypot(w.x, w.y);
    });
  }

  attachAudio(ctx, master, pinkBuffer) {
    if (!ctx || !master || !pinkBuffer || this.gainNode) return;
    const src = ctx.createBufferSource();
    src.buffer = pinkBuffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 320;
    filter.Q.value = 0.7;
    const gain = ctx.createGain();
    gain.gain.value = 0.04;
    src.connect(filter).connect(gain).connect(master);
    src.start();
    this.filterNode = filter;
    this.gainNode = gain;
  }

  update() {
    if (!this.gainNode || !this.filterNode) return;
    const k = Math.min(1, this.windSpeed / 8);
    this.gainNode.gain.value = 0.02 + k * 0.08;
    this.filterNode.frequency.value = 240 + k * 420;
  }
}
