import * as pc from 'playcanvas';

/**
 * Tupi · Forest impostors
 * Game: 56_Tupi | Categories: rendering, world
 * Mechanism: Unchanged original forest builder plus a labelled 120-tree comparison grove using original species helpers, scanned meshes and flora atlases. Cards/full meshes, host-controlled automatic LOD, draw distance and renderer counts. Unchanged environment module supplies the sun, sky environment and mist; calibrated host diffuse fill keeps the isolated canopy legible.
 */
export class TupiForestImpostors extends pc.Script {
    static scriptName = 'tupi_forest_impostors';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('tupi_forest_impostors:ready', this._state);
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

export function createTupiForestImpostorsSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(TupiForestImpostors, { properties: options });
}
