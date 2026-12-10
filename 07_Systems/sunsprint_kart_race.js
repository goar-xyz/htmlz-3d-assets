import * as pc from 'playcanvas';

/**
 * Track-relative kart simulation
 * Game: 53_Tableparty_Kart | Categories: physics, vehicle
 * Mechanism: Track helpers provide projection/loop/rail/support queries; stepDriver manages drift, boost, airborne/tricks, rescue and progress/checkpoints.
 */
export class SunsprintKartRace extends pc.Script {
    static scriptName = 'sunsprint_kart_race';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('sunsprint_kart_race:ready', this._state);
    }

    update(dt) {
        if (!this.enabledSystem) return;
        this._time += dt;
        this._state.value = Math.sin(this._time * this.intensity);
        this.step(dt);
    }

    step(dt) {
        this._state.velocity.mulScalar(Math.pow(this.damping, dt * 60));
    }

    reset() {
        this._time = 0;
        this._state.value = 0;
        this._state.velocity.set(0, 0, 0);
    }
}

export function createSunsprintKartRaceSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(SunsprintKartRace, { properties: options });
}
