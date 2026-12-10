import * as pc from 'playcanvas';

/**
 * Procedural world build contract
 * Game: 49_Sakuragaoka_Station | Categories: world, architecture
 * Mechanism: World modules share construction/context helpers and register static geometry, dynamic objects and update work.
 */
export class SakuragaokaWorldContract extends pc.Script {
    static scriptName = 'sakuragaoka_world_contract';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('sakuragaoka_world_contract:ready', this._state);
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

export function createSakuragaokaWorldContractSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(SakuragaokaWorldContract, { properties: options });
}
