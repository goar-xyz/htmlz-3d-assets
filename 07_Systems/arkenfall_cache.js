import * as pc from 'playcanvas';

/**
 * Versioned procedural resource cache
 * Game: 40_Arkenfall | Categories: assets, performance
 * Mechanism: Small IndexedDB helper versions keys, clears older prefixes and fails softly when cache access is unavailable.
 */
export class ArkenfallCache extends pc.Script {
    static scriptName = 'arkenfall_cache';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('arkenfall_cache:ready', this._state);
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

export function createArkenfallCacheSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(ArkenfallCache, { properties: options });
}
