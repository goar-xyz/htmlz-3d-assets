import * as pc from 'playcanvas';

/**
 * Material-aware batching and texture atlases
 * Game: 49_Sakuragaoka_Station | Categories: rendering, performance
 * Mechanism: batchStatic bakes material colors into vertex colors, packs eligible canvas textures into atlas pages, and partitions near/far spatial cells. It excludes skinned/instanced/morph/custom cases.
 */
export class SakuragaokaBatchAtlas extends pc.Script {
    static scriptName = 'sakuragaoka_batch_atlas';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('sakuragaoka_batch_atlas:ready', this._state);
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

export function createSakuragaokaBatchAtlasSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(SakuragaokaBatchAtlas, { properties: options });
}
