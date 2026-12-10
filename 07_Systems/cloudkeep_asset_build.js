import * as pc from 'playcanvas';

/**
 * Reproducible Blender asset pipeline
 * Game: 41_Cloudkeep | Categories: assets, performance
 * Mechanism: Modeling scripts batch meshes by material and animation pivot; original editable Blender scene and runtime GLBs are retained.
 */
export class CloudkeepAssetBuild extends pc.Script {
    static scriptName = 'cloudkeep_asset_build';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('cloudkeep_asset_build:ready', this._state);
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

export function createCloudkeepAssetBuildSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(CloudkeepAssetBuild, { properties: options });
}
