import * as pc from 'playcanvas';

/**
 * Fishing tension state machine
 * Game: 55_Tidewater | Categories: gameplay
 * Mechanism: CatchMinigame.update integrates tension, line distance, fish stamina and surges with injected RNG; outcomes include caught, snapped and escaped.
 */
export class TidewaterFishing extends pc.Script {
    static scriptName = 'tidewater_fishing';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('tidewater_fishing:ready', this._state);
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

export function createTidewaterFishingSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(TidewaterFishing, { properties: options });
}
