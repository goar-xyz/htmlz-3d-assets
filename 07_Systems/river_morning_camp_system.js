import { Script, Color, KEY_F } from 'playcanvas';

/**
 * Campfire flicker light, cabin door toggle, and indoor/outdoor lantern warmth controller.
 */
export class RiverMorningCampSystem extends Script {
  static scriptName = 'riverMorningCampSystem';

  /** @attribute */
  fireLightEntityName = 'CampfireLight';

  /** @attribute */
  lanternLightEntityName = 'CabinLanternLight';

  /** @attribute */
  doorEntityName = 'Cabin_Door';

  /** @attribute */
  baseFireIntensity = 2.4;

  _fireLight = null;
  _lanternLight = null;
  _door = null;
  _doorOpen = false;
  _doorAngle = 0;
  _t = 0;

  initialize() {
    this._fireLight = this.app.root.findByName(this.fireLightEntityName);
    this._lanternLight = this.app.root.findByName(this.lanternLightEntityName);
    this._door = this.app.root.findByName(this.doorEntityName);

    this.app.on('riverMorning:timeOfDayChanged', (tod) => {
      const nightBoost = tod === 'night' ? 1.5 : tod === 'golden' || tod === 'dawn' ? 1.15 : 0.7;
      if (this._lanternLight?.light) {
        this._lanternLight.light.intensity = 1.4 * nightBoost;
      }
    });
  }

  toggleDoor() {
    this._doorOpen = !this._doorOpen;
    this.app.fire('riverMorning:doorToggled', this._doorOpen);
  }

  update(dt) {
    this._t += dt;
    if (this.app.keyboard?.wasPressed(KEY_F)) {
      this.toggleDoor();
    }

    if (this._fireLight?.light) {
      const f1 = Math.sin(this._t * 11.3) * 0.14;
      const f2 = Math.sin(this._t * 23.7 + 1.1) * 0.08;
      this._fireLight.light.intensity = Math.max(0.6, this.baseFireIntensity * (1.0 + f1 + f2));
      this._fireLight.light.color = new Color(1.0, 0.56 + f1 * 0.25, 0.22);
    }

    if (this._door) {
      const target = this._doorOpen ? 88 : 0;
      this._doorAngle += (target - this._doorAngle) * Math.min(1, 7.0 * dt);
      this._door.setLocalEulerAngles(0, this._doorAngle, 0);
    }
  }
}
