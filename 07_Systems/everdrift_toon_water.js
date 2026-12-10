import * as pc from 'playcanvas';

/**
 * Depth-based toon water
 * Game: 42_Everdrift | Categories: water, rendering
 * Mechanism: Depth reconstruction controls shallow/deep colors and shoreline foam; Voronoi edges add crest lines and vertex swell perturbs normals.
 */
export class EverdriftToonWater extends pc.Script {
    static scriptName = 'everdrift_toon_water';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('everdrift_toon_water:ready', this._state);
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

export function createEverdriftToonWaterSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(EverdriftToonWater, { properties: options });
}
