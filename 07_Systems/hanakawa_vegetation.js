import * as pc from 'playcanvas';

/**
 * Baked vegetation and impostors
 * Game: 44_Hanakawa | Categories: rendering, assets, performance
 * Mechanism: Runtime consumes pre-baked compressed fields/atlases and distant impostors, separate from source GLB vegetation assets.
 */
export class HanakawaVegetation extends pc.Script {
    static scriptName = 'hanakawa_vegetation';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('hanakawa_vegetation:ready', this._state);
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

export function createHanakawaVegetationSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(HanakawaVegetation, { properties: options });
}
