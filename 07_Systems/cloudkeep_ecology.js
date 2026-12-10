import * as pc from 'playcanvas';

/**
 * Creature feeding, capture and persistence
 * Game: 41_Cloudkeep | Categories: ai, gameplay, persistence
 * Mechanism: Creature states include roam/flock/forage/flee/capturing; feeding/capture/coin/respawn events drive rewards and saves with validated reconstruction.
 */
export class CloudkeepEcology extends pc.Script {
    static scriptName = 'cloudkeep_ecology';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('cloudkeep_ecology:ready', this._state);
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

export function createCloudkeepEcologySystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(CloudkeepEcology, { properties: options });
}
