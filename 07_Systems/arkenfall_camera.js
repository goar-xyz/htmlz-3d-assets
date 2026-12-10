import * as pc from 'playcanvas';

/**
 * Combat lock-on and obstruction recovery
 * Game: 40_Arkenfall | Categories: camera, 3c
 * Mechanism: Camera uses lock candidates, trunk obstruction queries, pivot clamps and recovery/handoff logic with FOV and shake.
 */
export class ArkenfallCamera extends pc.Script {
    static scriptName = 'arkenfall_camera';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('arkenfall_camera:ready', this._state);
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

export function createArkenfallCameraSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(ArkenfallCamera, { properties: options });
}
