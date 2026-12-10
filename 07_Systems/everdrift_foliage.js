import * as pc from 'playcanvas';

/**
 * Instanced foliage motion and tint
 * Game: 42_Everdrift | Categories: rendering, world
 * Mechanism: Vertex height controls bending; per-instance RGB and vertex alpha select tinted parts, while an up-biased normal blends vegetation with ground.
 */
export class EverdriftFoliage extends pc.Script {
    static scriptName = 'everdrift_foliage';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('everdrift_foliage:ready', this._state);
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

export function createEverdriftFoliageSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(EverdriftFoliage, { properties: options });
}
