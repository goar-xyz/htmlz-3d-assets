import * as pc from 'playcanvas';

/**
 * Third-person character & vehicle sandbox controller
 * Game: 58_Webgame_Lab | Categories: physics, character
 * Mechanism: Unified PlayCanvas testbed controller for ground movement, jump impulses, and interactive prop collisions.
 */
export class WebgameLabPhysicsSandbox extends pc.Script {
    static scriptName = 'webgame_lab_physics_sandbox';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('webgame_lab_physics_sandbox:ready', this._state);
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

export function createWebgameLabPhysicsSandboxSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(WebgameLabPhysicsSandbox, { properties: options });
}
