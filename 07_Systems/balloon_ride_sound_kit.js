import { Script } from 'playcanvas';

export const GEN_SR = 44100;

export class BalloonRideSoundKit extends Script {
  static scriptName = 'balloonRideSoundKit';

  initialize() {
    this.burnerActive = false;
    this.ventActive = false;
    this.agl = 120;
    this.app.on('balloon_ride:flight_state', (s) => {
      if (!s) return;
      this.burnerActive = Boolean(s.burner);
      this.ventActive = Boolean(s.vent);
      if (typeof s.agl === 'number') this.agl = s.agl;
    });
  }
}
