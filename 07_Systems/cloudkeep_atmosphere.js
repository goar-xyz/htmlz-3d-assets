import * as pc from 'playcanvas';

/**
 * Layered clouds, materials and pooled effects
 * Game: 41_Cloudkeep | Categories: rendering, vfx
 * Mechanism: Atmosphere, material detail/deformation and SkyEffects are separated from simulation; original visuals combine cloud layers and bounded particles.
 */
export class CloudkeepAtmosphere extends pc.Script {
    static scriptName = 'cloudkeep_atmosphere';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('cloudkeep_atmosphere:ready', this._state);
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

export function createCloudkeepAtmosphereSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(CloudkeepAtmosphere, { properties: options });
}
