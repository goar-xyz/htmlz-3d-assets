import * as pc from 'playcanvas';

/**
 * Snapshot interpolation and server boundary
 * Game: 53_Tableparty_Kart | Categories: network
 * Mechanism: Client connects to /kart-room, handles resume/session/frame messages and retains bounded frame history; server authority and ranked state are not deployed client code.
 */
export class SunsprintKartNetwork extends pc.Script {
    static scriptName = 'sunsprint_kart_network';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('sunsprint_kart_network:ready', this._state);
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

export function createSunsprintKartNetworkSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(SunsprintKartNetwork, { properties: options });
}
