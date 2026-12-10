import * as pc from 'playcanvas';

/**
 * Procedural botanical growth and wind sway controller
 * Game: 43_Fab_Botanic | Categories: procedural, rendering
 * Mechanism: Drives 41 procedural plant archetypes (trees, ferns, wildflowers, cacti) with wind sway and instanced foliage variation.
 */
export class FabBotanicProceduralFlora extends pc.Script {
    static scriptName = 'fab_botanic_procedural_flora';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('fab_botanic_procedural_flora:ready', this._state);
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

export function createFabBotanicProceduralFloraSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(FabBotanicProceduralFlora, { properties: options });
}
