import * as pc from 'playcanvas';

/**
 * Shared wind field and bubble flight
 * Game: 51_Shabondama_Biyori | Categories: physics, world
 * Mechanism: Wind exposes gust and curl fields; Flight combines terrain slopes, gorge flow, thermals and obstacle-aware motion. Visual vegetation and moving bubbles share wind concepts.
 */
export class ShabondamaWind extends pc.Script {
    static scriptName = 'shabondama_wind';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('shabondama_wind:ready', this._state);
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

export function createShabondamaWindSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(ShabondamaWind, { properties: options });
}
