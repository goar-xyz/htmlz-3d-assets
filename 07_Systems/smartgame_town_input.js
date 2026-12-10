import * as pc from 'playcanvas';

/**
 * Modal UI and world input ownership
 * Game: 52_Smartgame_Town | Categories: 3c, ui
 * Mechanism: Town entry/avatar editing and modal flows coexist with world input; some state changes are gated on asynchronous account operations.
 */
export class SmartgameTownInput extends pc.Script {
    static scriptName = 'smartgame_town_input';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('smartgame_town_input:ready', this._state);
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

export function createSmartgameTownInputSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(SmartgameTownInput, { properties: options });
}
