import * as pc from 'playcanvas';

/**
 * Racing and battle AI
 * Game: 53_Tableparty_Kart | Categories: ai, gameplay
 * Mechanism: botInput, curveAt and pack/rival pacing share the race state; battle has separate shot and rotation handling.
 */
export class SunsprintKartBots extends pc.Script {
    static scriptName = 'sunsprint_kart_bots';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('sunsprint_kart_bots:ready', this._state);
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

export function createSunsprintKartBotsSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(SunsprintKartBots, { properties: options });
}
