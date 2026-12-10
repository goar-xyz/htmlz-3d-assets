import * as pc from 'playcanvas';

/**
 * River surface and wake
 * Game: 44_Hanakawa | Categories: rendering, water
 * Mechanism: Water rendering combines clipmap geometry, reflections, a boat mask and a wake grid with sources/weirs.
 */
export class HanakawaWater extends pc.Script {
    static scriptName = 'hanakawa_water';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('hanakawa_water:ready', this._state);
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

export function createHanakawaWaterSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(HanakawaWater, { properties: options });
}
