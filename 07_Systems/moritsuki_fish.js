import * as pc from 'playcanvas';

/**
 * Procedural fish surface generation
 * Game: 48_Moritsuki | Categories: assets, rendering
 * Mechanism: Fish texture generation is available as readable worker code in both common and eel-game pipelines.
 */
export class MoritsukiFish extends pc.Script {
    static scriptName = 'moritsuki_fish';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('moritsuki_fish:ready', this._state);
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

export function createMoritsukiFishSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(MoritsukiFish, { properties: options });
}
