import { Script } from 'playcanvas';

export class BalloonRideRide extends Script {
  static scriptName = 'balloonRideRide';

  pilotEntity = null;
  burnerLightEntity = null;
  flameEntity = null;

  initialize() {
    this.burnerActive = false;
    this.flameIntensity = 0;
    this.agl = 120;

    this.app.on('balloon_ride:flight_state', (s) => {
      if (!s) return;
      this.burnerActive = Boolean(s.burner);
      if (typeof s.agl === 'number') this.agl = s.agl;
    });
  }

  update(dt) {
    const target = this.burnerActive ? 1 : 0;
    this.flameIntensity += (target - this.flameIntensity) * (1 - Math.exp(-dt * 18));

    if (this.burnerLightEntity?.light) {
      this.burnerLightEntity.light.intensity = this.flameIntensity * 3.2;
      this.burnerLightEntity.enabled = this.flameIntensity > 0.02;
    }

    if (this.flameEntity) {
      this.flameEntity.enabled = this.flameIntensity > 0.05;
      const s = 0.6 + this.flameIntensity * 0.55;
      this.flameEntity.setLocalScale(s * 0.85, s * 1.4, s * 0.85);
    }

    if (this.pilotEntity?.anim) {
      this.pilotEntity.anim.setBoolean('burner', this.burnerActive);
      this.pilotEntity.anim.setBoolean('lookOver', !this.burnerActive && this.agl < 85);
    }
  }
}
