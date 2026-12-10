import * as pc from 'playcanvas';

/**
 * Account-epoch asynchronous service boundary
 * Game: 52_Smartgame_Town | Categories: network, persistence
 * Mechanism: Client write queues and epoch checks guard asynchronous account changes, but PHP implementations are absent.
 */
export class SmartgameTownServices extends pc.Script {
    static scriptName = 'smartgame_town_services';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('smartgame_town_services:ready', this._state);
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

export function createSmartgameTownServicesSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(SmartgameTownServices, { properties: options });
}
