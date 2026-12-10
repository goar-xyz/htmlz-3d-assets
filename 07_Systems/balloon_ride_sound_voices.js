import { Script } from 'playcanvas';

export function playChurchBell(ctx, dest, freq = 523.25) {
  if (!ctx || !dest) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
  osc.connect(gain).connect(dest);
  osc.start(now);
  osc.stop(now + 2.5);
}

export class BalloonRideSoundVoices extends Script {
  static scriptName = 'balloonRideSoundVoices';

  initialize() {
    this.nextChirp = 2.0;
    this.agl = 120;
    this.app.on('balloon_ride:flight_state', (s) => {
      if (s && typeof s.agl === 'number') this.agl = s.agl;
    });
  }

  update(dt) {
    this.nextChirp -= dt;
    if (this.nextChirp <= 0) {
      this.nextChirp = 3.5 + Math.random() * 5.0;
      if (this.agl < 180) {
        this.app.fire('balloon_ride:ambient_bird_chirp');
      }
    }
  }
}
